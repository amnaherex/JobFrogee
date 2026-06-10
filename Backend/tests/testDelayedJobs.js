require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const testDelayedJobs = async () => {
  try {
    // 1️⃣ Connect DB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // 2️⃣ Clean slate
    await Job.deleteMany({});
    console.log('Cleared previous jobs');

    // 3️⃣ Create delayed job (30 seconds in future)
    const futureTime = new Date(Date.now() + 30 * 1000);

    const job = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'test@example.com',
        subject: 'Delayed Job',
        body: 'Hello'
      },
      priority: 5,
      scheduledFor: futureTime
    });

    console.log(
      `Created delayed job ${job._id} scheduled for ${futureTime.toLocaleTimeString()}`
    );

    // 4️⃣ Observe job status every 5 seconds
    const interval = setInterval(async () => {
      const latestJob = await Job.findById(job._id);

      console.log(
        `[${new Date().toLocaleTimeString()}] Job status: ${latestJob.status}`
      );

      // Job should only complete AFTER scheduled time
      if (latestJob.status === 'COMPLETED') {
        console.log('✅ Delayed job executed successfully');
        clearInterval(interval);
        process.exit(0);
      }
    }, 5000);

  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
};

testDelayedJobs();
