require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/jobModel');
const { executeJob } = require('../worker/worker');
const { updateJobStatus } = require('../utils/stateMachine');

const testWorker = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    // Clean up old test jobs
    await Job.deleteMany({ 'payload.subject': 'Worker Test' });
    
    // Test 1: Create a RUNNING job
    console.log('🧪 Test 1: Worker executes RUNNING job');
    const testJob = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'worker-test@example.com',
        subject: 'Worker Test',
        body: 'Testing worker execution'
      },
      status: JobStatus.QUEUED
    });
    
    // Move to RUNNING
    await updateJobStatus(testJob, JobStatus.RUNNING);
    console.log(`Created RUNNING job: ${testJob._id}`);
    
    // Execute the job
    const result = await executeJob();
    
    if (result) {
      console.log('✅ PASS: Worker executed the job');
      
      // Check final status
      const finalJob = await Job.findById(testJob._id);
      if (finalJob.status === JobStatus.COMPLETED || finalJob.status === JobStatus.FAILED) {
        console.log(`✅ PASS: Job status is ${finalJob.status}`);
      } else {
        console.log(`❌ FAIL: Job status is ${finalJob.status} (expected COMPLETED or FAILED)`);
      }
    } else {
      console.log('❌ FAIL: Worker did not execute job');
    }
    
    console.log('\n✅ Worker tests completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

testWorker();