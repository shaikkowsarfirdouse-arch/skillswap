import Message from "../models/Message.js";
import { publishMessage, redisSubscriber } from "./redis.js";

export function handleMessageEvents(socket, io) {
  const userId = socket.handshake.query.userId;

  if (userId) {
    socket.join(`user-${userId}`);
    redisSubscriber.subscribeForUser(userId, io);
  }

  // =========================
  // SEND MESSAGE
  // =========================
  socket.on("sendMessage", async ({ sender, recipient, text, file }) => {
    try {
      if (!sender || !recipient || (!text?.trim() && !file)) return;

      const message = await Message.create({
        sender,
        recipient,
        text,
        file,
        type: file ? "file" : "text",
      });

      io.to(`user-${recipient}`).emit("receiveMessage", message);
      io.to(`user-${sender}`).emit("receiveMessage", message);

      publishMessage(recipient, message);
    } catch (err) {
      console.error("sendMessage socket error:", err);
      socket.emit("error", { message: "Failed to send message" });
    }
  });

  // =========================
  // DELIVERY STATUS
  // =========================
  socket.on("markAsDelivered", async ({ userId, chatUserId }) => {
    try {
      if (!userId || !chatUserId) return;
      await Message.updateMany(
        { recipient: userId, sender: chatUserId, delivered: false },
        { delivered: true, deliveredAt: new Date() }
      );

      const msgs = await Message.find({ recipient: userId, sender: chatUserId });
      io.to(`user-${chatUserId}`).emit("messagesDelivered", { updatedMessages: msgs });
    } catch (err) {
      console.error("markAsDelivered socket error:", err);
    }
  });

  // =========================
  // SEEN STATUS
  // =========================
  socket.on("markAsSeen", async ({ userId, chatUserId }) => {
    try {
      if (!userId || !chatUserId) return;
      await Message.updateMany(
        { recipient: userId, sender: chatUserId },
        { seen: true, seenAt: new Date() }
      );

      const msgs = await Message.find({ recipient: userId, sender: chatUserId });
      io.to(`user-${chatUserId}`).emit("messagesSeen", { updatedMessages: msgs });
    } catch (err) {
      console.error("markAsSeen socket error:", err);
    }
  });

  // =========================
  // DELETE MESSAGE
  // =========================
  socket.on("deleteMessage", async ({ messageId }) => {
    try {
      if (!messageId) return;
      const deleted = await Message.findByIdAndDelete(messageId);
      if (!deleted) return;

      io.to(`user-${deleted.sender}`).emit("messageDeleted", { messageId });
      io.to(`user-${deleted.recipient}`).emit("messageDeleted", { messageId });
    } catch (err) {
      console.error("deleteMessage socket error:", err);
    }
  });

  // =========================
  // EDIT MESSAGE
  // =========================
  socket.on("editMessage", async ({ messageId, userId, newText }) => {
    try {
      if (!messageId || !userId) return;
      const msg = await Message.findById(messageId);
      if (!msg) return;

      if (msg.sender.toString() !== String(userId)) return;

      msg.text = newText;
      msg.updatedAt = new Date();

      await msg.save();

      io.to(`user-${msg.sender}`).emit("messageEdited", { message: msg });
      io.to(`user-${msg.recipient}`).emit("messageEdited", { message: msg });
    } catch (err) {
      console.error("editMessage socket error:", err);
    }
  });

  // =========================
  // CLEAR CHAT
  // =========================
  socket.on("clearChat", async ({ userId, chatUserId }) => {
    try {
      if (!userId || !chatUserId) return;
      await Message.deleteMany({
        $or: [
          { sender: userId, recipient: chatUserId },
          { sender: chatUserId, recipient: userId },
        ],
      });

      io.to(`user-${userId}`).emit("chatCleared", { chatUserId });
      io.to(`user-${chatUserId}`).emit("chatCleared", { chatUserId: userId });
    } catch (err) {
      console.error("clearChat socket error:", err);
    }
  });
}
