const { JobStatus } = require('../db/JobModel');

// Define valid state transitions
const VALID_TRANSITIONS = {
  [JobStatus.QUEUED]: [JobStatus.RUNNING],
  [JobStatus.RUNNING]: [JobStatus.COMPLETED, JobStatus.FAILED],
  [JobStatus.FAILED]: [JobStatus.QUEUED], // For retries
  [JobStatus.COMPLETED]: [] // Terminal state
};

/**
 * Check if a state transition is valid
 * @param {string} fromStatus - Current status
 * @param {string} toStatus - Desired status
 * @returns {boolean} - Whether transition is allowed
 */
const isValidTransition = (fromStatus, toStatus) => {
  // Check if fromStatus exists in our transitions map
  if (!VALID_TRANSITIONS[fromStatus]) {
    return false;
  }
  
  // Check if toStatus is allowed from fromStatus
  return VALID_TRANSITIONS[fromStatus].includes(toStatus);
};

/**
 * Validate and update job status
 * @param {Object} job - Mongoose job document
 * @param {string} newStatus - Desired new status
 * @throws {Error} - If transition is invalid
 */
const updateJobStatus = async (job, newStatus) => {
  if (!isValidTransition(job.status, newStatus)) {
    throw new Error(
      `Invalid state transition: ${job.status} -> ${newStatus}`
    );
  }
  
  job.status = newStatus;
  await job.save();
  
  console.log(`Job ${job._id} status updated: ${job.status} -> ${newStatus}`);
};

module.exports = {
  isValidTransition,
  updateJobStatus,
  VALID_TRANSITIONS
};