const sendEmail = require('./sendEmail');
const cleanupLogsJob = require('./cleanupLogsJob');

/**
 * Job Type Registry
 * Maps job types to their handler functions
 */
const jobRegistry = {
  'SendEmail': sendEmail,
  'CleanupLogs': cleanupLogsJob,

  // Add more job types here:
  // 'SendSMS': require('./sendSMS'),
  // 'ProcessFile': require('./processFile'),
  // 'GenerateReport': require('./generateReport'),
};

module.exports = jobRegistry;
