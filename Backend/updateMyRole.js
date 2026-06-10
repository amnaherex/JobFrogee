require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./db/UserModel');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const user = await User.findOne({ email: 'asrashahbaz361@gmail.com' });
  if (user) {
    console.log('Before:', user.email, '-', user.role);
    user.role = 'admin';
    await user.save();
    console.log('After:', user.email, '-', user.role);
    console.log('\n✅ SUCCESS! You are now ADMIN!');
    console.log('🔄 LOGOUT and LOGIN again in your app\n');
  } else {
    console.log('❌ User not found');
  }
  process.exit();
}).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
