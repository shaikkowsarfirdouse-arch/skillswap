import User from '../models/User.js';
import Connection from '../models/Connection.js';
import { generateRecommendations } from '../services/recommendationService.js';

export const getRecommendations = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.userId;

    const [currentUser, users, connections] = await Promise.all([
      User.findById(userId).select('-password'),
      User.find({ _id: { $ne: userId } }).select('-password'),
      Connection.find({
        $or: [{ requester: userId }, { recipient: userId }],
        status: { $in: ['pending', 'accepted'] },
      }).lean(),
    ]);

    if (!currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const connectedUserIds = connections.map((connection) => ({
      userId: connection.requester.toString() === userId.toString() ? connection.recipient.toString() : connection.requester.toString(),
    }));

    const recommendations = generateRecommendations(currentUser, users, connectedUserIds);
    res.status(200).json({ recommendations });
  } catch (error) {
    next(error);
  }
};
