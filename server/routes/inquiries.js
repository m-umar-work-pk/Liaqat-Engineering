import { Router } from 'express';
import { getInquiries, getInquiry, createInquiry, updateInquiry, deleteInquiry } from '../controllers/inquiryController.js';
import { auth, adminOnly, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getInquiries);
router.get('/:id', auth, getInquiry);
router.post('/', optionalAuth, createInquiry);
router.put('/:id', auth, updateInquiry);
router.delete('/:id', auth, adminOnly, deleteInquiry);

export default router;
