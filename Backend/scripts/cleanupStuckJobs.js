/**
 * Cleanup Script - Reset Stuck RUNNING Jobs
 * 
 * This script resets all jobs stuck in RUNNING status back to QUEUED
 * so they can be picked up again by workers.
 * 
 * Usage: node scripts/cleanupStuckJobs.js
 */

const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/JobModel');
require('dotenv').config();

const cleanupStuckJobs = async () => {
  try {
    // Connect to database
    const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/jobscheduler';
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to database\n');

    // Find all stuck RUNNING jobs
    const stuckJobs = await Job.find({ status: JobStatus.RUNNING });
    
    console.log(`Found ${stuckJobs.length} jobs stuck in RUNNING status\n`);

    if (stuckJobs.length === 0) {
      console.log('✅ No stuck jobs found!');
      process.exit(0);
    }

    // Reset each job back to QUEUED
    for (const job of stuckJobs) {
      console.log(`🔄 Resetting job ${job._id}...`);
      
      job.status = JobStatus.QUEUED;
      job.workerId = null;
      job.startedAt = null;
      job.error = 'Job was stuck in RUNNING status - reset by cleanup script';
      
      await job.save();
      
      console.log(`   ✅ Job ${job._id} reset to QUEUED`);
    }

    console.log(`\n🎉 Successfully reset ${stuckJobs.length} stuck jobs!`);
    console.log('💡 You can now restart your server.\n');
    
    process.exit(0);

  } catch (error) {
    console.error('❌ Error cleaning up stuck jobs:', error);
    process.exit(1);
  }
};

cleanupStuckJobs();
