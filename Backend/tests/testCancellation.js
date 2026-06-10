require('dotenv').config();
const mongoose = require('mongoose');
const { Job, JobStatus } = require('../db/JobModel');

/**
 * 🧪 Test Cancellation Logic
 * 
 * Tests all cancellation scenarios:
 * 1. Cancel QUEUED job (should succeed)
 * 2. Cancel RUNNING job (should succeed)
 * 3. Cancel FAILED job (should succeed)
 * 4. Cancel COMPLETED job (should fail)
 * 5. Cancel already cancelled job (should fail)
 * 6. Cancel with custom reason
 * 7. Cancel non-existent job (should fail)
 */

const API_BASE = 'http://localhost:5000/api/jobs';

// Helper: Create a test job
async function createTestJob(status = JobStatus.QUEUED, priority = 0) {
  const job = new Job({
    type: 'SendEmail',
    payload: {
      to: 'cancel-test@example.com',
      subject: `Cancellation Test - ${status}`,
      body: 'This is a test job for cancellation'
    },
    status: status,
    priority: priority
  });
  
  await job.save();
  console.log(`✅ Created test job: ${job._id} with status: ${status}`);
  return job;
}

// Helper: Cancel job via API
async function cancelJob(jobId, reason = null) {
  const fetch = (await import('node-fetch')).default;
  
  const options = {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' }
  };
  
  if (reason) {
    options.body = JSON.stringify({ reason });
  }
  
  const response = await fetch(`${API_BASE}/${jobId}`, options);
  const data = await response.json();
  
  return {
    status: response.status,
    data: data
  };
}

// Helper: Get job details
async function getJob(jobId) {
  const fetch = (await import('node-fetch')).default;
  const response = await fetch(`${API_BASE}/${jobId}`);
  return response.json();
}

// Helper: Clean up test jobs
async function cleanupTestJobs() {
  const result = await Job.deleteMany({ 
    'payload.to': 'cancel-test@example.com' 
  });
  console.log(`🧹 Cleaned up ${result.deletedCount} test jobs\n`);
}

