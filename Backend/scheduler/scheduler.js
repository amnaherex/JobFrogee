const { Job, JobStatus } = require('../db/JobModel');
const { updateJobStatus } = require('../utils/stateMachine');
const { logScheduler, logError } = require('../utils/logger');

const SCHEDULER_INTERVAL = 5000; // Check every 5 seconds

let schedulerInterval = null;

/**
 * 📅 SCHEDULER RESPONSIBILITY:
 * - Find QUEUED jobs that are ready to run (scheduledFor/nextRetryAt time has arrived)
 * - Mark them as RUNNING (make them available for workers to pick up)
 * - Does NOT execute the jobs - that's the worker's job
 */
const scheduleReadyJobs = async () => {
  try {
    const now = new Date();

    // Find all QUEUED jobs whose time has come
    const readyJobs = await Job.find({
      status: JobStatus.QUEUED,
      $and: [
        {
          $or: [
            { scheduledFor: null },           // Immediate jobs
            { scheduledFor: { $lte: now } }   // Scheduled time has passed
          ]
        },
        {
          $or: [
            { nextRetryAt: null },            // Not a retry
            { nextRetryAt: { $lte: now } }    // Retry time has come
          ]
        }
      ]
    })
    .sort({ priority: -1, nextRetryAt: 1, scheduledFor: 1, createdAt: 1 })
    .limit(10) // Process max 10 jobs per tick to avoid overwhelming workers
    .exec();

    if (readyJobs.length === 0) {
      logScheduler('No ready jobs found');
      return 0;
    }

    // Mark all ready jobs as RUNNING (atomically)
    let scheduledCount = 0;
    for (const job of readyJobs) {
      try {
        await updateJobStatus(job, JobStatus.RUNNING);
        scheduledCount++;
        
        logScheduler('Job scheduled for execution', {
          jobId: job._id.toString(),
          type: job.type,
          priority: job.priority,
          retryCount: job.retryCount,
        });
      } catch (error) {
        logError(error, { 
          component: 'SCHEDULER', 
          action: 'scheduleJob',
          jobId: job._id.toString()
        });
      }
    }

    logScheduler(`Scheduled ${scheduledCount} jobs for execution`);
    return scheduledCount;

  } catch (error) {
    logError(error, { component: 'SCHEDULER', action: 'scheduleReadyJobs' });
    return 0;
  }
};

const startScheduler = () => {
  if (schedulerInterval) {
    logScheduler('Scheduler already running');
    return schedulerInterval;
  }

  logScheduler('📅 Scheduler starting (interval: 5 seconds)');
  logScheduler('📅 Role: Schedule QUEUED jobs → RUNNING when ready');

  // Run immediately on start
  scheduleReadyJobs();

  // Then run periodically
  schedulerInterval = setInterval(async () => {
    await scheduleReadyJobs();
  }, SCHEDULER_INTERVAL);

  return schedulerInterval;
};

const stopScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    logScheduler('Scheduler stopped');
  }
};

module.exports = startScheduler;
module.exports.stopScheduler = stopScheduler;
module.exports.scheduleReadyJobs = scheduleReadyJobs;