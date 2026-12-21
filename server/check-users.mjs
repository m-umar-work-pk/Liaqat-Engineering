import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
import 'dotenv/config';
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI);

const users = await mongoose.connection.db.collection('users').find({}).project({name:1,email:1,role:1,plainPassword:1}).toArray();
const customers = await mongoose.connection.db.collection('customers').find({}).project({name:1,email:1,role:1,plainPassword:1}).toArray();

console.log('=== USERS ===');
users.forEach(u => console.log(`${u.name} | ${u.email} | ${u.role} | plain: ${u.plainPassword}`));
console.log('=== CUSTOMERS ===');
customers.forEach(c => console.log(`${c.name} | ${c.email} | ${c.role} | plain: ${c.plainPassword}`));

await mongoose.disconnect();
