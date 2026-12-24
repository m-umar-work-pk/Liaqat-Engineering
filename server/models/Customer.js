import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  uid: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String },
  password: { type: String, required: true },
  plainPassword: { type: String, default: '' },
  role: { type: String, default: 'Customer' },
  cnic: { type: String },
  phone: { type: String },
  address: { type: String },
  type: { type: String, enum: ['Regular', 'Local', 'Official'], default: 'Regular' },
  avatarUrl: { type: String, default: null },
  status: { type: String, default: 'Active' },
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

customerSchema.index({ email: 1 }, { sparse: true });
customerSchema.index({ cnic: 1 }, { sparse: true });
customerSchema.index({ type: 1 });
customerSchema.index({ status: 1 });

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
