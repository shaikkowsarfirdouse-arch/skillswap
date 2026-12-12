import mongoose from 'mongoose';

const savedListingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'SkillListing', required: true },
}, { timestamps: true });

savedListingSchema.index({ user: 1, listing: 1 }, { unique: true });

export default mongoose.model('SavedListing', savedListingSchema);
