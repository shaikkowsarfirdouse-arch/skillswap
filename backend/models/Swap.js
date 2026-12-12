import mongoose from 'mongoose';

const swapSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  offeredSkill: { type: String, required: true },
  requestedSkill: { type: String, required: true },
  sessionFormat: { type: String, enum: ['Online', 'In-Person', 'Hybrid'], default: 'Online' },
  proposedDates: { type: [Date], default: [] },
  selectedDate: { type: Date },
  durationMinutes: { type: Number, default: 60 },
  location: { type: String, default: '' },
  videoLink: { type: String, default: '' },
  notes: { type: String, default: '' },
  counterHistory: [{
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    offeredSkill: String,
    requestedSkill: String,
    sessionFormat: String,
    proposedDates: [Date],
    selectedDate: Date,
    durationMinutes: Number,
    location: String,
    videoLink: String,
    notes: String,
    createdAt: { type: Date, default: Date.now },
  }],
  requesterConfirmed: { type: Boolean, default: false },
  recipientConfirmed: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['proposed', 'countered', 'confirmed', 'scheduled', 'completed', 'declined', 'cancelled', 'disputed'],
    default: 'proposed',
    index: true,
  },
  completedAt: { type: Date },
}, { timestamps: true });

export default mongoose.model('Swap', swapSchema);
