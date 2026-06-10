const { Job, JobStatus } = require('../db/JobModel');
const { updateJobStatus } = require('../utils/stateMachine');
const { handleJobFailure } = require('../utils/retryHandler');
const { broadcast } = require('../utils/websocket');

const WORKER_INTERVAL = 3000;
const CONCURRENT_JOBS = 3;

/**
 * ⚙️ WORKER RESPONSIBILITY:
 * - Pick RUNNING jobs (that the scheduler already prepared)
 * - Execute the job handler
 * - Mark as COMPLETED or FAILED
 * - Does NOT schedule jobs - that's the scheduler's job
 */
const executeJob = async (workerId) => {
  let job = null;
  
  try {
    // 1️⃣ Atomically pick ONE RUNNING job that's not being processed
    job = await Job.findOneAndUpdate(
      {
        status: JobStatus.RUNNING,
        $or: [
          { workerId: null },           // Not assigned yet
          { workerId: { $exists: false } }  // Legacy jobs without workerId
        ]
      },
      {
        workerId: workerId,
        startedAt: new Date()  // Track when actual execution started
      },
      {
        sort: {
          priority: -1,      // Higher priority first
          updatedAt: 1       // Older jobs first (FIFO within same priority)
        },
        new: true
      }
    );

    if (!job) {
      // No jobs ready for execution
      return;
    }

    console.log(`⚙️ [${workerId}] Picked job ${job._id} | Type: ${job.type} | Priority: ${job.priority}`);

    // 2️⃣ Execute job handler
    const jobRegistry = require('../jobs/jobRegistry');
    const handler = jobRegistry[job.type];

    if (!handler) {
      throw new Error(`No handler found for job type: ${job.type}`);
    }

    console.log(`🔧 [${workerId}] Executing handler for ${job.type}...`);
    const result = await handler(job.payload);
    console.log(`✓ [${workerId}] Handler completed successfully`);

    // 3️⃣ Mark completed and track completion time
    job.completedAt = new Date();
    
    // Save result if handler returned one (e.g., file paths for reports)
    if (result) {
      job.result = result;
    }
    
    await job.save();
    
    console.log(`💾 [${workerId}] Job saved with completedAt`);
    
    await updateJobStatus(job, JobStatus.COMPLETED);
    
    const executionTime = job.completedAt - job.startedAt;
    console.log(`✅ [${workerId}] Job ${job._id} COMPLETED in ${executionTime}ms`);

    // 4️⃣ Broadcast update to WebSocket clients
    broadcast('job:updated', {
      jobId: job._id,
      status: job.status,
      updatedAt: job.updatedAt,
      executionTime: executionTime
    });

  } catch (error) {
    console.error(`❌ [${workerId}] ERROR:`, error.message);
    console.error(`   Stack:`, error.stack);

    // Handle the failed job
    try {
      // If we already have the job object from the try block, use it
      const failedJob = job || await Job.findOne({ 
        status: JobStatus.RUNNING, 
        workerId: workerId 
      }).sort({ updatedAt: -1 });

      if (failedJob) {
        console.log(`🔄 [${workerId}] Handling failure for job ${failedJob._id}`);
        
        // Store error message
        failedJob.error = error.message;
        await failedJob.save();

        // Update status to FAILED
        await updateJobStatus(failedJob, JobStatus.FAILED);
        
        console.log(`   Status updated to FAILED`);
        
        // Handle retry logic
        const retryResult = await handleJobFailure(failedJob);
        
        console.log(`   Retry result:`, retryResult);

        // Broadcast failure to WebSocket clients
        broadcast('job:updated', {
          jobId: failedJob._id,
          status: failedJob.status,
          error: error.message,
          retryCount: failedJob.retryCount,
          willRetry: retryResult.shouldRetry
        });
      } else {
        console.error(`❌ [${workerId}] Could not find failed job to handle`);
      }
    } catch (retryError) {
      console.error(`❌ [${workerId}] Error handling job failure:`, retryError.message);
    }
  }
};

/**
 * Start ONE worker with concurrency
 */
const startWorker = (workerId = 'worker-1') => {
  console.log(`🚀 [${workerId}] Starting with concurrency: ${CONCURRENT_JOBS}`);
  console.log(`   Polling interval: ${WORKER_INTERVAL}ms\n`);

  // Initial execution
  setTimeout(() => {
    console.log(`🔄 [${workerId}] Initial job check...`);
    executeMultipleJobs(workerId);
  }, 1000);

  // Periodic execution
  setInterval(async () => {
    await executeMultipleJobs(workerId);
  }, WORKER_INTERVAL);
};

const executeMultipleJobs = async (workerId) => {
  const jobs = [];
  
  // Run multiple jobs in parallel
  for (let i = 0; i < CONCURRENT_JOBS; i++) {
    jobs.push(executeJob(workerId));
  }
  
  await Promise.all(jobs);
};

module.exports = startWorker;
