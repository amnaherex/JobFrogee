const compressImage = require('./compressImage');
const generateReport = require('./generateReport');
const sendEmail = require('./sendEmail');
const sendSMS = require('./sendSMS');
const pushNotification = require('./pushNotification.job'); 
const sendWhatsapp = require('./sendWhatsapp');    
const cleanupLogsJob = require('./cleanupLogsJob');

/**
 * Job Type Registry
 * Maps job types to their handler functions
 */
const jobRegistry = {
  'SendEmail': sendEmail,
  'PushNotification': pushNotification,
  'SendWhatsapp': sendWhatsapp,
  'SendSMS':sendSMS,
  'GenerateReport':generateReport,
  'CompressImage':compressImage,
  'CleanupLogsJob':cleanupLogsJob,
  
  // Add more job types here:
  // 'SendSMS': require('./sendSMS'),
  // 'ProcessFile': require('./processFile'),
  // 'GenerateReport': require('./generateReport'),
};

module.exports = jobRegistry;
