require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/jobModel');

const testFullFlow = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    // Replace with your email
    const YOUR_EMAIL = 'your-email@example.com'; // <-- CHANGE THIS
    
    // Create a real job
    console.log('📝 Creating email job...');
    const job = await Job.create({
      type: 'SendEmail',
      payload: {
        to: YOUR_EMAIL,
        subject: 'Full System Test',
        body: 'This email was created as a job, queued, scheduled, and executed by our full system! 🚀'
      },
      status: JobStatus.QUEUED
    });
    
    console.log(`✅ Job created: ${job._id}`);
    console.log(`\n📊 Job will be processed by scheduler and worker`);
    console.log(`Check your email in 1-2 minutes!`);
    console.log(`\nYou can check job status at: http://localhost:5000/api/jobs/${job._id}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

testFullFlow();