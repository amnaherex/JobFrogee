require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const testBackoff = async () => {
  try {
    // 1️⃣ Connect DB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // 2️⃣ Clean previous jobs
    await Job.deleteMany({});
    console.log('🧹 Cleared previous jobs');

    // 3️⃣ Create a job that will fail
    const job = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'fail@example.com',
        subject: 'Test Backoff',
        body: 'This will fail'
      },
      maxRetries: 3
    });

    console.log(`🚨 Created failing job: ${job._id}`);

    let lastRetryAt = null;

    // 4️⃣ Observe retries
    while (true) {
      const currentJob = await Job.findById(job._id);

      if (!currentJob) {
        console.log('❌ Job not found');
        break;
      }

      // When retry is scheduled
      if (
        currentJob.nextRetryAt &&
        (!lastRetryAt ||
          currentJob.nextRetryAt.getTime() !== lastRetryAt.getTime())
      ) {
        const delayMinutes = Math.round(
          (currentJob.nextRetryAt.getTime() - Date.now()) / 60000
        );

        console.log(
          `🔁 Retry ${currentJob.retryCount} scheduled in ~${delayMinutes} minutes at ${currentJob.nextRetryAt.toLocaleTimeString()}`
        );

        lastRetryAt = currentJob.nextRetryAt;
      }

      // Stop after max retries
      if (currentJob.retryCount >= currentJob.maxRetries) {
        console.log('✅ Max retries reached. Backoff test complete.');
        break;
      }

      await sleep(5000); // check every 5 seconds
    }

    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
};

testBackoff();
