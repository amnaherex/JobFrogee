require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const testFullSystem = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🧪 Testing Full System\n');

  // Test 1: Priority scheduling
  console.log('Test 1: Priority Scheduling');
  await Job.create({
    payload: { to: 'test0@example.com', subject: 'Normal', body: 'Priority 0' },
    priority: 0,
    type: 'SendEmail'
  });
  await Job.create({
    payload: { to: 'test1@example.com', subject: 'Urgent', body: 'Priority 10' },
    priority: 10,
    type: 'SendEmail'
  });
  await Job.create({
    payload: { to: 'test2@example.com', subject: 'High', body: 'Priority 5' },
    priority: 5,
    type: 'SendEmail'
  });

  // Test 2: Delayed jobs
  console.log('\nTest 2: Delayed Jobs');
  const futureTime = new Date(Date.now() + 30000); // 30 seconds
  await Job.create({
    payload: { to: 'delayed@example.com', subject: 'Delayed', body: 'Runs in 30s' },
    scheduledFor: futureTime,
    type: 'SendEmail'
  });

  // Test 3: Retry with backoff
  console.log('\nTest 3: Exponential Backoff');
  await Job.create({
    payload: { to: 'invalid@email', subject: 'Fail', body: 'Will fail' },
    type: 'SendEmail'
  });

  // Test 4: Concurrent workers
  console.log('\nTest 4: Concurrent Workers');
  for (let i = 0; i < 10; i++) {
    await Job.create({
      payload: { to: `concurrent${i}@example.com`, subject: 'Concurrent', body: 'Test' },
      type: 'SendEmail'
    });
  }

  console.log('\n✅ All tests created. Monitor logs and dashboard.');

  process.exit(0);
};

testFullSystem();
