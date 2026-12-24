import mongoose from 'mongoose';

const machineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String },
  status: { type: String, default: 'Operational' },
  brand: { type: String },
  model: { type: String },
  power: { type: String },
  speed: { type: String },
  weight: { type: String },
  year: { type: String },
  description: { type: String },
  imageUrls: { type: [String], default: [] },
  createdAt: { type: String },
}, { timestamps: true });

const Machine = mongoose.model('Machine', machineSchema);
export default Machine;
