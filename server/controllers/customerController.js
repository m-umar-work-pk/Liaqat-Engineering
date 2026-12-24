import bcrypt from 'bcrypt';
import Customer from '../models/Customer.js';

export const getCustomers = async (req, res, next) => {
  try {
    const isAdmin = req.user?.role === 'Admin';
    const customers = await Customer.find().select(isAdmin ? '-__v' : '-password -plainPassword -__v').sort({ createdAt: -1 });
    res.json(customers);
  } catch (err) {
    next(err);
  }
};

export const getCustomer = async (req, res, next) => {
  try {
    const doc = await Customer.findById(req.params.id).select('-password');
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const createCustomer = async (req, res, next) => {
  try {
    const { name, email, phone, cnic, address, type, password, avatarUrl } = req.body;

    if (cnic) {
      const existing = await Customer.findOne({ cnic });
      if (existing) return res.status(400).json({ message: 'CNIC already exists' });
    }

    const uid = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const hashedPassword = password ? await bcrypt.hash(password, 12) : await bcrypt.hash('default123', 12);

    const customer = await Customer.create({
      uid, name, email, password: hashedPassword,
      plainPassword: password || 'default123',
      phone, cnic, address, type: type || 'Regular',
      avatarUrl: avatarUrl || null, role: 'Customer', status: 'Active',
    });

    res.status(201).json({ _id: customer._id, uid: customer.uid, name: customer.name, avatarUrl: customer.avatarUrl });
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const doc = await Customer.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });

    const { password, ...rest } = req.body;
    // Exclude immutable/derived fields so they are never copied onto the document.
    delete rest._id;
    delete rest.key;
    delete rest.confirmPassword;
    Object.assign(doc, rest);

    if (password) {
      doc.password = await bcrypt.hash(password, 12);
      doc.plainPassword = password;
    }

    await doc.save();
    const result = doc.toObject();
    delete result.password;
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    const doc = await Customer.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
