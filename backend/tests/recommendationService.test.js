import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRecommendations } from '../services/recommendationService.js';
import { createNeuralProfileEmbedding, trainNeuralRecommendationModel } from '../services/neuralRecommendationModel.js';

const sampleUsers = [
  {
    _id: 'u1',
    username: 'Alice',
    offeredSkills: ['React', 'Node.js'],
    desiredSkills: ['Python', 'Machine Learning'],
    skillContext: 'I build web apps and want to learn AI.',
    learningGoals: ['Build AI features'],
    skills: ['React', 'Node.js'],
  },
  {
    _id: 'u2',
    username: 'Bob',
    offeredSkills: ['Python', 'Machine Learning'],
    desiredSkills: ['React', 'UI design'],
    skillContext: 'I teach AI and enjoy frontend collaboration.',
    learningGoals: ['Improve frontend skills'],
    skills: ['Python', 'Machine Learning'],
  },
  {
    _id: 'u3',
    username: 'Carol',
    offeredSkills: ['Photography', 'Video editing'],
    desiredSkills: ['Cooking'],
    skillContext: 'I love creating visual stories.',
    learningGoals: ['Create better content'],
    skills: ['Photography'],
  },
  {
    _id: 'u4',
    username: 'Diana',
    offeredSkills: ['Node.js', 'Express'],
    desiredSkills: ['React'],
    skillContext: 'I build APIs and enjoy learning UI.',
    learningGoals: ['Improve UI skills'],
    skills: ['Node.js', 'Express'],
  },
];

test('generateRecommendations ranks complementary matches ahead of unrelated users', () => {
  const recommendations = generateRecommendations('u1', sampleUsers, []);

  assert.equal(recommendations.length, 3);
  assert.equal(recommendations[0].user._id, 'u2');
  assert.equal(recommendations[0].matchType, 'complementary');
  assert.equal(recommendations[0].modelType, 'skillswap-custom-two-tower-dl');
  assert.ok(recommendations[0].score > recommendations[1].score);
});

test('generateRecommendations excludes already connected users', () => {
  const users = [
    {
      _id: 'u1',
      username: 'Alice',
      offeredSkills: ['React'],
      desiredSkills: ['Python'],
      skillContext: 'Frontend developer',
      learningGoals: [],
      skills: ['React'],
    },
    {
      _id: 'u2',
      username: 'Bob',
      offeredSkills: ['Python'],
      desiredSkills: ['React'],
      skillContext: 'AI enthusiast',
      learningGoals: [],
      skills: ['Python'],
    },
    {
      _id: 'u3',
      username: 'Carol',
      offeredSkills: ['Design'],
      desiredSkills: ['React'],
      skillContext: 'Product designer',
      learningGoals: [],
      skills: ['Design'],
    },
  ];

  const recommendations = generateRecommendations('u1', users, [{ userId: 'u2' }]);

  assert.equal(recommendations.some((item) => item.user._id === 'u2'), false);
});

test('trainNeuralRecommendationModel creates a custom deep learning model', () => {
  const model = trainNeuralRecommendationModel(sampleUsers, {
    inputDimensions: 48,
    hiddenDimensions: 12,
    embeddingDimensions: 8,
    epochs: 4,
  });
  const embedding = createNeuralProfileEmbedding(sampleUsers[0], model);

  assert.equal(model.modelType, 'skillswap-custom-two-tower-dl');
  assert.equal(model.weights.hidden.length, 12);
  assert.equal(model.weights.embedding.length, 8);
  assert.equal(embedding.length, 8);
  assert.ok(model.trainingPairs > 0);
});
