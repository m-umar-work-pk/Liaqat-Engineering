import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  projectName: { type: String, required: true },
  clientName: { type: String },
  customerName: { type: String },
  customerId: { type: String },
  cost: { type: Number, default: 0 },
  expense: { type: Number, default: 0 },
  profit: { type: Number, default: 0 },
  days: { type: Number, default: 0 },
  status: { type: String, default: 'Pending' },
  description: { type: String },
  workers: { type: [{ id: String, name: String }], default: [] },
  deadline: { type: String },
  startDate: { type: String },
  endDate: { type: String },
}, { timestamps: true });

const Project = mongoose.model('Project', projectSchema);
export default Project;
