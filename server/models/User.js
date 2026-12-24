import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  uid: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'Super Admin', 'Manager', 'Worker', 'Customer'], default: 'Customer' },
  cnic: { type: String },
  phone: { type: String },
  address: { type: String },
  avatarUrl: { type: String, default: null },
  status: { type: String, default: 'Active' },
  salary: { type: Number, default: 0 },
  specialization: { type: String },
  startDate: { type: String },
  endDate: { type: String },
  leaveStart: { type: String },
  leaveEnd: { type: String },
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.index({ role: 1 });
userSchema.index({ cnic: 1 }, { sparse: true });
userSchema.index({ status: 1 });

const User = mongoose.model('User', userSchema);
export default User;
