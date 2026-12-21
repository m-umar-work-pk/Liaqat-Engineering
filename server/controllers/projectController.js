import Project from '../models/Project.js';

export const getProjects = async (req, res, next) => {
  try {
    let projects;
    if (req.user.role === 'Customer') {
      projects = await Project.find({
        $or: [
          { customerId: req.userId },
          { customerName: req.user.name },
        ]
      }).sort({ createdAt: -1 });
    } else {
      projects = await Project.find().sort({ createdAt: -1 });
    }
    res.json(projects);
  } catch (err) {
    next(err);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const doc = await Project.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.key;

    const doc = await Project.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const getProjectStats = async (req, res, next) => {
  try {
    const completedCount = await Project.countDocuments({ status: 'Completed' });
    const pendingCount = await Project.countDocuments({ status: 'Pending' });
    const inProgressCount = await Project.countDocuments({ status: { $in: ['In Progress', 'Processing'] } });
    const totalCount = await Project.countDocuments();
    res.json({
      completedProjects: completedCount,
      pendingProjects: pendingCount,
      inProgressProjects: inProgressCount,
      totalProjects: totalCount,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const doc = await Project.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
