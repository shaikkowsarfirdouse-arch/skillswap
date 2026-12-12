import mongoose from 'mongoose';

const feedPostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['swap_completed', 'new_member', 'skill_spotlight', 'announcement'], default: 'announcement' },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  skillCategory: { type: String, default: '' },
  visibility: { type: String, enum: ['public', 'admin'], default: 'public' },
}, { timestamps: true });

export default mongoose.model('FeedPost', feedPostSchema);
