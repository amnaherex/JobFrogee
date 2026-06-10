/**
 * Fix Stuck Jobs - Reset jobs that are stuck in RUNNING
 * This happens when worker crashes or server restarts
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function fixStuckJobs() {
  try {
    console.log('\n🔧 Fixing Stuck Jobs\n' + '='.repeat(50) + '\n');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Define Job model inline
    const JobSchema = new mongoose.Schema({
      type: String,
      status: String,
      createdAt: Date,
      startedAt: Date,
      completedAt: Date,
      workerId: String,
      result: mongoose.Schema.Types.Mixed,
      retryCount: { type: Number, default: 0 }
    });
    
    const Job = mongoose.models.Job || mongoose.model('Job', JobSchema);

    // Find stuck RUNNING jobs (no completedAt, running >5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    
    const stuckJobs = await Job.find({ 
      status: 'RUNNING',
      completedAt: null,
      startedAt: { $lt: fiveMinutesAgo }
    });

    console.log(`📊 Found ${stuckJobs.length} stuck jobs\n`);

    if (stuckJobs.length === 0) {
      console.log('✅ No stuck jobs found! Everything looks good.\n');
      await mongoose.connection.close();
      return;
    }

    // Show stuck jobs
    stuckJobs.forEach((job, idx) => {
      const runningTime = Math.round((Date.now() - job.startedAt) / 1000);
      console.log(`${idx + 1}. ${job.type} (ID: ${job._id})`);
      console.log(`   Running for: ${runningTime} seconds`);
      console.log(`   Worker: ${job.workerId || 'NONE'}\n`);
    });

    // Ask for confirmation (auto-confirm in script)
    console.log('🔄 Resetting these jobs back to QUEUED...\n');

    // Reset jobs
    const result = await Job.updateMany(
      { 
        status: 'RUNNING',
        completedAt: null,
        startedAt: { $lt: fiveMinutesAgo }
      },
      { 
        $set: { 
          status: 'QUEUED',
          workerId: null,
          startedAt: null
        },
        $inc: { retryCount: 1 }
      }
    );

    console.log(`✅ Reset ${result.modifiedCount} jobs back to QUEUED\n`);
    console.log('These jobs will be picked up again by the worker.\n');
    
    // Show updated counts
    const counts = await Promise.all([
      Job.countDocuments({ status: 'QUEUED' }),
      Job.countDocuments({ status: 'RUNNING' }),
      Job.countDocuments({ status: 'COMPLETED' }),
      Job.countDocuments({ status: 'FAILED' })
    ]);

    console.log('📋 Updated Job Counts:');
    console.log(`   QUEUED:    ${counts[0]} jobs`);
    console.log(`   RUNNING:   ${counts[1]} jobs`);
    console.log(`   COMPLETED: ${counts[2]} jobs`);
    console.log(`   FAILED:    ${counts[3]} jobs\n`);

    await mongoose.connection.close();
    console.log('👋 Done! Restart your backend server now.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixStuckJobs();
