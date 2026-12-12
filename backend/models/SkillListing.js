import mongoose from 'mongoose';

const skillListingSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['offering', 'seeking'], required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'General', index: true },
  tags: { type: [String], default: [], index: true },
  proficiencyLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Expert'], default: 'Intermediate' },
  sessionFormat: { type: String, enum: ['Online', 'In-Person', 'Hybrid'], default: 'Online' },
  estimatedMinutes: { type: Number, default: 60 },
  city: { type: String, default: '', index: true },
  portfolioLinks: { type: [String], default: [] },
  mediaUrls: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'paused', 'removed'], default: 'active' },
  flagged: { type: Boolean, default: false },
}, { timestamps: true });

skillListingSchema.index({
  title: 'text',
  description: 'text',
  category: 'text',
  tags: 'text',
  city: 'text',
});

export default mongoose.model('SkillListing', skillListingSchema);
