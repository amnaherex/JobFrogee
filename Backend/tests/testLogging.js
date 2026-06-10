require('dotenv').config();

const { logger, logScheduler, logWorker, logJob, logError } = require('../utils/logger');


console.log('🧪 Testing logging system...\n');

// Test different log levels
logger.info('Testing info log');
logger.warn('Testing warning log');
logger.error('Testing error log');

// Test component-specific logging
logScheduler('Test scheduler log', { testData: 'scheduler' });
logWorker('Test worker log', { testData: 'worker' });
logJob('test-job-123', 'Test job log', { status: 'testing' });

// Test error logging
const testError = new Error('Test error for logging');
logError(testError, { context: 'testing error logging' });

console.log('\n✅ Logs written successfully!');
console.log('📁 Check backend/logs/ folder for log files');
console.log('\nView logs:');
console.log('  tail -f logs/combined.log');
console.log('  tail -f logs/error.log');
console.log('  tail -f logs/scheduler.log');
console.log('  tail -f logs/worker.log');





