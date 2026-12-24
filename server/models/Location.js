import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  name: { type: String },
  email: { type: String },
  role: { type: String },
  ip: { type: String },
  country: { type: String },
  countryCode: { type: String },
  region: { type: String },
  city: { type: String },
  district: { type: String },
  street: { type: String },
  houseNumber: { type: String },
  postcode: { type: String },
  displayName: { type: String },
  lat: { type: Number },
  lon: { type: Number },
  accuracy: { type: Number },
  altitude: { type: Number },
  heading: { type: Number },
  speed: { type: Number },
  timezone: { type: String },
  isp: { type: String },
  lastActive: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

locationSchema.index({ uid: 1 });
locationSchema.index({ isActive: 1 });
locationSchema.index({ role: 1 });
locationSchema.index({ lastActive: -1 });
locationSchema.index({ country: 1 }, { sparse: true });

const Location = mongoose.model('Location', locationSchema);
export default Location;
