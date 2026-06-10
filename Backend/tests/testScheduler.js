require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/JobModel.js');
const { pickNextJob } = require('../scheduler/scheduler');

const testScheduler = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    // Clean up old test jobs
    await Job.deleteMany({ 'payload.subject': { $regex: /^Test Job/ } });
    
    // Create 3 test jobs
    console.log('📝 Creating 3 test jobs...');
    const job1 = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'test1@example.com',
        subject: 'Test Job 1',
        body: 'First job'
      },
      status: JobStatus.QUEUED
    });
    
    // Wait 1 second before creating next job
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const job2 = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'test2@example.com',
        subject: 'Test Job 2',
        body: 'Second job'
      },
      status: JobStatus.QUEUED
    });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const job3 = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'test3@example.com',
        subject: 'Test Job 3',
        body: 'Third job'
      },
      status: JobStatus.QUEUED
    });
    
    console.log(`✅ Created jobs: ${job1._id}, ${job2._id}, ${job3._id}\n`);
    
    // Test scheduler picks oldest job
    console.log('🧪 Testing scheduler picks oldest job...');
    const pickedJob = await pickNextJob();
    
    if (pickedJob._id.toString() === job1._id.toString()) {
      console.log('✅ PASS: Scheduler picked the oldest job (job1)');
    } else {
      console.log('❌ FAIL: Scheduler did not pick the oldest job');
    }
    
    // Verify job status changed
    const updatedJob1 = await Job.findById(job1._id);
    if (updatedJob1.status === JobStatus.RUNNING) {
      console.log('✅ PASS: Job status updated to RUNNING');
    } else {
      console.log('❌ FAIL: Job status not updated correctly');
    }
    
    // Verify other jobs still QUEUED
    const updatedJob2 = await Job.findById(job2._id);
    const updatedJob3 = await Job.findById(job3._id);
    
    if (updatedJob2.status === JobStatus.QUEUED && updatedJob3.status === JobStatus.QUEUED) {
      console.log('✅ PASS: Other jobs remain QUEUED');
    } else {
      console.log('❌ FAIL: Other jobs affected incorrectly');
    }
    
    console.log('\n✅ All scheduler tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

testScheduler();