import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRecommendationEngine } from '../services/evaluationService.js';

test('evaluateRecommendationEngine shows embedding recommendations outperform the keyword baseline', () => {
  const users = [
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
  ];

  const evaluation = evaluateRecommendationEngine('u1', users, [], ['u2'], 2);

  assert.equal(evaluation.embedding.precisionAtK >= evaluation.keyword.precisionAtK, true);
  assert.equal(evaluation.embedding.recallAtK >= evaluation.keyword.recallAtK, true);
});
