/**
 * Test Email Handler - Check if SendEmail works standalone
 */

require('dotenv').config();

async function testEmailHandler() {
  try {
    console.log('\n📧 Testing Email Handler\n' + '='.repeat(50) + '\n');

    // Check API key
    if (!process.env.RESEND_API_KEY) {
      console.error('❌ RESEND_API_KEY not found in .env file!');
      process.exit(1);
    }

    console.log('✅ RESEND_API_KEY found:', process.env.RESEND_API_KEY.substring(0, 10) + '...\n');

    // Load handler
    const sendEmail = require('../jobs/sendEmail');

    // Test payload
    const testPayload = {
      to: 'test@example.com',
      subject: 'Test Email from Job Scheduler',
      body: 'This is a test email sent at ' + new Date().toISOString()
    };

    console.log('📤 Sending test email to:', testPayload.to);
    console.log('   Subject:', testPayload.subject);
    console.log('\n⏳ Calling handler...\n');

    // Call handler
    const result = await sendEmail(testPayload);

    console.log('\n✅ Handler returned successfully!');
    console.log('   Result:', JSON.stringify(result, null, 2));
    console.log('\n🎉 Email handler is working correctly!\n');

  } catch (error) {
    console.error('\n❌ Handler failed!');
    console.error('   Error:', error.message);
    console.error('   Stack:', error.stack);
    console.log('\n💡 This is why your jobs are stuck!\n');
    process.exit(1);
  }
}

testEmailHandler();
