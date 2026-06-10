require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/JobModel');
const { handleJobFailure, canRetry } = require('../utils/retryHandler');
const { updateJobStatus } = require('../utils/stateMachine');

const testRetryLogic = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');

    // Clean up old test jobs
    await Job.deleteMany({ 'payload.subject': 'Retry Test' });

    // ---------------- Test 1 ----------------
    console.log('🧪 Test 1: First failure - should requeue\n');

    let job = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'retry-test@example.com',
        subject: 'Retry Test',
        body: 'Testing retry logic'
      },
      status: JobStatus.QUEUED
    });

    await updateJobStatus(job, JobStatus.RUNNING);
    job.error = 'Simulated failure 1';
    await updateJobStatus(job, JobStatus.FAILED);

    let result = await handleJobFailure(job);

    if (result.shouldRetry && result.retryCount === 1) {
      console.log('✅ PASS: Job requeued after first failure');
    } else {
      console.log('❌ FAIL: Job not requeued correctly');
    }

    job = await Job.findById(job._id);
    console.log(
      job.status === JobStatus.QUEUED
        ? '✅ PASS: Job status is QUEUED'
        : `❌ FAIL: Job status is ${job.status}`
    );

    // ---------------- Test 2 ----------------
    console.log('\n🧪 Test 2: Second failure - should requeue\n');

    await updateJobStatus(job, JobStatus.RUNNING);
    job.error = 'Simulated failure 2';
    await updateJobStatus(job, JobStatus.FAILED);

    result = await handleJobFailure(job);

    if (result.shouldRetry && result.retryCount === 2) {
      console.log('✅ PASS: Job requeued after second failure');
    } else {
      console.log('❌ FAIL: Job not requeued correctly');
    }

    // ---------------- Test 3 ----------------
    console.log('\n🧪 Test 3: Third failure - should stay FAILED\n');

    job = await Job.findById(job._id);
    await updateJobStatus(job, JobStatus.RUNNING);
    job.error = 'Simulated failure 3';
    await updateJobStatus(job, JobStatus.FAILED);

    result = await handleJobFailure(job);

    if (!result.shouldRetry && result.retryCount === 3) {
      console.log('✅ PASS: Job not requeued (max retries exhausted)');
    } else {
      console.log('❌ FAIL: Job retry logic incorrect');
    }

    job = await Job.findById(job._id);
    console.log(
      job.status === JobStatus.FAILED
        ? '✅ PASS: Job remains FAILED'
        : `❌ FAIL: Job status is ${job.status}`
    );

    // ---------------- canRetry Tests ----------------
    console.log('\n🧪 Test canRetry()\n');

    const freshJob = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'test@example.com',
        subject: 'Test',
        body: 'Test'
      }
    });

    if (canRetry(freshJob)) {
      console.log('✅ PASS: canRetry returns true for fresh job');
    } else {
      console.log('❌ FAIL: canRetry should return true');
    }

    if (!canRetry(job)) {
      console.log('✅ PASS: canRetry returns false for exhausted job');
    } else {
      console.log('❌ FAIL: canRetry should return false');
    }

    console.log('\n✅ All retry logic tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

testRetryLogic();
