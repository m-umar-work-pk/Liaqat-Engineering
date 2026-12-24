import { Router } from 'express';
import { getMachines, getMachine, createMachine, updateMachine, deleteMachine } from '../controllers/machineController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getMachines);
router.get('/:id', auth, getMachine);
router.post('/', auth, adminOnly, createMachine);
router.put('/:id', auth, adminOnly, updateMachine);
router.delete('/:id', auth, adminOnly, deleteMachine);

export default router;
