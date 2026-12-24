import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: { type: String },
  senderName: { type: String },
  senderRole: { type: String },
  senderAvatar: { type: String },
  type: { type: String, default: 'text' },
  message: { type: String },
  url: { type: String },
  audioDuration: { type: String },
  readBy: { type: [String], default: [] },
  timestamp: { type: String },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  participants: { type: [String], default: [] },
  participantData: { type: mongoose.Schema.Types.Mixed, default: {} },
  messages: { type: [messageSchema], default: [] },
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: String },
  lastMessageSender: { type: String },
  isGroup: { type: Boolean, default: false },
  groupName: { type: String },
  groupAdmin: { type: String },
  blocked: { type: String, default: null },
  blockedAt: { type: String },
  blockedMembers: { type: [String], default: [] },
}, { timestamps: true });

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ isGroup: 1 });

const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