// Test Functions
async function test1_CancelQueuedJob() {
  console.log('\n📝 TEST 1: Cancel QUEUED Job');
  console.log('─'.repeat(50));
  
  try {
    // Create QUEUED job
    const job = await createTestJob(JobStatus.QUEUED);
    
    // Cancel it
    const result = await cancelJob(job._id, 'Testing cancellation of queued job');
    
    // Verify response
    if (result.status === 200 && result.data.success) {
      console.log('✅ API Response: SUCCESS');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Message: ${result.data.message}`);
      console.log(`   Job Status: ${result.data.data.status}`);
      console.log(`   Is Cancelled: ${result.data.data.isCancelled}`);
      
      // Verify in database
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   Status: ${updatedJob.status} (Expected: FAILED)`);
      console.log(`   isCancelled: ${updatedJob.isCancelled} (Expected: true)`);
      console.log(`   cancelledAt: ${updatedJob.cancelledAt}`);
      console.log(`   cancellationReason: ${updatedJob.cancellationReason}`);
      console.log(`   error: ${updatedJob.error}`);
      
      if (updatedJob.status === JobStatus.FAILED && updatedJob.isCancelled) {
        console.log('\n✅ TEST 1 PASSED: QUEUED job cancelled successfully');
      } else {
        console.log('\n❌ TEST 1 FAILED: Job not properly cancelled');
      }
    } else {
      console.log('❌ API Response: FAILED');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Error: ${result.data.error}`);
      console.log('\n❌ TEST 1 FAILED');
    }
  } catch (error) {
    console.log(`❌ TEST 1 ERROR: ${error.message}`);
  }
}

async function test2_CancelRunningJob() {
  console.log('\n📝 TEST 2: Cancel RUNNING Job');
  console.log('─'.repeat(50));
  
  try {
    // Create RUNNING job (simulate worker picked it up)
    const job = await createTestJob(JobStatus.RUNNING);
    job.workerId = 'worker-1';
    job.startedAt = new Date();
    await job.save();
    
    // Cancel it
    const result = await cancelJob(job._id, 'Testing cancellation of running job');
    
    if (result.status === 200 && result.data.success) {
      console.log('✅ API Response: SUCCESS');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Message: ${result.data.message}`);
      
      // Verify in database
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   Status: ${updatedJob.status} (Expected: FAILED)`);
      console.log(`   isCancelled: ${updatedJob.isCancelled} (Expected: true)`);
      console.log(`   cancelledAt: ${updatedJob.cancelledAt}`);
      console.log(`   error: ${updatedJob.error}`);
      
      if (updatedJob.status === JobStatus.FAILED && updatedJob.isCancelled) {
        console.log('\n✅ TEST 2 PASSED: RUNNING job cancelled successfully');
      } else {
        console.log('\n❌ TEST 2 FAILED: Job not properly cancelled');
      }
    } else {
      console.log('❌ API Response: FAILED');
      console.log(`   Error: ${result.data.error}`);
      console.log('\n❌ TEST 2 FAILED');
    }
  } catch (error) {
    console.log(`❌ TEST 2 ERROR: ${error.message}`);
  }
}

async function test3_CancelFailedJob() {
  console.log('\n📝 TEST 3: Cancel FAILED Job');
  console.log('─'.repeat(50));
  
  try {
    // Create FAILED job
    const job = await createTestJob(JobStatus.FAILED);
    job.error = 'Original error message';
    await job.save();
    
    // Cancel it
    const result = await cancelJob(job._id, 'Cancelling failed job to prevent retry');
    
    if (result.status === 200 && result.data.success) {
      console.log('✅ API Response: SUCCESS');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Message: ${result.data.message}`);
      
      // Verify in database
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   Status: ${updatedJob.status} (Expected: FAILED)`);
      console.log(`   isCancelled: ${updatedJob.isCancelled} (Expected: true)`);
      console.log(`   cancelledAt: ${updatedJob.cancelledAt}`);
      console.log(`   Original Error: ${updatedJob.error}`);
      
      if (updatedJob.status === JobStatus.FAILED && updatedJob.isCancelled) {
        console.log('\n✅ TEST 3 PASSED: FAILED job cancelled successfully');
      } else {
        console.log('\n❌ TEST 3 FAILED: Job not properly cancelled');
      }
    } else {
      console.log('❌ API Response: FAILED');
      console.log(`   Error: ${result.data.error}`);
      console.log('\n❌ TEST 3 FAILED');
    }
  } catch (error) {
    console.log(`❌ TEST 3 ERROR: ${error.message}`);
  }
}

async function test4_CancelCompletedJob() {
  console.log('\n📝 TEST 4: Cancel COMPLETED Job (Should Fail)');
  console.log('─'.repeat(50));
  
  try {
    // Create COMPLETED job
    const job = await createTestJob(JobStatus.COMPLETED);
    job.completedAt = new Date();
    await job.save();
    
    // Try to cancel it (should fail)
    const result = await cancelJob(job._id);
    
    if (result.status === 400 && !result.data.success) {
      console.log('✅ API Response: CORRECTLY REJECTED');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Error: ${result.data.error}`);
      
      // Verify job is still completed
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   Status: ${updatedJob.status} (Expected: COMPLETED)`);
      console.log(`   isCancelled: ${updatedJob.isCancelled} (Expected: false)`);
      
      if (updatedJob.status === JobStatus.COMPLETED && !updatedJob.isCancelled) {
        console.log('\n✅ TEST 4 PASSED: Correctly prevented cancelling COMPLETED job');
      } else {
        console.log('\n❌ TEST 4 FAILED: Job should not be cancelled');
      }
    } else {
      console.log('❌ TEST 4 FAILED: Should have rejected cancellation');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Response: ${JSON.stringify(result.data)}`);
    }
  } catch (error) {
    console.log(`❌ TEST 4 ERROR: ${error.message}`);
  }
}

async function test5_CancelAlreadyCancelledJob() {
  console.log('\n📝 TEST 5: Cancel Already Cancelled Job (Should Fail)');
  console.log('─'.repeat(50));
  
  try {
    // Create job and cancel it
    const job = await createTestJob(JobStatus.QUEUED);
    await cancelJob(job._id, 'First cancellation');
    
    // Try to cancel again (should fail)
    const result = await cancelJob(job._id, 'Second cancellation attempt');
    
    if (result.status === 400 && !result.data.success) {
      console.log('✅ API Response: CORRECTLY REJECTED');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Error: ${result.data.error}`);
      
      // Verify job still has original cancellation
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   isCancelled: ${updatedJob.isCancelled}`);
      console.log(`   cancelledAt: ${updatedJob.cancelledAt}`);
      console.log(`   cancellationReason: ${updatedJob.cancellationReason}`);
      
      if (updatedJob.cancellationReason === 'First cancellation') {
        console.log('\n✅ TEST 5 PASSED: Correctly prevented duplicate cancellation');
      } else {
        console.log('\n❌ TEST 5 FAILED: Cancellation data was modified');
      }
    } else {
      console.log('❌ TEST 5 FAILED: Should have rejected duplicate cancellation');
      console.log(`   Status Code: ${result.status}`);
    }
  } catch (error) {
    console.log(`❌ TEST 5 ERROR: ${error.message}`);
  }
}

