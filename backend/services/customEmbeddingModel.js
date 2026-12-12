const DEFAULT_DIMENSIONS = 48;
const DEFAULT_EPOCHS = 45;
const DEFAULT_LEARNING_RATE = 0.06;

export const normalizeText = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .trim();

export const tokenize = (value = '') => normalizeText(value).split(/\s+/).filter(Boolean);

export const buildProfileText = (user = {}) => {
  const offeredSkills = Array.isArray(user.offeredSkills) ? user.offeredSkills : [];
  const desiredSkills = Array.isArray(user.desiredSkills) ? user.desiredSkills : [];
  const skills = Array.isArray(user.skills) ? user.skills : [];
  const context = user.skillContext || '';
  const bio = user.bio || '';
  const goals = Array.isArray(user.learningGoals) ? user.learningGoals : [];

  return [...offeredSkills, ...desiredSkills, ...skills, context, bio, ...goals]
    .filter(Boolean)
    .join(' ');
};

const skillPhraseTokens = (skills = []) =>
  skills.map((skill) => normalizeText(skill).replace(/\s+/g, '_')).filter(Boolean);

export const getProfileTokens = (user = {}) => {
  const offeredSkills = Array.isArray(user.offeredSkills) ? user.offeredSkills : [];
  const desiredSkills = Array.isArray(user.desiredSkills) ? user.desiredSkills : [];
  const skills = Array.isArray(user.skills) ? user.skills : [];
  const goals = Array.isArray(user.learningGoals) ? user.learningGoals : [];

  return [
    ...tokenize(buildProfileText(user)),
    ...skillPhraseTokens(offeredSkills),
    ...skillPhraseTokens(desiredSkills),
    ...skillPhraseTokens(skills),
    ...skillPhraseTokens(goals),
  ];
};

const hashString = (value) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const seededValue = (seed, offset) => {
  let value = seed + Math.imul(offset + 1, 0x9e3779b1);
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return ((value >>> 0) / 4294967295) * 2 - 1;
};

export const normalizeVector = (vector = []) => {
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (!magnitude) return vector.map(() => 0);
  return vector.map((value) => value / magnitude);
};

const createInitialVector = (token, dimensions) =>
  normalizeVector(Array.from({ length: dimensions }, (_, index) => seededValue(hashString(token), index) * 0.08));

export const dotProduct = (vecA = [], vecB = []) => {
  const length = Math.min(vecA.length, vecB.length);
  let score = 0;
  for (let index = 0; index < length; index += 1) score += vecA[index] * vecB[index];
  return score;
};

export const cosineSimilarity = (vecA = [], vecB = []) => dotProduct(normalizeVector(vecA), normalizeVector(vecB));

const averageTokenVectors = (tokens, embeddings, dimensions) => {
  const knownTokens = tokens.filter((token) => embeddings[token]);
  if (knownTokens.length === 0) return Array.from({ length: dimensions }, () => 0);

  const vector = Array.from({ length: dimensions }, () => 0);
  for (const token of knownTokens) {
    const tokenVector = embeddings[token];
    for (let index = 0; index < dimensions; index += 1) vector[index] += tokenVector[index];
  }

  return normalizeVector(vector.map((value) => value / knownTokens.length));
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

  const sourceCanTeach = overlapScore(sourceOffered, targetDesired);
  const targetCanTeach = overlapScore(targetOffered, sourceDesired);
  const sharedInterest = overlapScore(getProfileTokens(source), getProfileTokens(target));

  return Math.min(1, targetCanTeach * 0.55 + sourceCanTeach * 0.35 + sharedInterest * 0.1);
};

const buildTrainingPairs = (users = []) => {
  const pairs = [];
  for (let left = 0; left < users.length; left += 1) {
    for (let right = left + 1; right < users.length; right += 1) {
      pairs.push({ left: users[left], right: users[right], label: pairLabel(users[left], users[right]) });
    }
  }
  return pairs;
};

const adjustTokenVectors = ({ embeddings, leftTokens, rightTokens, leftVector, rightVector, error, learningRate, dimensions }) => {
  const leftKnown = leftTokens.filter((token) => embeddings[token]);
  const rightKnown = rightTokens.filter((token) => embeddings[token]);
  if (leftKnown.length === 0 || rightKnown.length === 0) return;

  const leftStep = learningRate * error / leftKnown.length;
  const rightStep = learningRate * error / rightKnown.length;

  for (const token of leftKnown) {
    const vector = embeddings[token];
    for (let index = 0; index < dimensions; index += 1) vector[index] += rightVector[index] * leftStep;
    embeddings[token] = normalizeVector(vector);
  }

  for (const token of rightKnown) {
    const vector = embeddings[token];
    for (let index = 0; index < dimensions; index += 1) vector[index] += leftVector[index] * rightStep;
    embeddings[token] = normalizeVector(vector);
  }
};

export const trainCustomEmbeddingModel = (users = [], options = {}) => {
  const dimensions = options.dimensions || DEFAULT_DIMENSIONS;
  const epochs = options.epochs || DEFAULT_EPOCHS;
  const learningRate = options.learningRate || DEFAULT_LEARNING_RATE;
  const vocabulary = [...new Set(users.flatMap(getProfileTokens))].sort();
  const embeddings = Object.fromEntries(vocabulary.map((token) => [token, createInitialVector(token, dimensions)]));
  const pairs = buildTrainingPairs(users);

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (const pair of pairs) {
      const leftTokens = getProfileTokens(pair.left);
      const rightTokens = getProfileTokens(pair.right);
      const leftVector = averageTokenVectors(leftTokens, embeddings, dimensions);
      const rightVector = averageTokenVectors(rightTokens, embeddings, dimensions);
      const similarity = (cosineSimilarity(leftVector, rightVector) + 1) / 2;
      const error = pair.label - similarity;

      adjustTokenVectors({ embeddings, leftTokens, rightTokens, leftVector, rightVector, error, learningRate, dimensions });
    }
  }

  return {
    version: 1,
    modelType: 'skillswap-custom-neural-bow',
    dimensions,
    trainedAt: new Date().toISOString(),
    vocabulary,
    embeddings,
  };
};

export const createProfileEmbedding = (user = {}, model) => {
  if (!model || !model.embeddings) return [];
  return averageTokenVectors(getProfileTokens(user), model.embeddings, model.dimensions || DEFAULT_DIMENSIONS);
};

export const createRuntimeModel = (users = []) => trainCustomEmbeddingModel(users, { epochs: 20 });
