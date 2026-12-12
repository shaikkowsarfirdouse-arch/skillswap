import express from 'express';
import { auth } from '../middleware/auth.js';
import { getAllUsers, getUserById, getUserStats } from '../controllers/userController.js';
import { upload } from "../utils/multerConfig.js";
import { uploadAvatar, uploadCoverPhoto } from "../controllers/fileUploadController.js";

const router = express.Router();

router.get('/stats', auth, getUserStats);
router.get('/', auth, getAllUsers);
router.get('/:id', auth, getUserById);
router.put("/:id/avatar", auth, upload.single("avatar"), uploadAvatar);
router.put("/:id/cover", auth, upload.single("cover"), uploadCoverPhoto);

export default router;
