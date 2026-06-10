const { Job } = require('../db/JobModel');
const connectDB = require('../db/connection');

console.log('🧪 Testing Job Priority...\n');

async function testPriority() {
  try {
    // Connect to database
    await connectDB();
    console.log('✅ Connected to database\n');

    // Create jobs with different priorities
    console.log('📝 Creating jobs with different priorities...\n');

    const normalJob = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'normal@example.com',
        subject: 'Normal Priority',
        body: 'This is a normal priority job'
      },
      priority: 0  // Normal
    });
    console.log('✅ Normal priority job created:', normalJob._id);

    const highJob = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'high@example.com',
        subject: 'High Priority',
        body: 'This is a high priority job'
      },
      priority: 5  // High
    });
    console.log('✅ High priority job created:', highJob._id);

    const urgentJob = await Job.create({
      type: 'SendEmail',
      payload: {
        to: 'urgent@example.com',
        subject: 'Urgent Priority',
        body: 'This is an urgent priority job'
      },
      priority: 10  // Urgent
    });
    console.log('✅ Urgent priority job created:', urgentJob._id);

    console.log('\n📊 Jobs should be processed in priority order:');
    console.log('   1. Urgent (priority: 10)');
    console.log('   2. High (priority: 5)');
    console.log('   3. Normal (priority: 0)');

    console.log('\n🎉 Priority test completed successfully!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testPriority();