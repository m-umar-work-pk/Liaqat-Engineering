import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

await mongoose.connect(process.env.MONGODB_URI);

const NEW_PASS = 'Liaqat2026!';
const hash = await bcrypt.hash(NEW_PASS, 12);

const users = await mongoose.connection.db.collection('users').updateMany({}, {
  $set: { password: hash, plainPassword: NEW_PASS }
});
const customers = await mongoose.connection.db.collection('customers').updateMany({}, {
  $set: { password: hash, plainPassword: NEW_PASS }
});

console.log(`Users updated: ${users.modifiedCount}`);
console.log(`Customers updated: ${customers.modifiedCount}`);
console.log(`All passwords reset to: ${NEW_PASS}`);

await mongoose.disconnect();
