/**
 * Job Status Check Script
 * 
 * This script shows a summary of all jobs in the database.
 * 
 * Usage: node scripts/checkJobStatus.js
 */

const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');
require('dotenv').config();

const checkJobStatus = async () => {
  try {
    // Connect to database
    const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/jobscheduler';
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to database\n');

    // Get total count
    const total = await Job.countDocuments({});
    console.log(`📊 Total Jobs: ${total}\n`);

    if (total === 0) {
      console.log('✅ No jobs in database!');
      process.exit(0);
    }

    // Get counts by status
    const queued = await Job.countDocuments({ status: 'QUEUED' });
    const running = await Job.countDocuments({ status: 'RUNNING' });
    const completed = await Job.countDocuments({ status: 'COMPLETED' });
    const failed = await Job.countDocuments({ status: 'FAILED' });

    console.log('📈 Jobs by Status:');
    console.log(`   🟡 QUEUED:    ${queued}`);
    console.log(`   🔵 RUNNING:   ${running} ${running > 0 ? '⚠️ (may be stuck!)' : ''}`);
    console.log(`   🟢 COMPLETED: ${completed}`);
    console.log(`   🔴 FAILED:    ${failed}\n`);

    // Show recent jobs
    console.log('📋 Recent Jobs (last 5):');
    const recentJobs = await Job.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select('_id type status payload.to createdAt retryCount error');

    recentJobs.forEach((job, index) => {
      const time = new Date(job.createdAt).toLocaleTimeString();
      const recipient = job.payload?.to || 'N/A';
      console.log(`\n   ${index + 1}. Job ${job._id.toString().substring(0, 8)}...`);
      console.log(`      Status: ${job.status}`);
      console.log(`      Type: ${job.type}`);
      console.log(`      To: ${recipient}`);
      console.log(`      Created: ${time}`);
      console.log(`      Retries: ${job.retryCount}`);
      if (job.error) {
        console.log(`      Error: ${job.error.substring(0, 50)}...`);
      }
    });

    console.log('\n');

    // Warnings
    if (running > 0) {
      console.log('⚠️  WARNING: Jobs stuck in RUNNING status!');
      console.log('   Run: node scripts/cleanupStuckJobs.js\n');
    }

    if (failed > 10) {
      console.log('⚠️  WARNING: Many failed jobs!');
      console.log('   Check error messages above.\n');
    }

    process.exit(0);

  } catch (error) {
    console.error('❌ Error checking job status:', error);
    process.exit(1);
  }
};

checkJobStatus();
