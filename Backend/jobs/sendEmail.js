const { Resend } = require('resend');

// Initialize Resend with API key
const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Send email using Resend API
 * @param {Object} payload - Email data
 * @param {string} payload.to - Recipient email
 * @param {string} payload.subject - Email subject
 * @param {string} payload.body - Email body (plain text)
 * @throws {Error} If email fails to send
 */
const sendEmail = async (payload) => {
  const { to, subject, body } = payload;
  
  console.log(`📧 Sending email to ${to}...`);
  
  try {
    // Validate API key exists
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY not found in environment variables');
    }
    
    // Send email via Resend
    const { data, error } = await resend.emails.send({
      from: 'Job Scheduler <onboarding@resend.dev>', // Default Resend sender
      to: to,
      subject: subject,
      text: body, // Plain text email
    });
    
    // Check for errors
    if (error) {
      console.error('❌ Resend API error:', error);
      throw new Error(`Resend error: ${error.message}`);
    }
    
    // Success!
    console.log(`✅ Email sent successfully! ID: ${data.id}`);
    return { success: true, messageId: data.id };
    
  } catch (error) {
    console.error('❌ Failed to send email:', error.message);
    throw error; // Re-throw so worker can catch it
  }
};

module.exports = sendEmail;