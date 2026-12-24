import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Location from '../models/Location.js';

const generateToken = (id, tokenVersion) => {
  return jwt.sign({ id, tokenVersion: tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

const fetchGeo = async (ip) => {
  try {
    const r = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp`);
    const d = await r.json();
    if (d.status === 'success') return d;
  } catch {
    // best-effort lookup; ignore network errors
  }
  return null;
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, type, cnic, phone, address, avatarUrl, salary, startDate, endDate, leaveStart, leaveEnd } = req.body;

    const isCustomer = role === 'Customer';
    const Model = isCustomer ? Customer : User;

    const existingUser = await User.findOne({ email });
    const existingCustomer = await Customer.findOne({ email });
    if (existingUser || existingCustomer) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    if (cnic) {
      const existingCnicUser = await User.findOne({ cnic });
      const existingCnicCustomer = await Customer.findOne({ cnic });
      if (existingCnicUser || existingCnicCustomer) {
        return res.status(400).json({ message: 'CNIC already registered' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const uid = `user_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    const createData = {
      uid, name, email, password: hashedPassword,
      role: role || 'Customer', cnic, phone, address,
      avatarUrl: avatarUrl || null, status: 'Active',
      salary: salary || 0, startDate: startDate || null,
      endDate: endDate || null, leaveStart: leaveStart || null,
      leaveEnd: leaveEnd || null,
    };

    if (isCustomer) {
      createData.plainPassword = password;
      createData.type = type || 'Regular';
    }

    const newUser = await Model.create(createData);
    const token = generateToken(newUser._id, 0);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: {
        _id: newUser._id, uid: newUser.uid, name: newUser.name,
        email: newUser.email, role: newUser.role,
        avatarUrl: newUser.avatarUrl, status: newUser.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    let user = await User.findOne({ email });
    if (!user) {
      user = await Customer.findOne({ email });
    }

    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = generateToken(user._id, user.tokenVersion || 0);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      token,
      user: {
        _id: user._id, uid: user.uid || user._id.toString(),
        name: user.name, email: user.email, role: user.role,
        avatarUrl: user.avatarUrl, status: user.status,
        phone: user.phone, cnic: user.cnic, address: user.address,
      },
    });

    try {
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '';
      const cleanIp = ip.replace('::ffff:', '').replace('::1', '');
      let geo = {};

      if (cleanIp && cleanIp !== '127.0.0.1' && cleanIp !== '::1' && !cleanIp.startsWith('192.168') && !cleanIp.startsWith('10.') && !cleanIp.startsWith('172.')) {
        geo = await fetchGeo(cleanIp) || {};
      }

      if (!geo.country) {
        geo = await fetchGeo('') || {};
      }

      await Location.findOneAndUpdate(
        { uid: user.uid || user._id.toString() },
        {
          uid: user.uid || user._id.toString(),
          name: user.name, email: user.email, role: user.role,
          ip: cleanIp, country: geo.country || 'Unknown',
          countryCode: geo.countryCode || 'UN',
          region: geo.regionName || 'Unknown',
          city: geo.city || 'Unknown',
          lat: geo.lat || 0, lon: geo.lon || 0,
          timezone: geo.timezone || 'Unknown',
          isp: geo.isp || 'Unknown',
          lastActive: new Date(), isActive: true,
        },
        { upsert: true }
      );
    } catch {
      // best-effort tracking; ignore failures
    }
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    const cookieToken = req.cookies?.token;
    const token = header?.startsWith('Bearer ') ? header.split(' ')[1] : cookieToken;

    if (!token) return res.status(401).json({ message: 'No token' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let user = await User.findById(decoded.id).select('-password');
    if (!user) user = await Customer.findById(decoded.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if ((user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
      return res.status(401).json({ message: 'Session invalidated' });
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  try {
    await Location.findOneAndUpdate(
      { uid: req.user.uid || req.user._id.toString() },
      { isActive: false }
    );
  } catch {
    // best-effort cleanup; ignore failures
  }

  res.json({ message: 'Logged out' });
};

export const forceLogout = async (req, res, next) => {
  try {
    const { uid } = req.params;
    let user = await User.findOne({ uid });
    let isCustomer = false;
    if (!user) {
      user = await Customer.findOne({ uid });
      isCustomer = true;
    }
    if (!user) return res.status(404).json({ message: 'User not found' });

    const Model = isCustomer ? Customer : User;
    await Model.findOneAndUpdate({ uid }, { $inc: { tokenVersion: 1 } });

    await Location.findOneAndUpdate({ uid }, { isActive: false });

    res.json({ message: 'User forced to logout' });
  } catch (err) {
    next(err);
  }
};
