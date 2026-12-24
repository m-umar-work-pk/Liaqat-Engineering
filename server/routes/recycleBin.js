import { Router } from 'express';
import { getRecycleBin, addToRecycleBin, restoreFromRecycleBin, permanentDelete, clearRecycleBin } from '../controllers/recycleBinController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, adminOnly, getRecycleBin);
router.post('/', auth, addToRecycleBin);
router.post('/:id/restore', auth, adminOnly, restoreFromRecycleBin);
router.delete('/:id', auth, adminOnly, permanentDelete);
router.delete('/', auth, adminOnly, clearRecycleBin);

export default router;
