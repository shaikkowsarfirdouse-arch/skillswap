import User from '../models/User.js';
import Connection from '../models/Connection.js';
import AppError from '../utils/AppError.js';

export const createConnection = async (requesterId, recipientId) => {
  console.log(`🔍 createConnection: Checking connections between ${requesterId} and ${recipientId}`);
  
  if (String(requesterId) === String(recipientId)) {
    throw new AppError("You can't connect with yourself", 400);
  }

  // Check for existing ACTIVE connections (pending or accepted)
  const existingActive = await Connection.findOne({
    $or: [
      { requester: requesterId, recipient: recipientId },
      { requester: recipientId, recipient: requesterId }
    ],
    status: { $in: ['pending', 'accepted'] }
  });
  
  if (existingActive) {
    // If the other user already sent a pending request to us, mutually accept it!
    if (
      existingActive.status === 'pending' &&
      String(existingActive.requester) === String(recipientId) &&
      String(existingActive.recipient) === String(requesterId)
    ) {
      existingActive.status = 'accepted';
      await existingActive.save();

      await User.findByIdAndUpdate(existingActive.requester, { $inc: { totalConnections: 1 } });
      await User.findByIdAndUpdate(existingActive.recipient, { $inc: { totalConnections: 1 } });

      const populatedAccepted = await Connection.findById(existingActive._id)
        .populate('requester', 'username email avatar skills bio')
        .populate('recipient', 'username email avatar skills bio');

      return {
        message: 'Connection accepted',
        connection: populatedAccepted,
        autoAccepted: true,
      };
    }

    console.log(`❌ Active connection found: ${existingActive._id} with status: ${existingActive.status}`);
    throw new AppError(
      existingActive.status === 'accepted'
        ? 'You are already connected with this user'
        : 'Connection request is already pending',
      409
    );
  }

  // Check if there's a declined connection we can reactivate
  const declinedConnection = await Connection.findOne({
    $or: [
      { requester: requesterId, recipient: recipientId, status: 'declined' },
      { requester: recipientId, recipient: requesterId, status: 'declined' }
    ]
  });

  let connection;

  if (declinedConnection) {
    console.log(`🔄 Reactivating declined connection: ${declinedConnection._id}`);
    // Reactivate the declined connection
    declinedConnection.status = 'pending';
    declinedConnection.createdAt = new Date();
    connection = await declinedConnection.save();
  } else {
    console.log(`🆕 Creating new connection request`);
    // Create new connection
    connection = await Connection.create({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending'
    });
  }

  // Populate the connection data
  const populatedConnection = await Connection.findById(connection._id)
    .populate('requester', 'username email avatar skills bio')
    .populate('recipient', 'username email avatar skills bio');

  console.log(`✅ Connection ready: ${populatedConnection._id}`);
  return { message: 'Connection request sent', connection: populatedConnection };
};

export const fetchPendingConnections = async (userId) => {
  const [connections, pendingConnections] = await Promise.all([
    Connection.find({
      recipient: userId,
      status: 'pending'
    }).populate('requester', 'username email skills bio avatar'),
    Connection.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: 'pending'
    })
      .populate('requester', 'username email skills bio avatar')
      .populate('recipient', 'username email skills bio avatar'),
  ]);

  return { connections, pendingConnections };
};

export const approveConnection = async (userId, connectionId) => {
  const connection = await Connection.findOne({
    _id: connectionId,
    recipient: userId,
    status: 'pending'
  });
  if (!connection) throw new Error('Connection not found');

  connection.status = 'accepted';
  await connection.save();

  // Increment totalConnections for both users
  await User.findByIdAndUpdate(connection.requester, { $inc: { totalConnections: 1 } });
  await User.findByIdAndUpdate(connection.recipient, { $inc: { totalConnections: 1 } });

  return { message: 'Connection accepted', connection };
};

export const fetchMatches = async (userId) => {
  const connections = await Connection.find({
    $or: [{ requester: userId }, { recipient: userId }],
    status: 'accepted',
  });

  const matches = await Promise.all(
    connections.map(async (conn) => {
      const matchedUserId =
        conn.requester.toString() === userId ? conn.recipient : conn.requester;
      const user = await User.findById(matchedUserId).select('-password');
      return {
        connectionId: conn._id,
        user,
      };
    })
  );

  return matches;
};
