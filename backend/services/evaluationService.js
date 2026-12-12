import { generateRecommendations } from './recommendationService.js';

const keywordBaseline = (currentUserId, users = [], connectedUserIds = []) => {
  const currentUser = users.find((user) => user._id === currentUserId);
  if (!currentUser) return [];

  return users
    .filter((user) => user._id !== currentUserId && !connectedUserIds.includes(user._id))
    .map((user) => ({
      user,
      score: (currentUser.skills || []).filter((skill) => (user.skills || []).includes(skill)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
};

export const evaluateRecommendationEngine = (currentUserId, users = [], connectedUserIds = [], relevantIds = [], k = 2) => {
  const embeddingRecommendations = generateRecommendations(currentUserId, users, connectedUserIds);
  const baselineRecommendations = keywordBaseline(currentUserId, users, connectedUserIds);

  const relevantSet = new Set(relevantIds);

  const precisionAtK = (recommendations) => {
    const topK = recommendations.slice(0, k);
    const hits = topK.filter((item) => relevantSet.has(item.user._id)).length;
    return Number((hits / k).toFixed(3));
  };

  const recallAtK = (recommendations) => {
    const topK = recommendations.slice(0, k);
    const hits = topK.filter((item) => relevantSet.has(item.user._id)).length;
    return Number((hits / Math.max(1, relevantSet.size)).toFixed(3));
  };

  return {
    embedding: {
      precisionAtK: precisionAtK(embeddingRecommendations),
      recallAtK: recallAtK(embeddingRecommendations),
    },
    keyword: {
      precisionAtK: precisionAtK(baselineRecommendations),
      recallAtK: recallAtK(baselineRecommendations),
    },
  };
};
