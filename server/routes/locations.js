import { Router } from 'express';
import Location from '../models/Location.js';
import User from '../models/User.js';
import Customer from '../models/Customer.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

const GEO_SERVICES = [
  { url: 'https://ipapi.co/json/', parse: (d) => ({ ip: d.ip, country: d.country_name, countryCode: d.country_code, region: d.region, city: d.city, lat: d.latitude, lon: d.longitude, timezone: d.timezone, isp: d.org }) },
  { url: 'https://ipwho.is/', parse: (d) => ({ ip: d.ip, country: d.country, countryCode: d.country_code, region: d.region, city: d.city, lat: d.latitude, lon: d.longitude, timezone: d.timezone?.id || '', isp: d.connection?.isp || '' }) },
];

router.get('/geo', auth, async (req, res) => {
  try {
    for (const svc of GEO_SERVICES) {
      try {
        const r = await fetch(svc.url, { signal: AbortSignal.timeout(5000) });
        if (!r.ok) continue;
        const data = await r.json();
        const parsed = svc.parse(data);
        if (parsed.lat && parsed.lon) return res.json(parsed);
      } catch {}
    }
    res.json(null);
  } catch {
    res.json(null);
  }
});

const fetchGeo = async (ip) => {
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp`);
    const data = await res.json();
    if (data.status === 'success') return data;
  } catch {}
  return null;
};

router.post('/track', auth, async (req, res) => {
  try {
    const { ip, country, countryCode, region, city, district, street, houseNumber, postcode, displayName, lat, lon, accuracy, altitude, heading, speed, timezone, isp } = req.body;

    if (country && lat && lon) {
      const location = await Location.findOneAndUpdate(
        { uid: req.user.uid || req.user._id.toString() },
        {
          uid: req.user.uid || req.user._id.toString(),
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          ip: ip || '',
          country: country || 'Unknown',
          countryCode: countryCode || 'UN',
          region: region || 'Unknown',
          city: city || 'Unknown',
          district: district || '',
          street: street || '',
          houseNumber: houseNumber || '',
          postcode: postcode || '',
          displayName: displayName || '',
          lat: lat || 0,
          lon: lon || 0,
          accuracy: accuracy || 0,
          altitude: altitude || 0,
          heading: heading || 0,
          speed: speed || 0,
          timezone: timezone || 'Unknown',
          isp: isp || 'Unknown',
          lastActive: new Date(),
          isActive: true,
        },
        { upsert: true, new: true }
      );
      return res.json(location);
    }

    const userIp = ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    const cleanIp = userIp.replace('::ffff:', '').replace('::1', '');

    let geo = null;
    if (cleanIp && !cleanIp.startsWith('192.168') && !cleanIp.startsWith('10.') && !cleanIp.startsWith('172.')) {
      try {
        const r = await fetch(`http://ip-api.com/json/${cleanIp}?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp`);
        geo = await r.json();
      } catch {}
    }

    if (!geo || geo.status !== 'success') {
      try {
        const r = await fetch('http://ip-api.com/json/?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp');
        geo = await r.json();
      } catch {}
    }

    const location = await Location.findOneAndUpdate(
      { uid: req.user.uid || req.user._id.toString() },
      {
        uid: req.user.uid || req.user._id.toString(),
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        ip: cleanIp,
        country: geo?.country || 'Unknown',
        countryCode: geo?.countryCode || 'UN',
        region: geo?.regionName || 'Unknown',
        city: geo?.city || 'Unknown',
        district: '',
        street: '',
        houseNumber: '',
        postcode: '',
        displayName: '',
        lat: geo?.lat || 0,
        lon: geo?.lon || 0,
        accuracy: 0,
        altitude: 0,
        heading: 0,
        speed: 0,
        timezone: geo?.timezone || 'Unknown',
        isp: geo?.isp || 'Unknown',
        lastActive: new Date(),
        isActive: true,
      },
      { upsert: true, new: true }
    );

    res.json(location);
  } catch (err) {
    res.status(500).json({ message: 'Failed to track location' });
  }
});

