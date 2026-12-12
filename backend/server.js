import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dns from 'dns';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Fallback to public DNS servers if system DNS blocks/refuses SRV records for MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore DNS configuration errors if setServers is restricted
}
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import connectionRoutes from './routes/connectionRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import platformRoutes from './routes/platformRoutes.js';
import config from './config.js';
import { Server } from 'socket.io';
import http from 'http';
import errorHandler from './middleware/errorHandler.js';
import sockets from './sockets/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const allowedOrigins = [];
if (config.environment === 'production') {
  if (config.frontendUrl) allowedOrigins.push(config.frontendUrl);
} else {
  allowedOrigins.push(config.corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173');
}

const corsOptions = {
  origin: [...new Set(allowedOrigins.filter(Boolean))],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

app.get('/health', (req, res) => res.status(200).send('OK'));

app.get('/', (req, res) => res.send('Welcome to the SkillSwap API'));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/platform', platformRoutes);
app.use(errorHandler);

// Initialize Socket.IO right away
const io = new Server(server, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e8,
  httpCompression: true,
  cookie: false,
});

app.set('io', io);

// Attach socket handlers
sockets(io);

// Start server *before* DB connection (so WebSocket can respond)
const PORT = config.port || 8000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

let memoryServer = null;

async function connectDatabase() {
  try {
    let uri = config.mongoUri;
    if ((!uri || uri === 'local') && config.environment !== 'production') {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const dbPath = path.join(__dirname, '.mongodb-data');
      fs.mkdirSync(dbPath, { recursive: true });
      try {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            port: 27017,
            dbName: 'skillswap',
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      } catch {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbName: 'skillswap',
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      }
      uri = memoryServer.getUri('skillswap');
      console.log(`Using local persistent MongoDB at ${dbPath}`);
      console.log(`MongoDB Compass URI: ${uri}`);
    }

    if (!uri) {
      throw new Error('MONGODB_URI is not set');
    }

    await mongoose.connect(uri);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('MongoDB connection error:', err);
  }
}

connectDatabase();

const shutdown = async () => {
  try {
    await mongoose.disconnect();
    if (memoryServer) {
      await memoryServer.stop();
    }
  } finally {
    process.exit(0);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

