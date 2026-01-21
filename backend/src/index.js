require('dotenv').config();
// Force Railway rebuild - v2
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');

const prisma = require('./config/database');
const { connectRedis } = require('./config/redis');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { authenticateSocket } = require('./middleware/auth');
const { startCleanupScheduler } = require('./services/cleanupService');

// Import routes
const authRoutes = require('./routes/auth');
const ordersRoutes = require('./routes/orders');
const menuRoutes = require('./routes/menu');
const statsRoutes = require('./routes/stats');
const settingsRoutes = require('./routes/settings');
const whatsappRoutes = require('./routes/whatsapp');
const adminRoutes = require('./routes/admin');
const stripeRoutes = require('./routes/stripe');
const userRoutes = require('./routes/user');
const messagingRoutes = require('./routes/messaging');
const stockRoutes = require('./routes/stock');
const catalogRoutes = require('./routes/catalog');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: [
      process.env.DASHBOARD_URL || 'http://localhost:5173',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'https://orderbot-frontend.vercel.app',
    ],
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Make io accessible in routes
app.set('io', io);

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Health check - BEFORE CORS to allow Railway healthchecks
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Security middleware with enhanced headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", process.env.DASHBOARD_URL || 'http://localhost:5173'],
    },
  },
  crossOriginEmbedderPolicy: false, // Required for some external resources
}));

// CORS - Secure configuration
const allowedOrigins = [
  process.env.DASHBOARD_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'https://orderbot-frontend.vercel.app',
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, etc.)
    if (!origin) {
      callback(null, true);
    } else if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting - General API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 1000 : 200,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for webhooks (they have their own verification)
    return req.path.includes('/webhook');
  },
});
app.use('/api/', limiter);

// Rate limiting for authentication routes - per IP, more forgiving
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes (shorter window)
  max: process.env.NODE_ENV === 'development' ? 100 : 20, // 20 attempts per 5 min per IP
  message: { error: 'Trop de tentatives de connexion. Veuillez réessayer dans 5 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by IP + email/username to avoid blocking all users
    // Use ipKeyGenerator helper for proper IPv6 support
    const ip = ipKeyGenerator(req);
    const identifier = req.body?.email || req.body?.username || '';
    return `${ip}-${identifier}`;
  },
  skipFailedRequests: false, // Count failed requests
  skipSuccessfulRequests: true, // Don't count successful logins
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin/login', authLimiter);

// Stripe webhook needs raw body BEFORE json parsing
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));

// Body parsing - reasonable limits (2mb for images)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Serve static images for WhatsApp Product Catalog
app.use('/images/menu', express.static(require('path').join(__dirname, '../public/menu-images')));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/user', userRoutes);
app.use('/api/messaging', messagingRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/catalog', catalogRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use(errorHandler);

// Socket.io authentication and connection handling
io.use(authenticateSocket);

io.on('connection', (socket) => {
  const { user } = socket;
  logger.info(`Socket connected: ${socket.id}`, { userId: user?.id, role: user?.role });

  // Store connection data for admin tracking
  socket.data.userId = user?.id;
  socket.data.restaurantId = user?.restaurantId;
  socket.data.connectedAt = new Date();

  // Join restaurant room for regular users
  if (user?.restaurantId) {
    socket.join(`restaurant_${user.restaurantId}`);
    logger.info(`User joined room: restaurant_${user.restaurantId}`);
  }

  // Admin can join the admin room for receiving support messages
  socket.on('join_admin_room', () => {
    if (user?.role === 'superadmin') {
      socket.join('admin_room');
      logger.info(`Admin joined admin_room: ${socket.id}`);
    }
  });

  // Handle real-time messaging
  socket.on('typing', (data) => {
    if (data.conversationId && data.restaurantId) {
      // Notify the other party that someone is typing
      if (user?.role === 'superadmin') {
        io.to(`restaurant_${data.restaurantId}`).emit('admin_typing', { conversationId: data.conversationId });
      } else if (user?.restaurantId) {
        io.to('admin_room').emit('user_typing', { conversationId: data.conversationId, restaurantId: user.restaurantId });
      }
    }
  });

  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Socket service for emitting events
const socketService = {
  notifyNewOrder(restaurantId, order) {
    io.to(`restaurant_${restaurantId}`).emit('new_order', order);
  },
  notifyOrderUpdated(restaurantId, order) {
    io.to(`restaurant_${restaurantId}`).emit('order_updated', order);
  },
  notifyOrderCancelled(restaurantId, orderId) {
    io.to(`restaurant_${restaurantId}`).emit('order_cancelled', { orderId });
  },
};

// Make socket service accessible
app.set('socketService', socketService);

// Start server
const PORT = process.env.PORT || 3000;

// Fix database column types at startup (for Railway deployment)
const fixDatabaseSchema = async () => {
  if (process.env.NODE_ENV === 'production') {
    try {
      logger.info('🔄 Checking and fixing database schema...');

      // Fix opening_hours column type from TEXT to JSONB
      // This handles the case where Prisma db push doesn't detect the type change
      await prisma.$executeRaw`
        DO $$
        BEGIN
          -- Check if opening_hours column exists and is not already JSONB
          IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'restaurant_settings'
            AND column_name = 'opening_hours'
            AND data_type != 'jsonb'
          ) THEN
            -- Convert the column to JSONB
            ALTER TABLE restaurant_settings
            ALTER COLUMN opening_hours TYPE JSONB
            USING CASE
              WHEN opening_hours IS NULL THEN NULL
              WHEN opening_hours = '' THEN NULL
              ELSE opening_hours::JSONB
            END;
            RAISE NOTICE 'opening_hours column converted to JSONB';
          END IF;
        END $$;
      `;

      logger.info('✅ Database schema check completed!');
    } catch (error) {
      logger.error('❌ Database schema fix failed:', error.message);
      // Don't crash the server, just log the error
    }
  } else {
    logger.info('⏩ Skipping schema fix (not in production)');
  }
};

const startServer = async () => {
  try {
    // Connect to Redis (optional for dev)
    await connectRedis();

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      logger.info(`Dashboard URL: ${process.env.DASHBOARD_URL}`);

      // Start cleanup scheduler for old conversations
      startCleanupScheduler();

      // Fix database schema in background AFTER server is listening
      // This ensures healthcheck passes immediately
      fixDatabaseSchema();
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

startServer();

module.exports = { app, io, socketService };
