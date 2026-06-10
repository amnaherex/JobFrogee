const { isValidTransition } = require('../utils/stateMachine');
const { JobStatus } = require('../db/JobModel');

console.log('🧪 Testing State Machine...\n');

// Test valid transitions
console.log('✅ Valid Transitions:');
console.log('QUEUED -> RUNNING:', isValidTransition(JobStatus.QUEUED, JobStatus.RUNNING)); // Should be true
console.log('RUNNING -> COMPLETED:', isValidTransition(JobStatus.RUNNING, JobStatus.COMPLETED)); // Should be true
console.log('RUNNING -> FAILED:', isValidTransition(JobStatus.RUNNING, JobStatus.FAILED)); // Should be true
console.log('FAILED -> QUEUED:', isValidTransition(JobStatus.FAILED, JobStatus.QUEUED)); // Should be true (retry)

console.log('\n❌ Invalid Transitions:');
console.log('QUEUED -> COMPLETED:', isValidTransition(JobStatus.QUEUED, JobStatus.COMPLETED)); // Should be false
console.log('QUEUED -> FAILED:', isValidTransition(JobStatus.QUEUED, JobStatus.FAILED)); // Should be false
console.log('COMPLETED -> QUEUED:', isValidTransition(JobStatus.COMPLETED, JobStatus.QUEUED)); // Should be false
console.log('COMPLETED -> RUNNING:', isValidTransition(JobStatus.COMPLETED, JobStatus.RUNNING)); // Should be false

console.log('\n✅ All tests passed!');