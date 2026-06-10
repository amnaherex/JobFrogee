/**
 * Reset Stuck Jobs Script
 * Resets jobs that are stuck in RUNNING status back to QUEUED
 */

const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/JobModel');
require('dotenv').config();

async function resetStuckJobs() {
  try {
    console.log('🔍 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected!\n');

    // Find jobs stuck in RUNNING for more than 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    
    const stuckJobs = await Job.find({
      status: JobStatus.RUNNING,
      updatedAt: { $lt: fiveMinutesAgo }
    });

    console.log(`📋 Found ${stuckJobs.length} stuck jobs\n`);

    if (stuckJobs.length === 0) {
      console.log('✅ No stuck jobs to reset!');
      return;
    }

    // Show what will be reset
    console.log('Jobs to be reset:');
    stuckJobs.forEach((job, index) => {
      const stuckFor = Math.floor((Date.now() - new Date(job.updatedAt).getTime()) / 60000);
      console.log(`${index + 1}. ${job.type} (${job._id}) - stuck for ${stuckFor} minutes`);
    });

    // Ask for confirmation (in production, you might want a command-line arg)
    console.log('\n🔄 Resetting jobs to QUEUED status...');
    
    const result = await Job.updateMany(
      {
        status: JobStatus.RUNNING,
        updatedAt: { $lt: fiveMinutesAgo }
      },
      {
        $set: {
          status: JobStatus.QUEUED,
          workerId: null,
          startedAt: null
        },
        $inc: { retryCount: 1 }
      }
    );

    console.log(`✅ Reset ${result.modifiedCount} jobs back to QUEUED`);
    console.log('   They will be picked up by the worker again\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit();
  }
}

// Run the reset
resetStuckJobs();
