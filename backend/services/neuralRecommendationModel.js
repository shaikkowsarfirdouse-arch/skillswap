import {
  cosineSimilarity,
  getProfileTokens,
  normalizeText,
  normalizeVector,
} from './customEmbeddingModel.js';

const DEFAULT_INPUT_DIMENSIONS = 96;
const DEFAULT_HIDDEN_DIMENSIONS = 32;
const DEFAULT_EMBEDDING_DIMENSIONS = 24;
const DEFAULT_EPOCHS = 80;
const DEFAULT_LEARNING_RATE = 0.025;

const hashString = (value) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const seededWeight = (row, column, scale = 0.12) => {
  let value = Math.imul(row + 1, 1103515245) + Math.imul(column + 1, 12345);
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return (((value >>> 0) / 4294967295) * 2 - 1) * scale;
};

const createMatrix = (rows, columns, scale) =>
  Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => seededWeight(row, column, scale)));

const zeros = (length) => Array.from({ length }, () => 0);

const dot = (valuesA, valuesB) => {
  let total = 0;
  for (let index = 0; index < valuesA.length; index += 1) total += valuesA[index] * valuesB[index];
  return total;
};

const sigmoid = (value) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, value))));

const relu = (value) => Math.max(0, value);

const reluDerivative = (value) => (value > 0 ? 1 : 0);

const tanhDerivative = (value) => 1 - value * value;

const addTokenToVector = (vector, token, offset, width, weight = 1) => {
  if (!token) return;
  const hash = hashString(token);
  const index = offset + (hash % width);
  const sign = hash & 1 ? 1 : -1;
  vector[index] += sign * weight;
};

export const createFeatureVector = (user = {}, inputDimensions = DEFAULT_INPUT_DIMENSIONS) => {
  const vector = zeros(inputDimensions);
  const sectionWidth = Math.floor(inputDimensions / 3);
  const contextOffset = sectionWidth * 2;

  const offered = [...(user.offeredSkills || []), ...(user.skills || [])];
  const desired = [...(user.desiredSkills || []), ...(user.learningGoals || [])];
  const context = getProfileTokens(user);

  for (const skill of offered) addTokenToVector(vector, normalizeText(skill), 0, sectionWidth, 1.4);
  for (const skill of desired) addTokenToVector(vector, normalizeText(skill), sectionWidth, sectionWidth, 1.4);
  for (const token of context) addTokenToVector(vector, token, contextOffset, inputDimensions - contextOffset, 0.45);

  return normalizeVector(vector);
};

const forwardTower = (features, weights) => {
  const hiddenRaw = zeros(weights.hiddenBias.length);
  const hidden = zeros(weights.hiddenBias.length);

  for (let row = 0; row < weights.hidden.length; row += 1) {
    hiddenRaw[row] = dot(weights.hidden[row], features) + weights.hiddenBias[row];
    hidden[row] = relu(hiddenRaw[row]);
  }

  const embeddingRaw = zeros(weights.embeddingBias.length);
  const embedding = zeros(weights.embeddingBias.length);

  for (let row = 0; row < weights.embedding.length; row += 1) {
    embeddingRaw[row] = dot(weights.embedding[row], hidden) + weights.embeddingBias[row];
    embedding[row] = Math.tanh(embeddingRaw[row]);
  }

  return { features, hiddenRaw, hidden, embeddingRaw, embedding };
};

const overlapScore = (valuesA = [], valuesB = []) => {
  const setA = new Set(valuesA.map((value) => normalizeText(value)).filter(Boolean));
  const setB = new Set(valuesB.map((value) => normalizeText(value)).filter(Boolean));
  let shared = 0;

  for (const value of setA) {
    if (setB.has(value)) shared += 1;
  }

  return shared / Math.max(1, Math.min(setA.size || 1, setB.size || 1));
};

const pairLabel = (source = {}, target = {}) => {
  const sourceOffered = [...(source.offeredSkills || []), ...(source.skills || [])];
  const sourceDesired = [...(source.desiredSkills || []), ...(source.learningGoals || [])];
  const targetOffered = [...(target.offeredSkills || []), ...(target.skills || [])];
  const targetDesired = [...(target.desiredSkills || []), ...(target.learningGoals || [])];

  const targetCanTeach = overlapScore(targetOffered, sourceDesired);
  const sourceCanTeach = overlapScore(sourceOffered, targetDesired);
  const sharedContext = overlapScore(getProfileTokens(source), getProfileTokens(target));
  return Math.min(1, targetCanTeach * 0.55 + sourceCanTeach * 0.35 + sharedContext * 0.1);
};

