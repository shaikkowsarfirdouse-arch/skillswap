import Dispute from '../models/Dispute.js';
import FeedPost from '../models/FeedPost.js';
import Notification from '../models/Notification.js';
import Review from '../models/Review.js';
import SavedListing from '../models/SavedListing.js';
import SkillListing from '../models/SkillListing.js';
import Swap from '../models/Swap.js';
import User from '../models/User.js';

const listingPopulate = 'username avatar bio skills offeredSkills desiredSkills city verificationBadge reputationScore';

const notify = async ({ user, type, title, message, link = '' }) => {
  if (!user) return null;
  return Notification.create({ user, type, title, message, link });
};

const requireParticipant = (swap, userId) => {
  const id = String(userId);
  return String(swap.requester) === id || String(swap.recipient) === id;
};

const averageReview = (review) =>
  Number(((review.skillQuality + review.punctuality + review.communication) / 3).toFixed(2));

export const listSkillListings = async (req, res, next) => {
  try {
    const { q, category, tag, level, format, city, type } = req.query;
    const filter = { status: 'active' };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (level) filter.proficiencyLevel = level;
    if (format) filter.sessionFormat = format;
    if (city) filter.city = new RegExp(city, 'i');
    if (tag) filter.tags = new RegExp(tag, 'i');
    if (q) filter.$text = { $search: q };

    const listings = await SkillListing.find(filter)
      .populate('owner', listingPopulate)
      .sort(q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .limit(80);

    res.json({ listings });
  } catch (err) {
    next(err);
  }
};

export const createSkillListing = async (req, res, next) => {
  try {
    const listing = await SkillListing.create({ ...req.body, owner: req.userId });
    const populated = await SkillListing.findById(listing._id).populate('owner', listingPopulate);
    await FeedPost.create({
      author: req.userId,
      type: 'skill_spotlight',
      title: `${populated.owner.username} listed ${listing.title}`,
      body: listing.description,
      skillCategory: listing.category,
    });
    res.status(201).json({ listing: populated });
  } catch (err) {
    next(err);
  }
};

export const deleteSkillListing = async (req, res, next) => {
  try {
    const listing = await SkillListing.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!listing) return res.status(404).json({ error: 'Listing not found or not yours' });
    await SavedListing.deleteMany({ listing: req.params.id });
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    next(err);
  }
};

export const updateSkillListing = async (req, res, next) => {
  try {
    const listing = await SkillListing.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      req.body,
      { new: true },
    ).populate('owner', listingPopulate);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    res.json({ listing });
  } catch (err) {
    next(err);
  }
};

export const saveListing = async (req, res, next) => {
  try {
    const saved = await SavedListing.findOneAndUpdate(
      { user: req.userId, listing: req.params.id },
      { user: req.userId, listing: req.params.id },
      { upsert: true, new: true },
    ).populate({ path: 'listing', populate: { path: 'owner', select: listingPopulate } });
    res.status(201).json({ saved });
  } catch (err) {
    next(err);
  }
};

export const unsaveListing = async (req, res, next) => {
  try {
    await SavedListing.deleteOne({ user: req.userId, listing: req.params.id });
    res.json({ message: 'Listing removed from saved items' });
  } catch (err) {
    next(err);
  }
};

export const listSavedListings = async (req, res, next) => {
  try {
    const saved = await SavedListing.find({ user: req.userId })
      .populate({ path: 'listing', populate: { path: 'owner', select: listingPopulate } })
      .sort({ createdAt: -1 });
    res.json({ saved });
  } catch (err) {
    next(err);
  }
};

export const createSwap = async (req, res, next) => {
  try {
    const swap = await Swap.create({ ...req.body, requester: req.userId, status: 'proposed' });
    await notify({
      user: req.body.recipient,
      type: 'swap_request',
      title: 'New swap proposal',
      message: `${req.body.offeredSkill} for ${req.body.requestedSkill}`,
      link: '/swaps',
    });
    res.status(201).json({ swap });
  } catch (err) {
    next(err);
  }
};

export const listSwaps = async (req, res, next) => {
  try {
    const swaps = await Swap.find({
      $or: [{ requester: req.userId }, { recipient: req.userId }],
    })
      .populate('requester recipient', 'username avatar email')
      .sort({ updatedAt: -1 });
    res.json({ swaps });
  } catch (err) {
    next(err);
  }
};

export const counterSwap = async (req, res, next) => {
  try {
    const swap = await Swap.findById(req.params.id);
    if (!swap || !requireParticipant(swap, req.userId)) return res.status(404).json({ error: 'Swap not found' });

    const update = { ...req.body };
    swap.counterHistory.push({ ...update, by: req.userId });
    Object.assign(swap, update, {
      status: 'countered',
      requesterConfirmed: false,
      recipientConfirmed: false,
    });
    await swap.save();

    const otherUser = String(swap.requester) === String(req.userId) ? swap.recipient : swap.requester;
    await notify({ user: otherUser, type: 'swap_counter', title: 'Swap counter-offer received', message: swap.notes, link: '/swaps' });
    res.json({ swap });
  } catch (err) {
    next(err);
  }
};

export const confirmSwap = async (req, res, next) => {
  try {
    const swap = await Swap.findById(req.params.id);
    if (!swap || !requireParticipant(swap, req.userId)) return res.status(404).json({ error: 'Swap not found' });

    if (String(swap.requester) === String(req.userId)) swap.requesterConfirmed = true;
    if (String(swap.recipient) === String(req.userId)) swap.recipientConfirmed = true;
    if (swap.requesterConfirmed && swap.recipientConfirmed) swap.status = 'confirmed';
    await swap.save();

    res.json({ swap });
  } catch (err) {
    next(err);
  }
};

