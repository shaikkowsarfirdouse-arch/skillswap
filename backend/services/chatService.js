import cloudinary from '../utils/cloudinary.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { getIO } from '../sockets/io.js';
import https from 'https';
import http from 'http';

const hasCloudinaryConfig = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

// File upload service
export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const isImage = req.file.mimetype.startsWith('image/');

    if (isImage && hasCloudinaryConfig()) {
      // Images → Cloudinary (public delivery works fine for images)
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'skillswap-chat', resource_type: 'image' },
          (error, result) => { if (error) return reject(error); resolve(result); }
        );
        stream.end(req.file.buffer);
      });

      return res.json({
        url: result.secure_url,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        storage: 'cloudinary',
      });
    }

    // Non-images → store as base64 data URI served by our own proxy
    // This avoids Cloudinary raw-delivery auth issues entirely.
    // Max 20 MB is enforced by multer so this is safe for chat attachments.
    const base64 = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${base64}`;

    return res.json({
      url: dataUri,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      storage: 'inline',
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Failed to upload file' });
  }
};

// Proxy download — handles both data: URIs (inline storage) and Cloudinary URLs.
export const proxyDownload = async (req, res) => {
  const { url, name, mime } = req.query;
  if (!url) return res.status(400).json({ error: 'url param required' });

  const filename = name || 'download';
  const contentType = mime || 'application/octet-stream';

  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'private, max-age=3600');

  // ── Inline data URI (non-image files stored as base64) ──────────────────────
  const decodedUrl = decodeURIComponent(url);
  if (decodedUrl.startsWith('data:')) {
    const commaIdx = decodedUrl.indexOf(',');
    if (commaIdx === -1) return res.status(400).json({ error: 'Malformed data URI' });
    const base64Data = decodedUrl.slice(commaIdx + 1);
    const buffer = Buffer.from(base64Data, 'base64');
    return res.end(buffer);
  }

  // ── Remote URL (Cloudinary images) ──────────────────────────────────────────
  let parsed;
  try {
    parsed = new URL(decodedUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid url' });
  }
  if (!parsed.hostname.endsWith('cloudinary.com')) {
    return res.status(403).json({ error: 'Forbidden host' });
  }

  const protocol = parsed.protocol === 'https:' ? https : http;
  protocol.get(parsed.toString(), (upstream) => {
    if (upstream.statusCode !== 200) {
      upstream.resume();
      if (!res.headersSent) res.status(502).json({ error: 'Failed to fetch file', cloudinaryStatus: upstream.statusCode });
      return;
    }
    upstream.pipe(res);
  }).on('error', (err) => {
    console.error('Proxy download error:', err);
    if (!res.headersSent) res.status(502).json({ error: 'Proxy error' });
  });
};

// Clear chat service
export const clearChat = async (req, res) => {
  try {
    const { chatUserId } = req.params;
    const userId = req.userId;

    await Message.deleteMany({
      $or: [
        { sender: userId, recipient: chatUserId },
        { sender: chatUserId, recipient: userId }
      ]
    });

    const io = getIO();
    io.to(`user-${userId}`).emit('chatCleared', { 
      chatUserId,
      clearedBy: userId 
    });
    io.to(`user-${chatUserId}`).emit('chatCleared', {
      chatUserId: userId,
      clearedBy: userId
    });

    res.json({ message: 'Chat cleared successfully' });
  } catch (err) {
    console.error('Error clearing chat:', err);
    res.status(500).json({ error: 'Failed to clear chat' });
  }
};

// Get chat messages service

export const getChatMessages = async (req, res, next) => {
  try {
    const userId = req.userId;
    const chatUserId = req.params.id;

    // Validate input
    if (!chatUserId) return res.status(400).json({ error: 'Chat user ID is required' });

    // Get chat messages between the two users
    const messages = await Message.find({
      $or: [
        { sender: userId, recipient: chatUserId },
        { sender: chatUserId, recipient: userId }
      ]
    }).sort({ createdAt: 1 });

    // ✅ Fetch recipient basic info
    const recipient = await User.findById(chatUserId).select('username email skills');

    res.status(200).json({ messages, recipient });
  } catch (err) {
    console.error('Failed to get chat messages:', err);
    next(err);
  }
};
