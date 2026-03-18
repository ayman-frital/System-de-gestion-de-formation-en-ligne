require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const connectDB = require('../config/database');
const User = require('../models/User');

const DEMO_USERS = [
  { name: 'Demo Student', email: 'student@demo.com', password: '123456', role: 'student' },
  { name: 'Demo Instructor', email: 'instructor@demo.com', password: '123456', role: 'instructor' },
  { name: 'Demo Admin', email: 'admin@demo.com', password: '123456', role: 'admin' },
];

async function seedUsers() {
  try {
    await connectDB();

    for (const data of DEMO_USERS) {
      const existing = await User.findOne({ email: data.email });
      if (existing) {
        console.log(`User already exists: ${data.email} (${data.role})`);
        continue;
      }
      const user = new User(data);
      await user.save();
      console.log(`Created: ${data.email} (${data.role})`);
    }

    console.log('Seed completed.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    await require('mongoose').connection.close();
    process.exit(0);
  }
}

seedUsers();
