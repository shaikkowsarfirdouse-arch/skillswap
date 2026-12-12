import { createClient } from 'redis';
import config from '../config.js';

const redisEnabled = Boolean(config.redis.url);

const createOptionalClient = (label) => {
  if (!redisEnabled) return null;

  const client = createClient({
    url: config.redis.url,
    socket: {
      reconnectStrategy: (retries) => {
        if (retries > 5) return false;
        return Math.min(retries * 200, 2000);
      },
    },
  });

  client.on('error', (err) => {
    console.error(`${label} Redis Client Error:`, err.message || err);
  });
  client.on('ready', () => console.log(`${label} Redis client ready`));
  return client;
};

export const pubClient = createOptionalClient('Pub');
export const subClient = createOptionalClient('Sub');

let pubConnected = false;
let subConnected = false;

export const isRedisReady = () => Boolean(pubClient?.isReady && subClient?.isReady);

export const connectRedis = async () => {
  if (!redisEnabled) {
    console.log('Redis URL not configured — running without Redis pub/sub.');
    return;
  }

  if (pubClient && !pubConnected) {
    try {
      await pubClient.connect();
      pubConnected = true;
    } catch (err) {
      console.error('Pub Redis connection failed:', err.message || err);
    }
  }

  if (subClient && !subConnected) {
    try {
      await subClient.connect();
      subConnected = true;
    } catch (err) {
      console.error('Sub Redis connection failed:', err.message || err);
    }
  }
};

connectRedis().catch((err) => {
  console.error('Failed to initialize Redis clients:', err.message || err);
});
