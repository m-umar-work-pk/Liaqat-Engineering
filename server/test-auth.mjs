import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

await mongoose.connect(process.env.MONGODB_URI);

const user = await mongoose.connection.db.collection('users').findOne({ email: 'm.umar.work.pk@gmail.com' });
console.log('User found:', !!user);
console.log('Hash:', user?.password?.substring(0, 20) + '...');
const match = await bcrypt.compare('Liaqat2026!', user.password);
console.log('Match Liaqat2026!:', match);

const match2 = await bcrypt.compare('M.Umar-/@2006', user.password);
console.log('Match M.Umar-/@2006:', match2);

await mongoose.disconnect();
