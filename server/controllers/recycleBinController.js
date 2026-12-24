import RecycleBin from '../models/RecycleBin.js';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const deleteCloudinaryImage = async (avatarUrl) => {
  if (!avatarUrl) return;
  try {
    const parts = avatarUrl.split('/');
    const folderIndex = parts.findIndex(p => p === 'liaqat_engineering');
    if (folderIndex === -1) return;
    const publicId = parts.slice(folderIndex).join('/').replace(/\.[^.]+$/, '');
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary delete error:', err.message);
  }
};

export const getRecycleBin = async (req, res, next) => {
  try {
    const items = await RecycleBin.find().sort({ deletedAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
};

export const addToRecycleBin = async (req, res, next) => {
  try {
    const { data, ...rest } = req.body;
    const cleanData = { ...data };
    delete cleanData._id;
    delete cleanData.id;
    delete cleanData.__v;
    const item = await RecycleBin.create({ ...rest, data: cleanData });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
};

export const restoreFromRecycleBin = async (req, res, next) => {
  try {
    const item = await RecycleBin.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    let restoredConversations = 0;

    const cleanData = (data) => {
      const d = { ...data };
      delete d._id;
      delete d.id;
      delete d.__v;
      delete d.key;
      delete d.createdAt;
      delete d.updatedAt;
      return d;
    };

    if (item.type === 'user' || item.type === 'customer') {
      const User = (await import('../models/User.js')).default;
      const Customer = (await import('../models/Customer.js')).default;
      const Model = item.type === 'customer' ? Customer : User;

      const existing = await Model.findById(item.originalId);
      if (!existing) {
        await Model.create(cleanData(item.data));
      }

      const relatedConvs = await RecycleBin.find({ type: 'conversation' });
      for (const conv of relatedConvs) {
        const participants = conv.data?.participants || [];
        if (participants.includes(item.originalId) || participants.includes(item.data?.uid)) {
          const Conversation = (await import('../models/Conversation.js')).default;
          const convExists = await Conversation.findById(conv.originalId);
          if (!convExists) {
            await Conversation.create(cleanData(conv.data));
          }
          await RecycleBin.findByIdAndDelete(conv._id);
          restoredConversations++;
        }
      }
    }

    if (item.type === 'conversation') {
      const Conversation = (await import('../models/Conversation.js')).default;
      const existing = await Conversation.findById(item.originalId);
      if (!existing) {
        await Conversation.create(cleanData(item.data));
      }
    }

    if (item.type === 'order') {
      const Order = (await import('../models/Order.js')).default;
      const existing = await Order.findById(item.originalId);
      if (!existing) {
        await Order.create(cleanData(item.data));
      }
    }

    if (item.type === 'machine') {
      const Machine = (await import('../models/Machine.js')).default;
      const existing = await Machine.findById(item.originalId);
      if (!existing) {
        await Machine.create(cleanData(item.data));
      }
    }

    if (item.type === 'project') {
      const Project = (await import('../models/Project.js')).default;
      const existing = await Project.findById(item.originalId);
      if (!existing) {
        await Project.create(cleanData(item.data));
      }
    }

    await RecycleBin.findByIdAndDelete(req.params.id);

    const message = restoredConversations > 0
      ? `Restored with ${restoredConversations} conversation(s)`
      : 'Restored successfully';

    res.json({ message, restoredConversations });
  } catch (err) {
    console.error('Restore error:', err);
    next(err);
  }
};

export const permanentDelete = async (req, res, next) => {
  try {
    const item = await RecycleBin.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Not found' });

    if (item.data?.avatarUrl) {
      await deleteCloudinaryImage(item.data.avatarUrl);
    }

    if (item.type === 'customer') {
      const Customer = (await import('../models/Customer.js')).default;
      await Customer.findByIdAndDelete(item.originalId);
    }
    if (item.type === 'user') {
      const User = (await import('../models/User.js')).default;
      await User.findByIdAndDelete(item.originalId);
    }
    if (item.type === 'order') {
      const Order = (await import('../models/Order.js')).default;
      await Order.findByIdAndDelete(item.originalId);
    }
    if (item.type === 'machine') {
      const Machine = (await import('../models/Machine.js')).default;
      await Machine.findByIdAndDelete(item.originalId);
    }
    if (item.type === 'project') {
      const Project = (await import('../models/Project.js')).default;
      await Project.findByIdAndDelete(item.originalId);
    }
    if (item.type === 'conversation') {
      const Conversation = (await import('../models/Conversation.js')).default;
      await Conversation.findByIdAndDelete(item.originalId);
    }

    await RecycleBin.findByIdAndDelete(req.params.id);
    res.json({ message: 'Permanently deleted' });
  } catch (err) {
    next(err);
  }
};

export const clearRecycleBin = async (req, res, next) => {
  try {
    const items = await RecycleBin.find();
    for (const item of items) {
      if (item.data?.avatarUrl) await deleteCloudinaryImage(item.data.avatarUrl);

      if (item.type === 'customer') {
        const Customer = (await import('../models/Customer.js')).default;
        await Customer.findByIdAndDelete(item.originalId);
      }
      if (item.type === 'user') {
        const User = (await import('../models/User.js')).default;
        await User.findByIdAndDelete(item.originalId);
      }
      if (item.type === 'order') {
        const Order = (await import('../models/Order.js')).default;
        await Order.findByIdAndDelete(item.originalId);
      }
      if (item.type === 'machine') {
        const Machine = (await import('../models/Machine.js')).default;
        await Machine.findByIdAndDelete(item.originalId);
      }
      if (item.type === 'project') {
        const Project = (await import('../models/Project.js')).default;
        await Project.findByIdAndDelete(item.originalId);
      }
      if (item.type === 'conversation') {
        const Conversation = (await import('../models/Conversation.js')).default;
        await Conversation.findByIdAndDelete(item.originalId);
      }
    }
    await RecycleBin.deleteMany({});
    res.json({ message: 'Recycle bin cleared' });
  } catch (err) {
    next(err);
  }
};
