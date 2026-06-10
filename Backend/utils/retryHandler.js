const { Job, JobStatus } = require('../db/JobModel');
const { updateJobStatus } = require('./stateMachine');
const { logJob } = require('./logger');

/**
 * Handle job failure and retry logic
 */
const handleJobFailure = async (job) => {
  job.retryCount += 1;
  
  if (job.retryCount <= job.maxRetries) {
    // Exponential backoff: 2^retryCount minutes
    // Retry 1: 2 min, Retry 2: 4 min, Retry 3: 8 min
    const delayMinutes = Math.pow(2, job.retryCount);
    const nextRetryAt = new Date(Date.now() + delayMinutes * 60 * 1000);
    
    job.nextRetryAt = nextRetryAt;
    await job.save();
    
    // Move back to QUEUED
    await updateJobStatus(job, JobStatus.QUEUED);
    
    console.log(`Job will retry in ${delayMinutes} minutes at ${nextRetryAt}`);
    
    return { shouldRetry: true, retryCount: job.retryCount, nextRetryAt };
  } else {
    // Max retries exhausted
    return { shouldRetry: false, retryCount: job.retryCount };
  }
};

/**
 * Check if a job can be retried
 */
const canRetry = (job) => {
  return job.retryCount < job.maxRetries;
};

/**
 * Reset retry count for a job (used for manual retry)
 */
const resetRetryCount = async (jobId) => {
  const job = await Job.findById(jobId);
  if (!job) {
    throw new Error('Job not found');
  }
  
  job.retryCount = 0;
  job.error = null;
  job.nextRetryAt = null;
  await job.save();
  
  console.log(`✅ Reset retry count for job ${jobId}`);
  return job;
};

module.exports = {
  handleJobFailure,
  canRetry,
  resetRetryCount,
};