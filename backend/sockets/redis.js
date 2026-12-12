import { pubClient, subClient } from "../utils/redisClient.js";

const CHANNEL_PREFIX = "chat";

export const publishMessage = async (userId, message) => {
  if (!pubClient?.isReady) return;
  try {
    await pubClient.publish(`${CHANNEL_PREFIX}:${userId}`, JSON.stringify(message));
  } catch (err) {
    console.error("Redis publish error:", err.message || err);
  }
};

export const redisSubscriber = {
  channels: new Set(),

  async subscribeForUser(userId, io) {
    if (!subClient?.isReady) return;
    const channel = `${CHANNEL_PREFIX}:${userId}`;

    if (!this.channels.has(channel)) {
      this.channels.add(channel);

      try {
        await subClient.subscribe(channel, (msgStr) => {
          const message = JSON.parse(msgStr);
          io.to(`user-${userId}`).emit("receiveMessage", message);
        });
      } catch (err) {
        this.channels.delete(channel);
        console.error("Redis subscribe error:", err.message || err);
      }
    }
  },

  async unsubscribe(userId) {
    if (!subClient?.isReady) return;
    const channel = `${CHANNEL_PREFIX}:${userId}`;
    if (this.channels.has(channel)) {
      try {
        await subClient.unsubscribe(channel);
      } catch (err) {
        console.error("Redis unsubscribe error:", err.message || err);
      } finally {
        this.channels.delete(channel);
      }
    }
  }
};
