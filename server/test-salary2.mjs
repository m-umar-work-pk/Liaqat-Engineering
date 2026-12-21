import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
import 'dotenv/config';
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI);
const user = await mongoose.connection.db.collection('users').findOne({ email: 'salary-test-1784126530419@gmail.com' });
console.log('salary:', user?.salary);
console.log('startDate:', user?.startDate);
console.log('All fields:', JSON.stringify(user, null, 2));
await mongoose.disconnect();
