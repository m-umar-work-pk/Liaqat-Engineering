import Order from '../models/Order.js';

export const getOrders = async (req, res, next) => {
  try {
    let orders;
    if (req.user.role === 'Customer') {
      orders = await Order.find({
        $or: [
          { customerId: req.userId },
          { sender: req.userId },
          { customerEmail: req.user.email },
        ]
      }).sort({ createdAt: -1 });
    } else {
      orders = await Order.find().sort({ createdAt: -1 });
    }
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

export const getOrder = async (req, res, next) => {
  try {
    const doc = await Order.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const createOrder = async (req, res, next) => {
  try {
    const orderData = { ...req.body };
    if (!orderData.orderId) {
      orderData.orderId = `ORD-${Date.now()}`;
    }
    orderData.sender = req.userId;
    orderData.senderName = req.user.name;
    orderData.senderRole = req.user.role;

    const order = await Order.create(orderData);
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

export const updateOrder = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.key;

    const doc = await Order.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
};

export const deleteOrder = async (req, res, next) => {
  try {
    const doc = await Order.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};
