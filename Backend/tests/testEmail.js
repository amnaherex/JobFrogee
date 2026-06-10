require('dotenv').config();
const sendEmail = require('../jobs/sendEmail');

const testEmailSending = async () => {
  console.log('🧪 Testing email sending with Resend...\n');
  
  
  const YOUR_EMAIL = 'asrashahbaz361@gmail.com'; 
  
  const testPayload = {
    to: YOUR_EMAIL,
    subject: 'Test Email from Job Scheduler',
    body: 'Hello! This is a test email sent from our job scheduler system. If you received this, the integration is working! 🎉'
  };
  
  try {
    console.log(`Sending test email to ${YOUR_EMAIL}...`);
    const result = await sendEmail(testPayload);
    
    console.log('\n✅ SUCCESS!');
    console.log(`Message ID: ${result.messageId}`);
    console.log(`\nCheck your inbox at ${YOUR_EMAIL}`);
    console.log('(Email may take 1-2 minutes to arrive)');
    
  } catch (error) {
    console.log('\n❌ FAILED');
    console.error('Error:', error.message);
    
    if (error.message.includes('API key')) {
      console.log('\n💡 Tip: Make sure RESEND_API_KEY is set in your .env file');
    }
  }
};

testEmailSending();