async function test6_CancelWithCustomReason() {
  console.log('\n📝 TEST 6: Cancel with Custom Reason');
  console.log('─'.repeat(50));
  
  try {
    const job = await createTestJob(JobStatus.QUEUED);
    const customReason = 'User changed their mind about sending this email';
    
    const result = await cancelJob(job._id, customReason);
    
    if (result.status === 200 && result.data.success) {
      console.log('✅ API Response: SUCCESS');
      
      // Verify custom reason was saved
      const updatedJob = await Job.findById(job._id);
      console.log('\n📊 Database Verification:');
      console.log(`   cancellationReason: ${updatedJob.cancellationReason}`);
      
      if (updatedJob.cancellationReason === customReason) {
        console.log('\n✅ TEST 6 PASSED: Custom cancellation reason saved correctly');
      } else {
        console.log('\n❌ TEST 6 FAILED: Custom reason not saved');
        console.log(`   Expected: ${customReason}`);
        console.log(`   Got: ${updatedJob.cancellationReason}`);
      }
    } else {
      console.log('❌ TEST 6 FAILED: Cancellation failed');
    }
  } catch (error) {
    console.log(`❌ TEST 6 ERROR: ${error.message}`);
  }
}

async function test7_CancelNonExistentJob() {
  console.log('\n📝 TEST 7: Cancel Non-Existent Job (Should Fail)');
  console.log('─'.repeat(50));
  
  try {
    const fakeJobId = '000000000000000000000000'; // Valid ObjectId format but doesn't exist
    
    const result = await cancelJob(fakeJobId);
    
    if (result.status === 404 && !result.data.success) {
      console.log('✅ API Response: CORRECTLY REJECTED');
      console.log(`   Status Code: ${result.status}`);
      console.log(`   Error: ${result.data.error}`);
      console.log('\n✅ TEST 7 PASSED: Correctly rejected non-existent job');
    } else {
      console.log('❌ TEST 7 FAILED: Should have returned 404');
      console.log(`   Status Code: ${result.status}`);
    }
  } catch (error) {
    console.log(`❌ TEST 7 ERROR: ${error.message}`);
  }
}

async function test8_CheckWebSocketBroadcast() {
  console.log('\n📝 TEST 8: Verify WebSocket Broadcast');
  console.log('─'.repeat(50));
  console.log('ℹ️  This test verifies cancellation works. Check server logs for:');
  console.log('   "🚫 Job cancelled: [jobId]"');
  console.log('   WebSocket broadcast message');
  
  try {
    const job = await createTestJob(JobStatus.QUEUED);
    console.log(`\nℹ️  Watch server logs now...`);
    console.log(`   Expected log: 🚫 Job cancelled: ${job._id}`);
    
    await cancelJob(job._id);
    
    console.log('\n✅ TEST 8: Check server terminal for WebSocket broadcast message');
  } catch (error) {
    console.log(`❌ TEST 8 ERROR: ${error.message}`);
  }
}

// Main test runner
async function runAllTests() {
  console.log('\n🧪 CANCELLATION LOGIC TEST SUITE');
  console.log('='.repeat(50));
  console.log('⚠️  Make sure the backend server is running on port 5000\n');
  
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Clean up any previous test data
    await cleanupTestJobs();
    
    // Run all tests
    await test1_CancelQueuedJob();
    await test2_CancelRunningJob();
    await test3_CancelFailedJob();
    await test4_CancelCompletedJob();
    await test5_CancelAlreadyCancelledJob();
    await test6_CancelWithCustomReason();
    await test7_CancelNonExistentJob();
    await test8_CheckWebSocketBroadcast();
    
    // Final cleanup
    console.log('\n' + '='.repeat(50));
    await cleanupTestJobs();
    
    console.log('\n✅ ALL TESTS COMPLETED');
    console.log('📊 Check the results above to see which tests passed/failed\n');
    
  } catch (error) {
    console.error('❌ Test suite error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
    process.exit(0);
  }
}

// Run tests
runAllTests();
