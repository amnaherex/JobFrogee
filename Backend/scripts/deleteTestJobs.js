/**
 * Delete all test jobs (jobs with @example.com emails)
 * This removes jobs created by test scripts
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const deleteTestJobs = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/jobscheduler');
    console.log('✅ Connected to MongoDB');

    // Find all jobs with @example.com emails
    const testJobs = await Job.find({
      'payload.to': { $regex: '@example\\.com$', $options: 'i' }
    });

    console.log(`\n📊 Found ${testJobs.length} test jobs with @example.com emails\n`);

    if (testJobs.length === 0) {
      console.log('✅ No test jobs to delete');
      process.exit(0);
    }

    // Show sample of what will be deleted
    console.log('Sample jobs to be deleted:');
    testJobs.slice(0, 5).forEach(job => {
      console.log(`  - ${job._id} | ${job.type} | to: ${job.payload.to} | status: ${job.status}`);
    });
    
    if (testJobs.length > 5) {
      console.log(`  ... and ${testJobs.length - 5} more`);
    }

    console.log('\n⚠️  WARNING: This will permanently delete all test jobs!');
    console.log('⏳ Deletion will proceed in 3 seconds... Press Ctrl+C to cancel\n');

    // Wait 3 seconds before deletion
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Delete all test jobs
    const result = await Job.deleteMany({
      'payload.to': { $regex: '@example\\.com$', $options: 'i' }
    });

    console.log(`✅ Successfully deleted ${result.deletedCount} test jobs`);

    // Show remaining job count
    const remainingCount = await Job.countDocuments();
    console.log(`\n📊 Remaining jobs in database: ${remainingCount}`);

    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

deleteTestJobs();
