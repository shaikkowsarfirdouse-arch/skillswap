import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },

  email: { 
    type: String, 
    required: true, 
    unique: true, 
    trim: true, 
    lowercase: true 
  },

  password: { type: String, required: true },

  skills: { type: [String], default: [] },
  offeredSkills: { type: [String], default: [] },
  desiredSkills: { type: [String], default: [] },
  skillContext: { type: String, default: '' },
  learningGoals: { type: [String], default: [] },
  skillLevel: { type: String, default: 'Intermediate' },
  bio: { type: String, default: '' },
  location: { type: String, default: '' },
  city: { type: String, default: '' },
  availability: { type: [String], default: [] },
  portfolioLinks: { type: [String], default: [] },
  reputationScore: { type: Number, default: 0 },
  badges: { type: [String], default: [] },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verificationBadge: { type: String, enum: ['none', 'pending', 'verified', 'rejected'], default: 'none' },
  verificationNote: { type: String, default: '' },
  totalConnections: { type: Number, default: 0 },

  isVerified: {
    type: Boolean,
    default: false,
  },

  verificationToken: String,
  verificationTokenExpires: Date,

  resetPasswordToken: String,
  resetPasswordExpires: Date,

  avatar: { type: String, default: "" },
  coverPhoto: { type: String, default: "" },

}, { timestamps: true });

export default mongoose.model('User', userSchema);
