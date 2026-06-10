const twilio = require('twilio');

// Initialize Twilio client (reusing same credentials as WhatsApp)
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Send SMS using Twilio
 * @param {Object} payload - SMS data
 * @param {string} payload.to - Recipient phone number (E.164 format: +1234567890)
 * @param {string} payload.message - SMS message content (max 160 chars recommended)
 * @throws {Error} If sending fails
 */
const sendSMS = async (payload) => {
  const { to, message } = payload;
  
  console.log(`📱 Sending SMS to ${to}...`);
  
  try {
    // Validate credentials exist
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      throw new Error('Twilio credentials not found in environment variables');
    }
    
    // Validate required fields
    if (!to || !message) {
      throw new Error('Missing required fields: to, message');
    }
    
    // Validate phone number format
    if (!to.startsWith('+')) {
      throw new Error('Phone number must be in E.164 format (e.g., +1234567890)');
    }
    
    // Validate message length
    if (message.length > 1600) {
      throw new Error('Message too long. Maximum 1600 characters.');
    }
    
    // Check if Twilio phone number exists
    if (!process.env.TWILIO_PHONE_NUMBER) {
      throw new Error('TWILIO_PHONE_NUMBER not found in environment variables');
    }
    
    // Calculate SMS segments (160 chars per segment)
    const segments = Math.ceil(message.length / 160);
    
    if (segments > 1) {
      console.log(`⚠️ Message will be sent as ${segments} SMS segments`);
    }
    
    // Send SMS via Twilio
    const result = await client.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to,
      body: message
    });
    
    // Success!
    console.log(`✅ SMS sent successfully! SID: ${result.sid}`);
    console.log(`   Status: ${result.status}`);
    console.log(`   Segments: ${segments}`);
    
    return {
      success: true,
      messageId: result.sid,
      status: result.status,
      segments: segments,
      sentAt: new Date().toISOString(),
      provider: 'Twilio'
    };
    
  } catch (error) {
    console.error('❌ Failed to send SMS:', error.message);
    
    // Handle specific Twilio errors
    if (error.code === 21211) {
      throw new Error('Invalid phone number format');
    } else if (error.code === 21408) {
      throw new Error('Permission to send SMS has not been enabled for this region');
    } else if (error.code === 21610) {
      throw new Error('Phone number is not verified (Twilio trial account)');
    } else if (error.code === 21614) {
      throw new Error('Invalid mobile number - landline or unreachable');
    } else if (error.code === 20003) {
      throw new Error('Invalid Twilio credentials');
    } else if (error.code === 21606) {
      throw new Error('The "From" phone number is not a valid SMS-capable number');
    }
    
    throw error; // Re-throw so worker can catch it
  }
};

module.exports = sendSMS;