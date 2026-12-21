import Conversation from '../models/Conversation.js';

export const getConversations = async (req, res, next) => {
  try {
    const adminRoles = ['Admin', 'Super Admin', 'Manager'];
    let conversations;

    if (adminRoles.includes(req.user.role)) {
      conversations = await Conversation.find().sort({ lastMessageAt: -1, createdAt: -1 });
    } else {
      conversations = await Conversation.find({
        participants: req.userUid,
      }).sort({ lastMessageAt: -1, createdAt: -1 });
    }

    res.json(conversations);
  } catch (err) {
    next(err);
  }
};

export const getConversation = async (req, res, next) => {
  try {
    const doc = await Conversation.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const createConversation = async (req, res, next) => {
  try {
    const conv = await Conversation.create(req.body);
    res.status(201).json(conv);
  } catch (err) {
    next(err);
  }
};

export const updateConversation = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData._id;

    if (updateData.messages && Array.isArray(updateData.messages)) {
      const doc = await Conversation.findById(req.params.id);
      if (!doc) return res.status(404).json({ message: 'Not found' });
      doc.messages = updateData.messages;
      if (updateData.lastMessage !== undefined) doc.lastMessage = updateData.lastMessage;
      if (updateData.lastMessageAt !== undefined) doc.lastMessageAt = updateData.lastMessageAt;
      if (updateData.lastMessageSender !== undefined) doc.lastMessageSender = updateData.lastMessageSender;
      if (updateData.blocked !== undefined) doc.blocked = updateData.blocked;
      if (updateData.blockedAt !== undefined) doc.blockedAt = updateData.blockedAt;
      if (updateData.blockedMembers !== undefined) doc.blockedMembers = updateData.blockedMembers;
      if (updateData.participants !== undefined) doc.participants = updateData.participants;
      if (updateData.participantData !== undefined) doc.participantData = updateData.participantData;
      await doc.save();
      return res.json(doc);
    }

    const doc = await Conversation.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { message: msgObj, lastMessage, lastMessageAt, lastMessageSender } = req.body;
    const doc = await Conversation.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Conversation not found' });

    doc.messages.push(msgObj);
    if (lastMessage !== undefined) doc.lastMessage = lastMessage;
    if (lastMessageAt !== undefined) doc.lastMessageAt = lastMessageAt;
    if (lastMessageSender !== undefined) doc.lastMessageSender = lastMessageSender;

    await doc.save();
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const deleteConversation = async (req, res, next) => {
  try {
    const doc = await Conversation.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
