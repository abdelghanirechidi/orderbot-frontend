const { createClient } = require('redis');

let redisClient = null;
let isConnected = false;

// In-memory fallback for sessions when Redis is not available
const memoryStore = new Map();

const createRedisClient = () => {
  // Railway provides REDIS_URL or REDIS_PRIVATE_URL
  const redisUrl = process.env.REDIS_URL || process.env.REDIS_PRIVATE_URL || 'redis://localhost:6379';

  console.log(`Redis: Attempting to connect to ${redisUrl.replace(/\/\/.*@/, '//***@')}`);

  const client = createClient({
    url: redisUrl,
    socket: {
      reconnectStrategy: (retries) => {
        if (retries > 5) {
          console.log('Redis: Max retries reached, using in-memory store');
          return false; // Stop retrying
        }
        const delay = Math.min(retries * 500, 5000);
        console.log(`Redis: Reconnection attempt ${retries}, waiting ${delay}ms`);
        return delay;
      },
      connectTimeout: 10000, // 10 seconds timeout
    },
  });

  client.on('error', (err) => {
    if (isConnected) {
      console.error('Redis Client Error:', err.message);
    }
  });

  client.on('connect', () => {
    console.log('Redis connected successfully');
    isConnected = true;
  });

  client.on('end', () => {
    isConnected = false;
  });

  return client;
};

// Connect to Redis (optional)
const connectRedis = async () => {
  try {
    redisClient = createRedisClient();
    await redisClient.connect();
  } catch (error) {
    console.log('Redis not available, using in-memory session store');
    redisClient = null;
    isConnected = false;
  }
};

// Session helper functions with fallback
const SESSION_TTL = 3600; // 1 hour in seconds

const sessionHelpers = {
  async getSession(phone, restaurantId) {
    const key = `session:${restaurantId}:${phone}`;

    if (isConnected && redisClient) {
      try {
        const data = await redisClient.get(key);
        return data ? JSON.parse(data) : null;
      } catch (error) {
        console.error('Redis getSession error:', error.message);
      }
    }

    // Fallback to memory store
    const cached = memoryStore.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    memoryStore.delete(key);
    return null;
  },

  async saveSession(session) {
    const key = `session:${session.restaurantId}:${session.phone}`;
    const sessionData = {
      ...session,
      lastActivity: new Date().toISOString(),
    };

    if (isConnected && redisClient) {
      try {
        await redisClient.setEx(key, SESSION_TTL, JSON.stringify(sessionData));
        return;
      } catch (error) {
        console.error('Redis saveSession error:', error.message);
      }
    }

    // Fallback to memory store
    memoryStore.set(key, {
      data: sessionData,
      expiresAt: Date.now() + (SESSION_TTL * 1000),
    });
  },

  async deleteSession(phone, restaurantId) {
    const key = `session:${restaurantId}:${phone}`;

    if (isConnected && redisClient) {
      try {
        await redisClient.del(key);
        return;
      } catch (error) {
        console.error('Redis deleteSession error:', error.message);
      }
    }

    // Fallback to memory store
    memoryStore.delete(key);
  },
};

module.exports = {
  get redisClient() { return redisClient; },
  get isConnected() { return isConnected; },
  connectRedis,
  sessionHelpers,
};
