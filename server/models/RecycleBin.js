import mongoose from 'mongoose';

const recycleBinSchema = new mongoose.Schema({
  originalCollection: { type: String, required: true },
  originalId: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  type: { type: String, required: true },
  deletedByName: { type: String, default: 'system' },
  deletedByEmail: { type: String, default: '' },
  deletedAt: { type: String },
}, { timestamps: true });

const RecycleBin = mongoose.model('RecycleBin', recycleBinSchema);
export default RecycleBin;