router.get('/active', auth, async (req, res) => {
  try {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const { roles } = req.query;
    const query = { lastActive: { $gte: fiveMinAgo } };
    if (roles) {
      query.role = { $in: roles.split(',') };
    }
    const locations = await Location.find(query).sort({ lastActive: -1 });
    res.json(locations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch active users' });
  }
});

router.get('/all', auth, adminOnly, async (req, res) => {
  try {
    const locations = await Location.find({}).sort({ lastActive: -1 });
    res.json(locations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch locations' });
  }
});

router.get('/all-users', auth, async (req, res) => {
  try {
    const { roles } = req.query;
    const roleList = roles ? roles.split(',') : ['Admin', 'Worker', 'Customer'];

    const users = await User.find({ role: { $in: roleList } }).select('-password').lean();
    const customers = roleList.includes('Customer')
      ? await Customer.find().select('-password').lean()
      : [];

    const allPeople = [
      ...users.map(u => ({ uid: u.uid || u._id.toString(), name: u.name, email: u.email, role: u.role, avatarUrl: u.avatarUrl })),
      ...customers.map(c => ({ uid: c.uid || c._id.toString(), name: c.name, email: c.email, role: c.role || 'Customer', avatarUrl: c.avatarUrl })),
    ];

    const locations = await Location.find({ role: { $in: roleList } }).lean();
    const locMap = {};
    locations.forEach(l => { locMap[l.uid] = l; });

    const result = allPeople.map(p => {
      const loc = locMap[p.uid];
      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
      const isOnline = loc && loc.isActive && loc.lastActive && new Date(loc.lastActive) >= fiveMinAgo;
      return {
        uid: p.uid,
        name: p.name,
        email: p.email,
        role: p.role,
        avatarUrl: p.avatarUrl,
        ip: loc?.ip || '',
        country: loc?.country || '',
        countryCode: loc?.countryCode || '',
        region: loc?.region || '',
        city: loc?.city || '',
        district: loc?.district || '',
        street: loc?.street || '',
        houseNumber: loc?.houseNumber || '',
        postcode: loc?.postcode || '',
        displayName: loc?.displayName || '',
        lat: loc?.lat || 0,
        lon: loc?.lon || 0,
        accuracy: loc?.accuracy || 0,
        altitude: loc?.altitude || 0,
        heading: loc?.heading || 0,
        speed: loc?.speed || 0,
        timezone: loc?.timezone || '',
        isp: loc?.isp || '',
        lastActive: loc?.lastActive || null,
        isActive: isOnline,
        hasLocation: !!loc,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch users with locations' });
  }
});

router.post('/heartbeat', auth, async (req, res) => {
  try {
    await Location.findOneAndUpdate(
      { uid: req.user.uid || req.user._id.toString() },
      { lastActive: new Date(), isActive: true },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Heartbeat failed' });
  }
});

router.post('/deactivate', auth, async (req, res) => {
  try {
    await Location.findOneAndUpdate(
      { uid: req.user.uid || req.user._id.toString() },
      { isActive: false }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: 'Deactivate failed' });
  }
});

router.delete('/:uid', auth, adminOnly, async (req, res) => {
  try {
    await Location.findOneAndDelete({ uid: req.params.uid });
    res.json({ message: 'Location deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed' });
  }
});

router.get('/analytics', auth, adminOnly, async (req, res) => {
  try {
    const totalLocations = await Location.countDocuments();
    const activeNow = await Location.countDocuments({ isActive: true, lastActive: { $gte: new Date(Date.now() - 5 * 60 * 1000) } });
    const byCountry = await Location.aggregate([
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
    const byRole = await Location.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);
    const recentLogins = await Location.find().sort({ lastActive: -1 }).limit(20);

    res.json({ totalLocations, activeNow, byCountry, byRole, recentLogins });
  } catch (err) {
    res.status(500).json({ message: 'Analytics failed' });
  }
});

export default router;
