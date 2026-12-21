import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  customerId: { type: String },
  customerName: { type: String },
  title: { type: String, required: true },
  description: { type: String },
  status: { type: String, default: 'Pending' },
  priority: { type: String, default: 'Medium' },
  type: { type: String },
}, { timestamps: true });

const Task = mongoose.model('Task', taskSchema);
export default Task;
