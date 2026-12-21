import Inquiry from '../models/Inquiry.js';
import Customer from '../models/Customer.js';
import User from '../models/User.js';
import { sendAdminInquiryEmail, sendCustomerWelcomeEmail } from '../utils/email.js';

export const getInquiries = async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find().sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (err) {
    next(err);
  }
};

export const getInquiry = async (req, res, next) => {
  try {
    const doc = await Inquiry.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const createInquiry = async (req, res, next) => {
  try {
    const { name, company, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'Name, email, subject, message are required' });
    }
    const inquiry = await Inquiry.create({ name, company, email, subject, message });

    let customerEmail = email;
    let customerName = name;

    if (req.user?.uid) {
      const customer = await Customer.findOne({ uid: req.user.uid });
      if (customer) {
        customerEmail = customer.email || email;
        customerName = customer.name || name;
      }
    } else {
      const customer = await Customer.findOne({ email });
      if (customer) {
        customerEmail = customer.email;
        customerName = customer.name || name;
      }
    }

    const admins = await User.find({ role: { $in: ['Admin', 'Super Admin', 'Manager'] } }).select('email name');
    const adminEmails = admins.map(a => a.email).filter(Boolean);

    if (adminEmails.length > 0) {
      sendAdminInquiryEmail({ name: customerName, company, email: customerEmail, subject, message, adminEmails })
        .then(() => console.log(`Admin inquiry email sent to ${adminEmails.length} admin(s)`))
        .catch(err => console.error('Failed to send admin email:', err.message));
    }

    sendCustomerWelcomeEmail({ name: customerName, email: customerEmail })
      .then(() => console.log('Customer welcome email sent'))
      .catch(err => console.error('Failed to send customer email:', err.message));

    res.status(201).json(inquiry);
  } catch (err) {
    next(err);
  }
};

export const updateInquiry = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.key;
    const doc = await Inquiry.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const deleteInquiry = async (req, res, next) => {
  try {
    const doc = await Inquiry.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
