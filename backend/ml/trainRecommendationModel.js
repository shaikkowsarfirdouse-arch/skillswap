import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { trainNeuralRecommendationModel } from '../services/neuralRecommendationModel.js';
import dns from "node:dns/promises";
dns.setServers(["1.1.1.1", "8.8.8.8"]);
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputPath = path.resolve(__dirname, 'recommendation-model.json');

const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('Missing MONGO_URI or MONGODB_URI. Add it to .env before training.');
  process.exit(1);
}

await mongoose.connect(mongoUri);

try {
  const users = await User.find({}).select('-password').lean();
  const model = trainNeuralRecommendationModel(users);
  await fs.writeFile(outputPath, `${JSON.stringify(model, null, 2)}\n`, 'utf8');

  console.log('Trained custom SkillSwap two-tower neural recommendation model');
  console.log(`Profiles: ${users.length}`);
  console.log(`Training pairs: ${model.trainingPairs}`);
  console.log(`Input dimensions: ${model.inputDimensions}`);
  console.log(`Hidden dimensions: ${model.hiddenDimensions}`);
  console.log(`Embedding dimensions: ${model.embeddingDimensions}`);
  console.log(`Saved: ${outputPath}`);
} finally {
  await mongoose.disconnect();
}

