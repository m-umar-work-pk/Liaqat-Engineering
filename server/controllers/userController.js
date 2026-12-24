import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Customer from '../models/Customer.js';

export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ role: { $ne: 'Customer' } }).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const { collection, id } = req.params;
    const Model = collection === 'customers' ? Customer : User;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const doc = await Model.findOne({ uid: id }).select('-password')
      || (isObjectId ? await Model.findById(id).select('-password') : null);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { collection, id } = req.params;
    const Model = collection === 'customers' ? Customer : User;

    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.key;
    delete updateData._col;

    if (updateData.password && collection === 'customers') {
      updateData.password = await bcrypt.hash(updateData.password, 12);
      updateData.plainPassword = req.body.password;
    } else if (updateData.password && collection === 'users') {
      updateData.password = await bcrypt.hash(updateData.password, 12);
      updateData.plainPassword = req.body.password;
    } else {
      delete updateData.password;
    }

    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const doc = await Model.findOneAndUpdate({ uid: id }, updateData, { new: true }).select('-password')
      || (isObjectId ? await Model.findByIdAndUpdate(id, updateData, { new: true }).select('-password') : null);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { collection, id } = req.params;
    const Model = collection === 'customers' ? Customer : User;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const doc = await Model.findOneAndDelete({ uid: id })
      || (isObjectId ? await Model.findByIdAndDelete(id) : null);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
