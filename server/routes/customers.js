import { Router } from 'express';
import { getCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer } from '../controllers/customerController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getCustomers);
router.get('/:id', auth, getCustomer);
router.post('/', auth, adminOnly, createCustomer);
router.put('/:id', auth, adminOnly, updateCustomer);
router.delete('/:id', auth, adminOnly, deleteCustomer);

export default router;
