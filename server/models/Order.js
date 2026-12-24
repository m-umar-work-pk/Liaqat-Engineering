import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String },
  clientName: { type: String },
  customerId: { type: String },
  customerEmail: { type: String },
  adminPrice: { type: Number, default: 0 },
  customerOffer: { type: Number, default: 0 },
  finalPrice: { type: Number, default: 0 },
  orderDate: { type: String },
  startDate: { type: String },
  deadline: { type: String },
  confirmDate: { type: String },
  cancelDate: { type: String },
  paidDate: { type: String },
  deliveredDate: { type: String },
  orderStatus: { type: String, default: 'Placed' },
  paymentStatus: { type: String, default: 'Unpaid' },
  notes: { type: String },
  chat: { type: [mongoose.Schema.Types.Mixed], default: [] },
  lastMessage: { type: String },
  lastMessageAt: { type: String },
  createdBy: { type: String },
  createdByUid: { type: String },
}, { timestamps: true });

orderSchema.index({ customerId: 1 }, { sparse: true });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ createdByUid: 1 }, { sparse: true });
orderSchema.index({ createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