const buildPairs = (users) => {
  const pairs = [];
  for (let left = 0; left < users.length; left += 1) {
    for (let right = left + 1; right < users.length; right += 1) {
      pairs.push({ left: users[left], right: users[right], label: pairLabel(users[left], users[right]) });
    }
  }
  return pairs;
};

const applyTowerGradient = (weights, cache, embeddingGradient, learningRate) => {
  const hiddenGradient = zeros(cache.hidden.length);

  for (let row = 0; row < weights.embedding.length; row += 1) {
    const outputGradient = embeddingGradient[row] * tanhDerivative(cache.embedding[row]);
    for (let column = 0; column < weights.embedding[row].length; column += 1) {
      hiddenGradient[column] += outputGradient * weights.embedding[row][column];
      weights.embedding[row][column] -= learningRate * outputGradient * cache.hidden[column];
    }
    weights.embeddingBias[row] -= learningRate * outputGradient;
  }

  for (let row = 0; row < weights.hidden.length; row += 1) {
    const rawGradient = hiddenGradient[row] * reluDerivative(cache.hiddenRaw[row]);
    for (let column = 0; column < weights.hidden[row].length; column += 1) {
      weights.hidden[row][column] -= learningRate * rawGradient * cache.features[column];
    }
    weights.hiddenBias[row] -= learningRate * rawGradient;
  }
};

const createInitialWeights = ({ inputDimensions, hiddenDimensions, embeddingDimensions }) => ({
  hidden: createMatrix(hiddenDimensions, inputDimensions, 0.09),
  hiddenBias: zeros(hiddenDimensions),
  embedding: createMatrix(embeddingDimensions, hiddenDimensions, 0.08),
  embeddingBias: zeros(embeddingDimensions),
});

export const trainNeuralRecommendationModel = (users = [], options = {}) => {
  const inputDimensions = options.inputDimensions || DEFAULT_INPUT_DIMENSIONS;
  const hiddenDimensions = options.hiddenDimensions || DEFAULT_HIDDEN_DIMENSIONS;
  const embeddingDimensions = options.embeddingDimensions || DEFAULT_EMBEDDING_DIMENSIONS;
  const epochs = options.epochs || DEFAULT_EPOCHS;
  const learningRate = options.learningRate || DEFAULT_LEARNING_RATE;
  const weights = createInitialWeights({ inputDimensions, hiddenDimensions, embeddingDimensions });
  const pairs = buildPairs(users);

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (const pair of pairs) {
      const left = forwardTower(createFeatureVector(pair.left, inputDimensions), weights);
      const right = forwardTower(createFeatureVector(pair.right, inputDimensions), weights);
      const logit = dot(left.embedding, right.embedding) / Math.sqrt(embeddingDimensions);
      const prediction = sigmoid(logit);
      const outputGradient = prediction - pair.label;
      const scale = outputGradient / Math.sqrt(embeddingDimensions);

      applyTowerGradient(weights, left, right.embedding.map((value) => value * scale), learningRate);
      applyTowerGradient(weights, right, left.embedding.map((value) => value * scale), learningRate);
    }
  }

  return {
    version: 2,
    modelType: 'skillswap-custom-two-tower-dl',
    trainedAt: new Date().toISOString(),
    inputDimensions,
    hiddenDimensions,
    embeddingDimensions,
    trainingPairs: pairs.length,
    weights,
  };
};

export const createNeuralProfileEmbedding = (user = {}, model) => {
  if (!model?.weights) return [];
  const features = createFeatureVector(user, model.inputDimensions || DEFAULT_INPUT_DIMENSIONS);
  return normalizeVector(forwardTower(features, model.weights).embedding);
};

export const neuralProfileSimilarity = (source, target, model) => {
  const sourceEmbedding = createNeuralProfileEmbedding(source, model);
  const targetEmbedding = createNeuralProfileEmbedding(target, model);
  return Math.max(0, cosineSimilarity(sourceEmbedding, targetEmbedding));
};

export const createRuntimeNeuralModel = (users = []) =>
  trainNeuralRecommendationModel(users, { epochs: 35 });
