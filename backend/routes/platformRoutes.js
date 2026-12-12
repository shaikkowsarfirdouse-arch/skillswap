import express from 'express';
import { auth } from '../middleware/auth.js';
import {
  adminOverview,
  completeSwap,
  confirmSwap,
  counterSwap,
  createDispute,
  createFeedPost,
  createReview,
  createSkillListing,
  createSwap,
  declineSwap,
  deleteSkillListing,
  getUserReputation,
  listFeed,
  listMyDisputes,
  listNotifications,
  listPendingVerifications,
  listSavedListings,
  listSkillListings,
  listSwaps,
  markNotificationRead,
  moderateListing,
  requestVerification,
  resolveDispute,
  reviewVerification,
  saveListing,
  unsaveListing,
  updateSkillListing,
} from '../controllers/platformController.js';

const router = express.Router();

router.get('/listings', auth, listSkillListings);
router.post('/listings', auth, createSkillListing);
router.put('/listings/:id', auth, updateSkillListing);
router.delete('/listings/:id', auth, deleteSkillListing);
router.post('/listings/:id/save', auth, saveListing);
router.delete('/listings/:id/save', auth, unsaveListing);
router.get('/saved-listings', auth, listSavedListings);

router.get('/swaps', auth, listSwaps);
router.post('/swaps', auth, createSwap);
router.put('/swaps/:id/counter', auth, counterSwap);
router.put('/swaps/:id/confirm', auth, confirmSwap);
router.put('/swaps/:id/complete', auth, completeSwap);
router.put('/swaps/:id/decline', auth, declineSwap);

router.post('/reviews', auth, createReview);
router.get('/reputation/:userId', auth, getUserReputation);

router.get('/notifications', auth, listNotifications);
router.put('/notifications/:id/read', auth, markNotificationRead);

router.get('/feed', auth, listFeed);
router.post('/feed', auth, createFeedPost);

router.get('/disputes', auth, listMyDisputes);
router.post('/disputes', auth, createDispute);

router.post('/verification/request', auth, requestVerification);

router.get('/admin/overview', auth, adminOverview);
router.put('/admin/listings/:id', auth, moderateListing);
router.put('/admin/disputes/:id', auth, resolveDispute);
router.get('/admin/verifications', auth, listPendingVerifications);
router.put('/admin/verifications/:userId', auth, reviewVerification);

export default router;
