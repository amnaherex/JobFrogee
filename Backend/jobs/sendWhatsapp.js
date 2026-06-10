const twilio = require('twilio');

// Initialize Twilio client
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Send WhatsApp message using Twilio
 * @param {Object} payload - WhatsApp message data
 * @param {string} payload.to - Recipient phone number (E.164 format: +1234567890)
 * @param {string} payload.message - Message content
 * @param {string} payload.mediaUrl - Optional: URL of media to send
 * @throws {Error} If sending fails
 */
const sendWhatsapp = async (payload) => {
  const { to, message, mediaUrl } = payload;
  
  console.log(`📱 Sending WhatsApp to ${to}...`);
  
  try {
    // Validate credentials exist
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      throw new Error('Twilio credentials not found in environment variables');
    }
    
    // Validate phone number format
    if (!to.startsWith('+')) {
      throw new Error('Phone number must be in E.164 format (e.g., +1234567890)');
    }
    
    // Prepare message options
    const messageOptions = {
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
      to: `whatsapp:${to}`,
      body: message
    };
    
    // Add media if provided
    if (mediaUrl) {
      messageOptions.mediaUrl = [mediaUrl];
    }
    
    // Send message via Twilio
    const result = await client.messages.create(messageOptions);
    
    // Success!
    console.log(`✅ WhatsApp sent successfully! SID: ${result.sid}`);
    
    return {
      success: true,
      messageId: result.sid,
      status: result.status,
      sentAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Failed to send WhatsApp:', error.message);
    
    // Handle specific Twilio errors
    if (error.code === 21211) {
      throw new Error('Invalid phone number format');
    } else if (error.code === 21608) {
      throw new Error('Recipient has not joined WhatsApp sandbox');
    } else if (error.code === 20003) {
      throw new Error('Invalid Twilio credentials');
    }
    
    throw error; // Re-throw so worker can catch it
  }
};

module.exports = sendWhatsapp;