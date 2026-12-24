import { Router } from 'express';
import { getConversations, getConversation, createConversation, updateConversation, sendMessage, deleteConversation } from '../controllers/conversationController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getConversations);
router.get('/:id', auth, getConversation);
router.post('/', auth, createConversation);
router.put('/:id', auth, updateConversation);
router.post('/:id/messages', auth, sendMessage);
router.delete('/:id', auth, adminOnly, deleteConversation);

export default router;
