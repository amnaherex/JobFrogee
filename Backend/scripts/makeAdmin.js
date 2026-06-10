const mongoose = require('mongoose');
const User = require('../db/UserModel');
require('dotenv').config();

async function makeAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Get email from command line argument or use default
    const email = process.argv[2] || 'asrashahbaz361@gmail.com';
    
    // Find and update user
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log(`❌ User not found: ${email}`);
      
      // Show all users
      const users = await User.find().select('email role');
      console.log('\nAvailable users:');
      users.forEach(u => console.log(`  - ${u.email} (role: ${u.role})`));
      
      process.exit(1);
    }
    
    const oldRole = user.role;
    user.role = 'admin';
    await user.save();
    
    console.log(`✅ SUCCESS!`);
    console.log(`   User: ${email}`);
    console.log(`   Old Role: ${oldRole}`);
    console.log(`   New Role: admin`);
    console.log(`\n👑 ${email} is now an ADMIN!`);
    console.log(`\n🔄 Now LOGOUT and LOGIN again in the app\n`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

makeAdmin();
