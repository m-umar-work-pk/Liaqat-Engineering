import { Router } from 'express';
import { register, login, getMe, logout, forceLogout } from '../controllers/authController.js';
import { validate, registerSchema, loginSchema } from '../utils/validation.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', getMe);
router.post('/logout', auth, logout);
router.post('/force-logout/:uid', auth, adminOnly, forceLogout);

export default router;