export const completeSwap = async (req, res, next) => {
  try {
    const swap = await Swap.findById(req.params.id);
    if (!swap || !requireParticipant(swap, req.userId)) return res.status(404).json({ error: 'Swap not found' });
    swap.status = 'completed';
    swap.completedAt = new Date();
    await swap.save();
    await FeedPost.create({ author: req.userId, type: 'swap_completed', title: 'A SkillSwap session was completed', body: `${swap.offeredSkill} for ${swap.requestedSkill}` });
    res.json({ swap });
  } catch (err) {
    next(err);
  }
};

export const declineSwap = async (req, res, next) => {
  try {
    const swap = await Swap.findById(req.params.id);
    if (!swap || !requireParticipant(swap, req.userId)) return res.status(404).json({ error: 'Swap not found' });
    swap.status = 'declined';
    await swap.save();
    res.json({ swap });
  } catch (err) {
    next(err);
  }
};

export const createReview = async (req, res, next) => {
  try {
    const swap = await Swap.findById(req.body.swap);
    if (!swap || swap.status !== 'completed' || !requireParticipant(swap, req.userId)) {
      return res.status(400).json({ error: 'Only completed participant swaps can be reviewed' });
    }
    const reviewee = String(swap.requester) === String(req.userId) ? swap.recipient : swap.requester;
    const review = await Review.create({ ...req.body, reviewer: req.userId, reviewee });
    const reviews = await Review.find({ reviewee });
    const reputationScore = Number((reviews.reduce((sum, item) => sum + averageReview(item), 0) / reviews.length).toFixed(2));
    const badges = [];
    if (reviews.length >= 1) badges.push('Reviewed Member');
    if (reviews.length >= 10) badges.push('10 Swaps Completed');
    if (reputationScore >= 4.7) badges.push('Top Rated Teacher');
    await User.findByIdAndUpdate(reviewee, { reputationScore, badges });
    res.status(201).json({ review, reputationScore, badges });
  } catch (err) {
    next(err);
  }
};

export const getUserReputation = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId }).populate('reviewer', 'username avatar').sort({ createdAt: -1 });
    const user = await User.findById(req.params.userId).select('reputationScore badges verificationBadge');
    res.json({ reviews, reputation: user });
  } catch (err) {
    next(err);
  }
};

export const listNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(60);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { read: true }, { new: true });
    res.json({ notification });
  } catch (err) {
    next(err);
  }
};

export const listFeed = async (req, res, next) => {
  try {
    const posts = await FeedPost.find({ visibility: 'public' }).populate('author', 'username avatar').sort({ createdAt: -1 }).limit(80);
    res.json({ posts });
  } catch (err) {
    next(err);
  }
};

export const createFeedPost = async (req, res, next) => {
  try {
    const post = await FeedPost.create({ ...req.body, author: req.userId });
    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
};

export const createDispute = async (req, res, next) => {
  try {
    const dispute = await Dispute.create({ ...req.body, reporter: req.userId });
    res.status(201).json({ dispute });
  } catch (err) {
    next(err);
  }
};

export const listMyDisputes = async (req, res, next) => {
  try {
    const disputes = await Dispute.find({ $or: [{ reporter: req.userId }, { against: req.userId }] })
      .populate('reporter against', 'username avatar')
      .sort({ createdAt: -1 });
    res.json({ disputes });
  } catch (err) {
    next(err);
  }
};

export const adminOverview = async (req, res, next) => {
  try {
    const admin = await User.findById(req.userId);
    if (admin?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const [users, listings, swaps, completedSwaps, disputes, flaggedListings, popularCategories] = await Promise.all([
      User.countDocuments(),
      SkillListing.countDocuments(),
      Swap.countDocuments(),
      Swap.countDocuments({ status: 'completed' }),
      Dispute.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
      SkillListing.find({ flagged: true }).populate('owner', 'username email').limit(20),
      SkillListing.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    ]);
    res.json({ stats: { users, listings, swaps, completedSwaps, disputes }, flaggedListings, popularCategories });
  } catch (err) {
    next(err);
  }
};

export const moderateListing = async (req, res, next) => {
  try {
    const admin = await User.findById(req.userId);
    if (admin?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const listing = await SkillListing.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ listing });
  } catch (err) {
    next(err);
  }
};

export const resolveDispute = async (req, res, next) => {
  try {
    const admin = await User.findById(req.userId);
    if (admin?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const dispute = await Dispute.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ dispute });
  } catch (err) {
    next(err);
  }
};

export const listPendingVerifications = async (req, res, next) => {
  try {
    const admin = await User.findById(req.userId);
    if (admin?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    const users = await User.find({ verificationBadge: 'pending' })
      .select('username email avatar bio skills verificationNote verificationBadge createdAt')
      .sort({ updatedAt: 1 }); // oldest request first
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

export const reviewVerification = async (req, res, next) => {
  try {
    const admin = await User.findById(req.userId);
    if (admin?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

    const { status, adminNote } = req.body; // status: 'verified' | 'rejected'
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'status must be verified or rejected' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { verificationBadge: status, verificationNote: adminNote || '' },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ error: 'User not found' });

    await notify({
      user: user._id,
      type: 'verification',
      title: status === 'verified' ? 'Your identity has been verified ✅' : 'Verification request rejected',
      message: adminNote || (status === 'verified' ? 'You now have a verified badge on your profile.' : 'Your verification request was not approved.'),
      link: '/profile',
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
};

export const requestVerification = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.userId, {
      verificationBadge: 'pending',
      verificationNote: req.body.note || '',
    }, { new: true }).select('-password');
    res.json({ user });
  } catch (err) {
    next(err);
  }
};
