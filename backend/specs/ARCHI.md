# ARCHI.md - Architecture Technique

## QUELS TOOLS ?

### Stack Technique Recommandée

Backend
- Langage : Node.js 18+ avec Express.js
  Alternatif : Python 3.11+ avec FastAPI
- Base de données : PostgreSQL 15
- ORM : Prisma (Node.js) ou SQLAlchemy (Python)
- Cache : Redis (sessions conversationnelles)
- API WhatsApp : WhatsApp Business Cloud API (absolument utiliser cette API et pas Twilio)

Frontend (Dashboard)
- Framework : React 18 avec Vite
- UI Library : Tailwind CSS + shadcn/ui
- State Management : Zustand
- Routing : React Router v6
- HTTP Client : Axios
- Real-time : Socket.io-client
- Charts : Recharts
- Date : date-fns

Infrastructure
- Hébergement Backend : Railway.app
- Hébergement Frontend : Vercel
- Base de données : PostgreSQL sur Railway/Render
- Monitoring : Sentry (erreurs) + Uptime Robot (disponibilité)

Outils Développement
- Version Control : Git + GitHub
- Package Manager : npm ou pnpm
- Linter : ESLint + Prettier
- Tests : Vitest + React Testing Library
- Documentation API : Swagger/OpenAPI

### Pourquoi ces choix ?

Node.js :
- Excellente performance I/O (nombreuses connexions simultanées)
- Écosystème riche (libraries WhatsApp, WebSocket)
- Même langage frontend/backend (JavaScript)
- Deploy facile

PostgreSQL :
- Fiabilité (données critiques = commandes)
- Relations complexes (commandes, items, clients)
- JSON support (flexibility)
- Open source gratuit

React + Vite :
- Vitesse de développement
- Écosystème mature
- Hot reload ultra-rapide
- Bundle optimisé

Twilio WhatsApp API :
- Documentation excellente
- Sandbox gratuit pour tests
- Fiable et scalable
- Support technique réactif

Railway.app :
- Setup en 5 minutes
- PostgreSQL inclus
- Prix abordable (5-20€/mois départ)
- Scale automatique

## QUEL LIBRAIRE ?

### Backend (Node.js)

Dependencies principales :
- express : Framework web minimaliste
- prisma + @prisma/client : ORM pour PostgreSQL
- twilio : API WhatsApp
- socket.io : WebSocket temps réel
- jsonwebtoken : Authentification JWT
- bcrypt : Hash mots de passe
- dotenv : Variables d'environnement
- cors : Cross-Origin Resource Sharing
- helmet : Sécurité headers HTTP
- express-rate-limit : Protection contre spam
- redis : Cache et sessions
- winston : Logging
- joi : Validation données

Dev Dependencies :
- nodemon : Auto-restart serveur
- eslint : Linter JavaScript
- prettier : Formateur code
- vitest : Framework de tests

### Frontend (React)

