import { Router } from 'express';
import { getUsers, getUser, updateUser, deleteUser } from '../controllers/userController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getUsers);
router.get('/:collection/:id', auth, getUser);
router.put('/:collection/:id', auth, adminOnly, updateUser);
router.delete('/:collection/:id', auth, adminOnly, deleteUser);

export default router;
