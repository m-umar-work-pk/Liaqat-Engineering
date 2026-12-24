import { Router } from 'express';
import { getProjects, getProject, getProjectStats, createProject, updateProject, deleteProject } from '../controllers/projectController.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

router.get('/stats', auth, getProjectStats);
router.get('/', auth, getProjects);
router.get('/:id', auth, getProject);
router.post('/', auth, createProject);
router.put('/:id', auth, updateProject);
router.delete('/:id', auth, adminOnly, deleteProject);

export default router;
