import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createNeuralProfileEmbedding, createRuntimeNeuralModel } from './neuralRecommendationModel.js';
import { cosineSimilarity, normalizeText } from './customEmbeddingModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAVED_MODEL_PATH = path.resolve(__dirname, '../ml/recommendation-model.json');

const SKILL_DOMAINS = [
  ['machine learning', 'ml', 'deep learning', 'dl', 'artificial intelligence', 'ai', 'neural networks', 'pytorch', 'tensorflow', 'keras', 'scikit-learn', 'sklearn', 'data science', 'nlp', 'natural language processing', 'computer vision', 'reinforcement learning', 'big data'],
  ['javascript', 'js', 'typescript', 'ts', 'react', 'react.js', 'next.js', 'vue', 'vue.js', 'angular', 'html', 'css', 'tailwind', 'tailwind css', 'frontend', 'web development'],
  ['node', 'node.js', 'express', 'express.js', 'python', 'django', 'flask', 'fastapi', 'java', 'spring', 'spring boot', 'backend', 'sql', 'postgresql', 'postgres', 'mongodb', 'mongo', 'redis'],
];

const loadSavedModel = () => {
  try {
    const model = JSON.parse(fs.readFileSync(SAVED_MODEL_PATH, 'utf8'));
    return model.modelType === 'skillswap-custom-two-tower-dl' ? model : null;
  } catch {
    return null;
  }
};

const getRecommendationModel = (users) => loadSavedModel() || createRuntimeNeuralModel(users);

const checkSkillMatch = (skillA, skillB) => {
  const a = normalizeText(skillA);
  const b = normalizeText(skillB);

  if (!a || !b) return 0;
  if (a === b) return 1.0;

  const tokensA = a.split(/\s+/);
  const tokensB = b.split(/\s+/);

  if (a.length <= 2 || b.length <= 2) {
    if (tokensA.includes(b) || tokensB.includes(a)) return 0.85;
  } else if (a.includes(b) || b.includes(a)) {
    return 0.85;
  }

  for (const domain of SKILL_DOMAINS) {
    const aInDomain = domain.some((term) => a === term || (term.length > 2 && a.includes(term)));
    const bInDomain = domain.some((term) => b === term || (term.length > 2 && b.includes(term)));
    if (aInDomain && bInDomain) return 0.75;
  }

  return 0;
};

const getCurrentUserProfile = (currentUser, users) => {
  if (currentUser && typeof currentUser === 'object') return currentUser;
  return users.find((user) => String(user._id) === String(currentUser));
};

const userId = (user) => (user?._id ? String(user._id) : String(user));

export const generateRecommendations = (currentUser, users = [], connectedUserIds = []) => {
  const currentUserProfile = getCurrentUserProfile(currentUser, users);
  if (!currentUserProfile) return [];

  const currentUserIdStr = userId(currentUserProfile);
  const excludedIds = new Set(connectedUserIds.map((entry) => String(entry.userId || entry)));
  excludedIds.add(currentUserIdStr);

  const recommendationModel = getRecommendationModel([currentUserProfile, ...users]);
  const currentEmbedding = createNeuralProfileEmbedding(currentUserProfile, recommendationModel);

  const currentOffered = [
    ...(Array.isArray(currentUserProfile.offeredSkills) ? currentUserProfile.offeredSkills : []),
    ...(Array.isArray(currentUserProfile.skills) ? currentUserProfile.skills : []),
  ];

  const currentDesired = [
    ...(Array.isArray(currentUserProfile.desiredSkills) ? currentUserProfile.desiredSkills : []),
    ...(Array.isArray(currentUserProfile.learningGoals) ? currentUserProfile.learningGoals : []),
  ];

  const scored = users
    .filter((user) => {
      const userIdStr = userId(user);
      return userIdStr !== currentUserIdStr && !excludedIds.has(userIdStr);
    })
    .map((user) => {
      const targetEmbedding = createNeuralProfileEmbedding(user, recommendationModel);
      const neuralSimilarity = Math.max(0, cosineSimilarity(currentEmbedding, targetEmbedding));

      const targetOffered = [
        ...(Array.isArray(user.offeredSkills) ? user.offeredSkills : []),
        ...(Array.isArray(user.skills) ? user.skills : []),
      ];

      const targetDesired = [
        ...(Array.isArray(user.desiredSkills) ? user.desiredSkills : []),
        ...(Array.isArray(user.learningGoals) ? user.learningGoals : []),
      ];

      let desiredToOfferedScore = 0;
      if (targetOffered.length > 0) {
        for (const desiredSkill of currentDesired) {
          let maxMatch = 0;
          for (const offeredSkill of targetOffered) {
            maxMatch = Math.max(maxMatch, checkSkillMatch(desiredSkill, offeredSkill));
          }
          desiredToOfferedScore += maxMatch;
        }
      }

      let offeredToDesiredScore = 0;
      if (targetDesired.length > 0) {
        for (const offeredSkill of currentOffered) {
          let maxMatch = 0;
          for (const desiredSkill of targetDesired) {
            maxMatch = Math.max(maxMatch, checkSkillMatch(offeredSkill, desiredSkill));
          }
          offeredToDesiredScore += maxMatch;
        }
      }

      const complementScore = offeredToDesiredScore * 1.5 + desiredToOfferedScore * 2.5;
      const isComplementary = offeredToDesiredScore > 0 || desiredToOfferedScore > 0;
      const score = neuralSimilarity + complementScore + (isComplementary ? 0.5 : 0);

      return {
        user,
        score: Number(score.toFixed(3)),
        reason: isComplementary
          ? 'Custom two-tower neural model similarity and complementary skills'
          : 'Custom two-tower neural model similarity based on shared interests',
        matchType: isComplementary ? 'complementary' : 'semantic',
        modelType: recommendationModel.modelType,
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 6);
};
