require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const testConcurrentWorkers = async () => {
  try {
    // 1️⃣ Connect to DB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // 2️⃣ Clear previous jobs
    await Job.deleteMany({});
    console.log('🧹 Cleared previous jobs');

    // 3️⃣ Create 10 jobs at once
    const JOB_COUNT = 10;

    for (let i = 0; i < JOB_COUNT; i++) {
      await Job.create({
        type: 'SendEmail',
        payload: {
          to: `test${i}@example.com`,
          subject: 'Concurrent Test',
          body: 'Hello'
        }
      });
    }

    console.log(`🚀 Created ${JOB_COUNT} jobs`);

    // 4️⃣ Monitor concurrency
    let maxRunning = 0;
    let completed = 0;

    while (completed < JOB_COUNT) {
      const runningCount = await Job.countDocuments({ status: 'RUNNING' });
      const completedCount = await Job.countDocuments({ status: 'COMPLETED' });

      maxRunning = Math.max(maxRunning, runningCount);
      completed = completedCount;

      console.log(
        `[${new Date().toLocaleTimeString()}] RUNNING: ${runningCount}, COMPLETED: ${completedCount}`
      );

      await sleep(2000);
    }

    // 5️⃣ Results
    console.log('\n📊 TEST RESULT');
    console.log(`Maximum parallel RUNNING jobs: ${maxRunning}`);

    if (maxRunning >= 3) {
      console.log('✅ Concurrent workers working correctly');
    } else {
      console.log('❌ Concurrency NOT working as expected');
    }

    process.exit(0);

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
};

testConcurrentWorkers();
