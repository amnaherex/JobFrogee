/**
 * Quick Status Check - Shows current job states
 * Run this to quickly see what's happening with your jobs
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function quickCheck() {
  try {
    console.log('\n🔍 Quick Job Status Check\n' + '='.repeat(50) + '\n');

    // Connect to MongoDB using .env file
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      console.error('❌ MONGODB_URI not found in .env file');
      process.exit(1);
    }
    
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB\n');

    // Define Job model inline
    const JobSchema = new mongoose.Schema({
      type: String,
      status: String,
      createdAt: Date,
      startedAt: Date,
      completedAt: Date,
      workerId: String,
      result: mongoose.Schema.Types.Mixed
    });
    
    const Job = mongoose.models.Job || mongoose.model('Job', JobSchema);

    // Check RUNNING jobs
    const runningJobs = await Job.find({ status: 'RUNNING' })
      .sort({ updatedAt: -1 })
      .limit(10);

    console.log(`📊 RUNNING Jobs: ${runningJobs.length}\n`);
    
    if (runningJobs.length > 0) {
      runningJobs.forEach((job, idx) => {
        const now = new Date();
        const runningTime = job.startedAt ? Math.round((now - job.startedAt) / 1000) : 0;
        const hasCompletedAt = job.completedAt ? '✅ YES' : '❌ NO';
        const hasResult = job.result ? '✅ YES' : '❌ NO';
        
        console.log(`${idx + 1}. ${job.type}`);
        console.log(`   ID: ${job._id}`);
        console.log(`   Worker: ${job.workerId || 'NOT ASSIGNED'}`);
        console.log(`   Running for: ${runningTime} seconds`);
        console.log(`   Has completedAt: ${hasCompletedAt}`);
        console.log(`   Has result: ${hasResult}`);
        console.log('');
      });

      // Check for suspicious pattern
      const hasCompletedButStuck = runningJobs.filter(j => j.completedAt !== null && j.completedAt !== undefined);
      if (hasCompletedButStuck.length > 0) {
        console.log('⚠️ WARNING: Found jobs with completedAt but still RUNNING!');
        console.log('   This means the handler finished but status update failed.\n');
      }
    }

    // Check recent COMPLETED jobs
    const completedJobs = await Job.find({ status: 'COMPLETED' })
      .sort({ completedAt: -1 })
      .limit(5);

    console.log(`✅ Recent COMPLETED Jobs: ${completedJobs.length}\n`);
    completedJobs.forEach((job, idx) => {
      const execTime = job.completedAt && job.startedAt 
        ? Math.round((job.completedAt - job.startedAt) / 1000)
        : 0;
      console.log(`${idx + 1}. ${job.type} - Executed in ${execTime}s`);
    });

    // Check recent FAILED jobs
    const failedJobs = await Job.find({ status: 'FAILED' })
      .sort({ updatedAt: -1 })
      .limit(3);

    if (failedJobs.length > 0) {
      console.log(`\n❌ Recent FAILED Jobs: ${failedJobs.length}\n`);
      failedJobs.forEach((job, idx) => {
        console.log(`${idx + 1}. ${job.type}`);
        console.log(`   Error: ${job.error || 'No error message'}\n`);
      });
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📋 SUMMARY\n');
    
    const allCounts = await Promise.all([
      Job.countDocuments({ status: 'QUEUED' }),
      Job.countDocuments({ status: 'RUNNING' }),
      Job.countDocuments({ status: 'COMPLETED' }),
      Job.countDocuments({ status: 'FAILED' })
    ]);

    console.log(`   QUEUED:    ${allCounts[0]} jobs`);
    console.log(`   RUNNING:   ${allCounts[1]} jobs`);
    console.log(`   COMPLETED: ${allCounts[2]} jobs`);
    console.log(`   FAILED:    ${allCounts[3]} jobs`);
    console.log('');

    await mongoose.connection.close();
    console.log('👋 Done!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

quickCheck();
