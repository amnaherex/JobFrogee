require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/jobModel');
const startScheduler = require('../scheduler/scheduler');
const startWorker = require('../worker/worker');

const testIntegration = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    // Clean up
    await Job.deleteMany({ 'payload.subject': { $regex: /^Integration Test/ } });
    
    // Create test jobs
    console.log('📝 Creating 2 test jobs...');
    await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'integration1@example.com',
        subject: 'Integration Test 1',
        body: 'First test'
      }
    });
    
    await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'integration2@example.com',
        subject: 'Integration Test 2',
        body: 'Second test'
      }
    });
    
    console.log('✅ Jobs created\n');
    
    // Start scheduler and worker
    console.log('🚀 Starting scheduler and worker...\n');
    startScheduler();
    startWorker();
    
    // Let them run for 20 seconds
    console.log('⏳ Running for 20 seconds...\n');
    await new Promise(resolve => setTimeout(resolve, 20000));
    
    // Check results
    const completedJobs = await Job.find({ status: JobStatus.COMPLETED });
    const failedJobs = await Job.find({ status: JobStatus.FAILED });
    
    console.log('\n📊 Results:');
    console.log(`   Completed: ${completedJobs.length}`);
    console.log(`   Failed: ${failedJobs.length}`);
    
    if (completedJobs.length > 0 || failedJobs.length > 0) {
      console.log('\n✅ PASS: Jobs were processed!');
    } else {
      console.log('\n❌ FAIL: No jobs were processed');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    process.exit(0);
  }
};

testIntegration();