Dependencies principales :
- react + react-dom : Bibliothèque UI
- react-router-dom : Routing
- zustand : State management
- axios : HTTP client
- socket.io-client : WebSocket client
- date-fns : Manipulation dates
- recharts : Graphiques
- lucide-react : Icônes
- clsx + tailwind-merge : Gestion classes CSS
- @radix-ui/* : Composants UI accessibles
  - react-dialog : Modals
  - react-dropdown-menu : Menus déroulants
  - react-select : Sélecteurs
  - react-switch : Toggle switches
  - react-tabs : Onglets
  - react-toast : Notifications

Dev Dependencies :
- @vitejs/plugin-react : Plugin Vite pour React
- vite : Build tool
- tailwindcss + autoprefixer + postcss : CSS
- eslint + prettier : Linting et formatting
- @testing-library/react : Tests composants
- vitest : Framework de tests

### Utilitaires Spécifiques

Gestion WhatsApp :
- twilio : API WhatsApp via Twilio
- Alternatif : whatsapp-web.js (WhatsApp Business API direct)

Temps Réel :
- socket.io (backend) + socket.io-client (frontend)
- WebSocket bidirectionnel pour notifications instantanées

Authentification :
- jsonwebtoken : Génération/validation JWT
- bcrypt : Hash mots de passe sécurisé

Validation :
- joi : Validation schémas données
- Alternatif : zod (TypeScript-first)

Gestion État :
- zustand : State management léger
- Alternatif : jotai ou Context API React

UI Components :
- @radix-ui/* : Composants accessibles headless
- lucide-react : Icônes modernes
- tailwind-merge + clsx : Gestion classes CSS conditionnelles

## COMMENT RÉALISER LES FONCTIONNALITÉS ?

### Architecture Globale

                    CLIENT (WhatsApp)
     Utilisateur envoie message WhatsApp
                         |
                         v
              TWILIO WHATSAPP API
    Reçoit message, envoie webhook vers backend
                         |
                         v
           BACKEND (Node.js + Express)
                         |
        +----------------+----------------+
        |                                 |
    Webhook Handler              Real-time Layer
    - Reçoit message              (Socket.io)
    - Extrait données                 |
        |                             |
        v                             |
   Chatbot Logic                      |
   (State Machine)                    |
   - Récupère session                 |
   - Traite message                   |
   - Génère réponse                   |
        |                             |
        v                             |
   Business Logic                     |
   - Récup menu (PostgreSQL)          |
   - Calcul panier                    |
   - Validation                       |
   - Création commande                |
        |                             |
        +-------------+---------------+
                      |
        +-------------+-------------+
        |                           |
        v                           v
   PostgreSQL                    Redis
   - Restaurants              - Sessions chat
   - Users                    - État conversations
   - Menu Items               - Cache
   - Orders
   - Customers
        |
        v
   DASHBOARD (React + WebSocket)
   - Liste commandes temps réel
   - Gestion menu
   - Statistiques
   - Paramètres

### Flux de Données Détaillé

Flux 1 : Client passe commande

1. Client envoie "Bonjour" sur WhatsApp
   → Twilio reçoit message

2. Twilio envoie POST webhook vers backend
   POST /api/whatsapp/webhook
   Body: {
     From: "whatsapp:+33612345678",
     Body: "Bonjour",
     MessageSid: "SM123..."
   }

3. Backend reçoit webhook
   → Extrait numéro: +33612345678
   → Récupère session depuis Redis
       GET session:+33612345678
       → null (première fois)

4. Crée nouvelle session
   {
     phone: "+33612345678",
     state: "INITIAL",
     cart: [],
     orderData: {},
     lastActivity: "2025-01-10T10:00:00Z"
   }
   → Sauvegarde Redis
       SET session:+33612345678 {...} EX 3600

5. Traite message selon état INITIAL
   → Génère message accueil

6. Envoie réponse via Twilio
   POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages
   Body: {
     From: "whatsapp:+33123456789",
     To: "whatsapp:+33612345678",
     Body: "Bonjour ! 👋 Bienvenue..."
   }

7. Client reçoit réponse WhatsApp instantanément

Flux 2 : Commande créée, notification restaurant

1. Client valide commande
   → Backend crée Order en PostgreSQL
       INSERT INTO orders (...)

2. Backend émet événement WebSocket
   socket.emit('restaurant_660e8400...', {
     event: 'new_order',
     data: { order: {...} }
   })

3. Dashboard connecté via WebSocket reçoit événement
   → Zustand store met à jour state
       ordersStore.addOrder(order)

4. React re-render automatique
   → Nouvelle OrderCard apparaît
   → Son notification joue
   → Toast "Nouvelle commande !"

5. Restaurant clique "Accepter"
   → Frontend appelle API
       PATCH /api/orders/770e8400.../status
       Body: { status: "accepted", estimated_time: 30 }

6. Backend met à jour BDD
   → UPDATE orders SET status='accepted' WHERE id=...

7. Backend envoie notification client via Twilio
   → "Votre commande a été acceptée ! Prêt dans 30 min"

8. Backend émet WebSocket update
   → Dashboard met à jour OrderCard (badge devient vert)

### Implémentation Machine à États (Chatbot)

États de conversation :

STATES = {
  INITIAL: 'initial',                     // Premier contact
  MENU_SHOWN: 'menu_shown',               // Menu affiché
  ORDERING: 'ordering',                   // En train de commander
  CONFIRMING_CART: 'confirming_cart',     // Validation panier
  COLLECTING_NAME: 'collecting_name',
  COLLECTING_ADDRESS: 'collecting_address',
  COLLECTING_PHONE: 'collecting_phone',
  COLLECTING_PAYMENT: 'collecting_payment',
  ORDER_PLACED: 'order_placed',           // Commande finalisée
  TRACKING: 'tracking'                    // Suivi commande
}

Transitions autorisées :

INITIAL
  → MENU_SHOWN (si "menu")
  → ORDERING (si "commander")

MENU_SHOWN
  → ORDERING (si "commander")

ORDERING
  → CONFIRMING_CART (si sélection valide)

CONFIRMING_CART
  → COLLECTING_NAME (si "oui")
  → ORDERING (si "non" - recommencer)

COLLECTING_NAME
  → COLLECTING_ADDRESS (toujours)

COLLECTING_ADDRESS
  → COLLECTING_PHONE (toujours)

COLLECTING_PHONE
  → COLLECTING_PAYMENT (toujours)

COLLECTING_PAYMENT
  → ORDER_PLACED (si paiement valide)

ORDER_PLACED
  → TRACKING (si "suivi")
  → INITIAL (si nouvelle commande)

Algorithme traitement message :

async function handleMessage(from, messageText, restaurantId) {
  // 1. Récupérer session
  let session = await redis.get(`session:${from}`);
  if (!session) {
    session = createNewSession(from);
  } else {
    session = JSON.parse(session);
  }

  // 2. Commandes globales (prioritaires)
  const lowerMessage = messageText.toLowerCase().trim();

  if (lowerMessage === 'annuler') {
    await redis.del(`session:${from}`);
    return sendWhatsAppMessage(from, "Commande annulée.");
  }

  if (lowerMessage === 'menu') {
    const menu = await getFormattedMenu(restaurantId);
    session.state = STATES.MENU_SHOWN;
    await saveSession(session);
    return sendWhatsAppMessage(from, menu);
  }

  // 3. Router selon état actuel
  switch (session.state) {
    case STATES.INITIAL:
      return handleInitialState(from, session);

    case STATES.ORDERING:
      return handleOrdering(from, session, messageText, restaurantId);

    case STATES.CONFIRMING_CART:
      return handleCartConfirmation(from, session, messageText);

    case STATES.COLLECTING_NAME:
      session.orderData.name = messageText;
      session.state = STATES.COLLECTING_ADDRESS;
      await saveSession(session);
      return sendWhatsAppMessage(from, "Adresse de livraison ?");

    // ... autres cas
  }
}

### Gestion Sessions avec Redis

Pourquoi Redis ?
- Ultra rapide (in-memory)
- TTL automatique (expire sessions inactives)
- Structure clé-valeur simple
- Parfait pour données temporaires

Structure session :

{
  phone: "+33612345678",
  restaurantId: "660e8400-e29b-41d4-a716-446655440000",
  state: "COLLECTING_ADDRESS",
  cart: [
    {
      itemId: "990e8400-...",
      name: "Pizza Margherita",
      quantity: 2,
      price: 8.00
    }
  ],
  orderData: {
    name: "Jean Dupont",
    address: null,
    phone: null,
    paymentMethod: null
  },
  lastActivity: "2025-01-10T10:30:00Z",
  metadata: {
    startedAt: "2025-01-10T10:25:00Z",
    messageCount: 8
  }
}

Opérations Redis :

// Sauvegarder session (expire après 1h d'inactivité)
await redis.set(
  `session:${phone}`,
  JSON.stringify(session),
  'EX',
  3600 // 1 heure
);

// Récupérer session
const sessionData = await redis.get(`session:${phone}`);
const session = sessionData ? JSON.parse(sessionData) : null;

// Supprimer session (après commande finalisée ou annulation)
await redis.del(`session:${phone}`);

// Lister toutes sessions actives (admin/monitoring)
const keys = await redis.keys('session:*');

### Real-Time avec WebSocket (Socket.io)

Pourquoi WebSocket vs Polling ?
- Communication bidirectionnelle instantanée
- Pas de requêtes répétées inutiles
- Moins de charge serveur
- Expérience temps réel fluide

Connexion Backend :

// server.js
const io = require('socket.io')(httpServer, {
  cors: { origin: process.env.DASHBOARD_URL }
});

// Middleware auth
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // {userId, restaurantId}
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});

// Gestion connexions
io.on('connection', (socket) => {
  const restaurantId = socket.user.restaurantId;

  // Joindre room spécifique au restaurant
  socket.join(`restaurant_${restaurantId}`);

  console.log(`Dashboard ${restaurantId} connected`);

  socket.on('disconnect', () => {
    console.log(`Dashboard ${restaurantId} disconnected`);
  });
});

// Émettre événement vers dashboard spécifique
function notifyNewOrder(restaurantId, order) {
  io.to(`restaurant_${restaurantId}`).emit('new_order', {
    order,
    timestamp: new Date()
  });
}

Connexion Frontend :

// hooks/useRealtime.js
import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';
import { useOrdersStore } from '@/stores/ordersStore';

export function useRealtime() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const token = useAuthStore(state => state.token);
  const addOrder = useOrdersStore(state => state.addOrder);
  const updateOrder = useOrdersStore(state => state.updateOrder);

  useEffect(() => {
    if (!token) return;

    const newSocket = io(import.meta.env.VITE_WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setConnected(false);
    });

    newSocket.on('new_order', (data) => {
      console.log('🔔 New order received:', data.order);
      addOrder(data.order);
      playNotificationSound();
      showBrowserNotification(
        'Nouvelle commande',
        `#${data.order.order_number} - ${data.order.total}€`
      );
    });

    newSocket.on('order_updated', (data) => {
      console.log('📝 Order updated:', data);
      updateOrder(data.order_id, { status: data.status });
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
    });

    setSocket(newSocket);

    return () => newSocket.close();
  }, [token]);

  return { socket, connected };
}

function playNotificationSound() {
  const audio = new Audio('/sounds/notification.mp3');
  audio.play().catch(e => console.log('Sound play failed:', e));
}

function showBrowserNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/logo.png' });
  }
}

## DÉPENDANCES

### Base de Données - Schéma PostgreSQL

-- Table Restaurants
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    whatsapp_number VARCHAR(20) NOT NULL UNIQUE,
    address TEXT,
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table Users (Admins du restaurant)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table Categories
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table Menu Items
CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table Customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(20) NOT NULL UNIQUE,
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    customer_phone VARCHAR(20) NOT NULL,
    customer_name VARCHAR(255),
    delivery_address TEXT,
    status VARCHAR(50) DEFAULT 'new',
    payment_method VARCHAR(50),
    subtotal DECIMAL(10, 2) NOT NULL,
    delivery_fee DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    notes TEXT,
    estimated_time INT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    delivered_at TIMESTAMP
);

-- Statuts possibles: new, accepted, preparing, ready, delivering, delivered, cancelled

-- Table Order Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
    item_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    notes TEXT
);

-- Table Restaurant Settings
CREATE TABLE restaurant_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE UNIQUE,
    opening_hours JSONB,
    delivery_enabled BOOLEAN DEFAULT TRUE,
    delivery_radius_km DECIMAL(5, 2) DEFAULT 5,
    delivery_fee DECIMAL(10, 2) DEFAULT 0,
    min_order_amount DECIMAL(10, 2) DEFAULT 0,
    avg_delivery_time INT DEFAULT 30,
    takeaway_enabled BOOLEAN DEFAULT TRUE,
    avg_preparation_time INT DEFAULT 15,
    notification_sound BOOLEAN DEFAULT TRUE,
    welcome_message TEXT DEFAULT 'Bonjour ! 👋 Bienvenue',
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index pour performances
CREATE INDEX idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_menu_items_restaurant ON menu_items(restaurant_id);

### Variables d'Environnement

Fichier .env (Development)

NODE_ENV=development
PORT=3000
API_URL=http://localhost:3000
DASHBOARD_URL=http://localhost:5173

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/orderbot

# JWT
JWT_SECRET=votre-secret-key-ultra-securisee-changez-moi
JWT_EXPIRES_IN=7d

# Twilio WhatsApp
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=votre-auth-token
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# Redis
REDIS_URL=redis://localhost:6379

# Monitoring (optionnel)
SENTRY_DSN=https://xxx@sentry.io/xxx

Fichier .env.production

NODE_ENV=production
PORT=3000
API_URL=https://api.orderbot.com
DASHBOARD_URL=https://dashboard.orderbot.com

# Database (Railway/Render fournit automatiquement)
DATABASE_URL=postgresql://user:pass@host:5432/db

# JWT (GÉNÉRER NOUVEAU SECRET EN PRODUCTION)
JWT_SECRET=secret-production-ultra-securise-minimum-32-caracteres
JWT_EXPIRES_IN=7d

# Twilio WhatsApp (numéro production)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=auth-token-production
TWILIO_WHATSAPP_NUMBER=whatsapp:+33123456789

# Redis (Railway/Render fournit automatiquement)
REDIS_URL=redis://host:port

# Monitoring
SENTRY_DSN=https://xxx@sentry.io/xxx

### Déploiement

Option 1 : Railway (Recommandé)

1. Installer Railway CLI
   npm i -g @railway/cli

2. Login
   railway login

3. Init projet
   railway init

4. Add PostgreSQL + Redis
   railway add postgresql
   railway add redis

5. Deploy
   railway up

6. Configurer variables env dans dashboard Railway
   - Copier/coller toutes les variables du .env.production
   - DATABASE_URL et REDIS_URL sont auto-générées

Option 2 : Render.com

1. Créer compte sur render.com

2. New Web Service
   - Connecter repo GitHub
   - Build Command: npm install && npm run build
   - Start Command: npm start

3. Add PostgreSQL
   - New PostgreSQL database
   - Copier DATABASE_URL

4. Add Redis
   - New Redis instance
   - Copier REDIS_URL

5. Configurer Environment Variables
   - Ajouter toutes variables dans Settings > Environment

Option 3 : VPS (DigitalOcean, Hetzner, OVH)

1. Acheter VPS Ubuntu 22.04
   - 2GB RAM minimum
   - 20GB storage

2. Installer Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

3. Installer PostgreSQL
   sudo apt install postgresql postgresql-contrib
   sudo -u postgres createdb orderbot

4. Installer Redis
   sudo apt install redis-server
   sudo systemctl enable redis-server

5. Cloner projet
   git clone https://github.com/votre-repo/orderbot.git
   cd orderbot
   npm install

6. Configurer PM2 (process manager)
   npm install -g pm2
   pm2 start npm --name "orderbot" -- start
   pm2 startup
   pm2 save

7. Nginx reverse proxy
   sudo apt install nginx
   # Configurer /etc/nginx/sites-available/orderbot

8. SSL avec Let's Encrypt
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d api.orderbot.com

### Monitoring et Maintenance

Logs avec Winston

const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Utilisation
logger.info('Server started on port 3000');
logger.error('Database connection failed', { error: err });

Monitoring uptime avec Uptime Robot

1. Créer compte gratuit sur uptimerobot.com
2. Add New Monitor
   - Type: HTTP(s)
   - URL: https://api.orderbot.com/health
   - Monitoring Interval: 5 minutes
3. Add Alert Contacts (email, SMS)

Error tracking avec Sentry

const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});

// Capturer erreurs
app.use(Sentry.Handlers.errorHandler());

Backup automatique BDD

# Script backup quotidien (crontab)
0 2 * * * pg_dump orderbot > /backup/orderbot_$(date +\%Y\%m\%d).sql

# Rotation backups (garder 30 jours)
find /backup -name "orderbot_*.sql" -mtime +30 -delete