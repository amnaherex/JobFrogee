/**
 * Diagnostic Script - Check Job Status Issues
 * Run this to debug why jobs stay in RUNNING status
 */

const mongoose = require('mongoose');
const { Job, JobStatus } = require('./db/JobModel');
require('dotenv').config();

async function diagnoseJobs() {
  try {
    console.log('🔍 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected!\n');

    // 1. Check for stuck RUNNING jobs
    console.log('📋 Checking for stuck RUNNING jobs...');
    const runningJobs = await Job.find({ status: JobStatus.RUNNING });
    console.log(`Found ${runningJobs.length} RUNNING jobs:\n`);
    
    runningJobs.forEach((job, index) => {
      const runningFor = Date.now() - new Date(job.updatedAt).getTime();
      const minutes = Math.floor(runningFor / 60000);
      
      console.log(`${index + 1}. Job ID: ${job._id}`);
      console.log(`   Type: ${job.type}`);
      console.log(`   Priority: ${job.priority}`);
      console.log(`   Worker ID: ${job.workerId || 'NOT ASSIGNED'}`);
      console.log(`   Created: ${job.createdAt}`);
      console.log(`   Updated: ${job.updatedAt}`);
      console.log(`   Started: ${job.startedAt || 'N/A'}`);
      console.log(`   Completed: ${job.completedAt || 'N/A'}`);
      console.log(`   Running for: ${minutes} minutes`);
      console.log(`   Error: ${job.error || 'none'}`);
      console.log('');
    });

    // 2. Check recent completed jobs
    console.log('\n✅ Recent COMPLETED jobs:');
    const completedJobs = await Job.find({ status: JobStatus.COMPLETED })
      .sort({ completedAt: -1 })
      .limit(5);
    
    completedJobs.forEach((job, index) => {
      const executionTime = job.completedAt && job.startedAt 
        ? new Date(job.completedAt) - new Date(job.startedAt)
        : 'N/A';
      
      console.log(`${index + 1}. ${job.type} - Completed in ${executionTime}ms`);
    });

    // 3. Check recent failed jobs
    console.log('\n❌ Recent FAILED jobs:');
    const failedJobs = await Job.find({ status: JobStatus.FAILED })
      .sort({ updatedAt: -1 })
      .limit(5);
    
    failedJobs.forEach((job, index) => {
      console.log(`${index + 1}. ${job.type} - Error: ${job.error || 'Unknown'}`);
    });

    // 4. Suggest fixes for stuck jobs
    if (runningJobs.length > 0) {
      console.log('\n\n🔧 SUGGESTED FIXES:');
      console.log('─'.repeat(60));
      
      const oldJobs = runningJobs.filter(job => {
        const runningFor = Date.now() - new Date(job.updatedAt).getTime();
        return runningFor > 300000; // Older than 5 minutes
      });
      
      if (oldJobs.length > 0) {
        console.log(`\n1. Found ${oldJobs.length} jobs stuck for >5 minutes`);
        console.log('   These jobs are likely orphaned. To reset them:');
        console.log('   Run: node scripts/resetStuckJobs.js');
      }
      
      const noWorker = runningJobs.filter(job => !job.workerId);
      if (noWorker.length > 0) {
        console.log(`\n2. Found ${noWorker.length} jobs with no worker assigned`);
        console.log('   The worker might not be running. Check:');
        console.log('   - Is server.js calling startWorker()?');
        console.log('   - Are there any worker errors in logs?');
      }
      
      const hasCompleted = runningJobs.filter(job => job.completedAt);
      if (hasCompleted.length > 0) {
        console.log(`\n3. Found ${hasCompleted.length} jobs with completedAt but still RUNNING`);
        console.log('   Status update might have failed. Common causes:');
        console.log('   - Database connection interrupted');
        console.log('   - Validation error in JobModel');
        console.log('   - Error in stateMachine.updateJobStatus()');
        console.log('\n   To fix manually, run:');
        hasCompleted.forEach(job => {
          console.log(`   db.jobs.updateOne({_id: ObjectId("${job._id}")}, {$set: {status: "COMPLETED"}})`);
        });
      }
    } else {
      console.log('\n✅ No stuck jobs found! Your system is working correctly.');
    }

    console.log('\n' + '─'.repeat(60));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit();
  }
}

// Run diagnostics
diagnoseJobs();
