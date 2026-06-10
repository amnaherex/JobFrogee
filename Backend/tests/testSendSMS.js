require('dotenv').config();
const sendSMS = require('../jobs/sendSMS');

const testSMS = async () => {
  console.log('🧪 Testing SendSMS handler...\n');
  
  
  const YOUR_PHONE = '+923284779584'; 
  
  console.log('═══════════════════════════════════════');
  console.log('Test 1: Send short SMS (1 segment)');
  console.log('═══════════════════════════════════════\n');
  
  const test1Payload = {
    to: YOUR_PHONE,
    message: 'Hello! This is a test SMS from Job Scheduler. 🚀'
  };
  
  try {
    console.log(`Sending test SMS to ${YOUR_PHONE}...`);
    const result = await sendSMS(test1Payload);
    
    console.log('\n✅ TEST 1 PASSED');
    console.log('Result:', JSON.stringify(result, null, 2));
    console.log('\nCheck your phone - SMS should arrive in a few seconds!');
    
  } catch (error) {
    console.log('\n❌ TEST 1 FAILED');
    console.error('Error:', error.message);
    
    if (error.message.includes('not verified')) {
      console.log('\n💡 Tip: For Twilio trial accounts, verify your phone number first:');
      console.log('   Twilio Console → Phone Numbers → Verified Caller IDs');
    }
    
    if (error.message.includes('TWILIO_PHONE_NUMBER')) {
      console.log('\n💡 Tip: Get a Twilio phone number:');
      console.log('   Twilio Console → Phone Numbers → Buy a number');
      console.log('   Then add it to .env as TWILIO_PHONE_NUMBER');
    }
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 2: Send long SMS (multiple segments)');
  console.log('═══════════════════════════════════════\n');
  
  const longMessage = 'This is a very long SMS message that exceeds 160 characters. '.repeat(3) + 
                      'It will be split into multiple SMS segments. Each segment can contain up to 160 characters in standard GSM encoding.';
  
  const test2Payload = {
    to: YOUR_PHONE,
    message: longMessage
  };
  
  try {
    console.log(`Message length: ${longMessage.length} characters`);
    console.log(`Sending multi-segment SMS to ${YOUR_PHONE}...`);
    const result = await sendSMS(test2Payload);
    
    console.log('\n✅ TEST 2 PASSED');
    console.log('Result:', JSON.stringify(result, null, 2));
    console.log(`\n⚠️ This SMS will be charged as ${result.segments} messages`);
    
  } catch (error) {
    console.log('\n❌ TEST 2 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 3: Invalid phone number (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test3Payload = {
    to: '+923284779584', // Missing '+'
    message: 'This should fail'
  };
  
  try {
    await sendSMS(test3Payload);
    console.log('\n❌ TEST 3 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 3 PASSED - Correctly rejected invalid phone');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 4: Missing message (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test4Payload = {
    to: YOUR_PHONE
    // message is missing
  };
  
  try {
    await sendSMS(test4Payload);
    console.log('\n❌ TEST 4 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 4 PASSED - Correctly rejected missing message');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('All tests completed!');
  console.log('═══════════════════════════════════════\n');
};

testSMS();