import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  swap: { type: mongoose.Schema.Types.ObjectId, ref: 'Swap', required: true },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skillQuality: { type: Number, min: 1, max: 5, required: true },
  punctuality: { type: Number, min: 1, max: 5, required: true },
  communication: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, default: '' },
}, { timestamps: true });

reviewSchema.index({ swap: 1, reviewer: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
