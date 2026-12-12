import Connection from '../models/Connection.js';

export function handleConnectionEvents(socket, io) {
  const userId = socket.handshake.query.userId;

  if (userId) {
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined room: user-${userId}`);
  }

  // =========================
  // CONNECTION REQUEST MANAGEMENT
  // =========================

// In your connection.js socket handler - UPDATE THIS
socket.on('send-connection-request', async (data, callback) => {
  try {
    console.log("📨 SERVER: Received send-connection-request event (NOTIFICATION ONLY)");
    console.log("📨 SERVER: Data:", data);
    
    const { requesterId, recipientId } = data;
    
    if (!requesterId || !recipientId) {
      console.error("❌ SERVER: Missing required fields");
      callback?.({ error: 'Missing required fields' });
      return;
    }

    console.log(`📨 SERVER: Sending real-time notification from ${requesterId} to ${recipientId}`);
    
    // Just emit the notification - connection is already created by API
    // Find the connection that was just created
    const connection = await Connection.findOne({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending'
    }).populate('requester', 'username email avatar')
      .populate('recipient', 'username email avatar');
    
    if (!connection) {
      console.log("❌ SERVER: Connection not found for notification");
      callback?.({ error: 'Connection not found' });
      return;
    }

    console.log(`📤 SERVER: Emitting newConnectionRequest to room: user-${recipientId}`);
    io.to(`user-${recipientId}`).emit('newConnectionRequest', connection);
    
    console.log(`📤 SERVER: Emitting to sender room: user-${requesterId}`);
    io.to(`user-${requesterId}`).emit('connection-request-sent', connection);
    
    console.log("✅ SERVER: Real-time notifications sent successfully");
    callback?.({ success: true });
    
  } catch (error) {
    console.error('❌ SERVER: Error in send-connection-request notification:', error);
    callback?.({ error: 'Failed to send real-time notification' });
  }
});

  // =========================
  // ACCEPT CONNECTION REQUEST
  // =========================
  socket.on('accept-connection-request', async ({ requestId }) => {
    try {
      if (!requestId) {
        socket.emit('error', { message: 'Request ID is required' });
        return;
      }

      const request = await Connection.findByIdAndUpdate(
        requestId,
        { status: 'accepted', acceptedAt: new Date() },
        { new: true }
      ).populate('requester', 'username email avatar').populate('recipient', 'username email avatar');
      
      if (!request) {
        socket.emit('error', { message: 'Request not found' });
        return;
      }
      
      console.log(`✅ Connection accepted: ${request.requester.username} ↔ ${request.recipient.username}`);
      
      // Emit to both users
      io.to(`user-${request.requester._id}`).emit('connectionAccepted', request);
      io.to(`user-${request.recipient._id}`).emit('connectionAccepted', request);
      
    } catch (error) {
      console.error('Error accepting connection request:', error);
      socket.emit('error', { message: 'Failed to accept connection request' });
    }
  });

  // =========================
  // DECLINE CONNECTION REQUEST
  // =========================
// In your connection.js socket handler - update the decline function
socket.on('decline-connection-request', async ({ requestId }) => {
  try {
    if (!requestId) {
      socket.emit('error', { message: 'Request ID is required' });
      return;
    }

    console.log(`🗑️ SERVER: Deleting connection request: ${requestId}`);
    
    // DELETE the connection instead of just updating status
    const deletedRequest = await Connection.findByIdAndDelete(requestId)
      .populate('requester', 'username email avatar')
      .populate('recipient', 'username email avatar');
    
    if (!deletedRequest) {
      console.log("❌ SERVER: Connection request not found for deletion");
      socket.emit('error', { message: 'Request not found' });
      return;
    }
    
    console.log(`✅ SERVER: Connection request deleted: ${deletedRequest.requester.username} → ${deletedRequest.recipient.username}`);
    
    // Notify both users about the deletion
    io.to(`user-${deletedRequest.requester._id}`).emit('connectionDeclined', { 
      _id: requestId, 
      deleted: true,
      message: 'Connection request declined and deleted' 
    });
    
    io.to(`user-${deletedRequest.recipient._id}`).emit('connectionDeclined', { 
      _id: requestId, 
      deleted: true,
      message: 'Connection request declined and deleted' 
    });
    
  } catch (error) {
    console.error('❌ SERVER: Error declining connection request:', error);
    socket.emit('error', { message: 'Failed to decline connection request' });
  }
});

  // =========================
  // REMOVE CONNECTION
  // =========================
  socket.on('remove-connection', async ({ connectionId, userId1, userId2 }) => {
    try {
      if (!connectionId || !userId1 || !userId2) {
        socket.emit('error', { message: 'Missing required fields' });
        return;
      }

      // Delete the connection from DB
      const deletedConnection = await Connection.findByIdAndDelete(connectionId);
      
      if (!deletedConnection) {
        socket.emit('error', { message: 'Connection not found' });
        return;
      }

      console.log(`🗑️ Connection removed: ${userId1} ↔ ${userId2}`);
      
      // Notify both users to update their UI
      io.to(`user-${userId1}`).emit('connectionRemoved', { connectionId });
      io.to(`user-${userId2}`).emit('connectionRemoved', { connectionId });
      
    } catch (err) {
      console.error('Error removing connection:', err);
      socket.emit('error', { message: 'Failed to remove connection' });
    }
  });

  // =========================
  // GET CONNECTED USERS
  // =========================
  socket.on('getConnectedUsers', async () => {
    try {
      const userId = socket.handshake.query.userId;
      
      if (!userId) {
        socket.emit('error', { message: 'User ID not found' });
        return;
      }

      const connectedUsers = await Connection.find({
        $or: [
          { requester: userId, status: 'accepted' },
          { recipient: userId, status: 'accepted' }
        ]
      }).populate('requester', 'username email avatar').populate('recipient', 'username email avatar');
      
      socket.emit('connectedUsers', connectedUsers);
    } catch (error) {
      console.error('Error getting connected users:', error);
      socket.emit('error', { message: 'Failed to get connected users' });
    }
  });

  // =========================
  // TYPING INDICATORS
  // =========================
  socket.on('typing', ({ to, from }) => {
    if (!to || !from) return;
    io.to(`user-${to}`).emit('typing', { from });
  });

  socket.on('stopTyping', ({ to, from }) => {
    if (!to || !from) return;
    io.to(`user-${to}`).emit('stopTyping', { from });
  });
  
socket.on("callUser", ({ userToCall, signalData, from, callType }) => {
  if (!userToCall || !signalData || !from) return;
  
  console.log(`Call initiated from ${from} → ${userToCall} (${callType || 'video'})`);
  socket.to(`user-${userToCall}`).emit("incomingCall", { from, signalData, callType: callType || 'video' });
});

socket.on("answerCall", ({ to, signalData }) => {
  if (!to || !signalData) return;
  
  console.log(`Call answered by ${socket.id} → ${to}`);
  socket.to(`user-${to}`).emit("callAccepted", signalData);
});

socket.on("iceCandidate", ({ to, candidate }) => {
  if (!to || !candidate) return;
  socket.to(`user-${to}`).emit("iceCandidate", candidate);
});

socket.on("endCall", ({ to, from }) => {
  if (!to || !from) return;
  
  console.log(`Call ended: ${from} → ${to}`);
  
  // Only notify the other user that the call was ended
  // The user who ended it already knows
  socket.to(`user-${to}`).emit("callEnded", { endedBy: from });
});

socket.on("rejectCall", ({ to, from }) => {
  if (!to || !from) return;
  
  console.log(`Call rejected: ${from} → ${to}`);
  socket.to(`user-${to}`).emit("callRejected", { rejectedBy: from });
});

  socket.on("join-room", (userId) => {
    if (!userId) return;
    
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined room: user-${userId}`);
  });
}