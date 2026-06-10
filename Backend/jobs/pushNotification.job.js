

const admin = require("firebase-admin");

// Initialize Firebase Admin (only once globally)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(require("../firebaseServiceAccount.json")),
  });
}

const sendPushNotification = async ({ token, title, body }) => {
  try {
    const message = {
      notification: { title, body },
      token,
    };

    const response = await admin.messaging().send(message);
    console.log("Push notification sent:", response);

    return { success: true, response };
  } catch (error) {
    console.error(" Push notification failed:", error.message);
    return { success: false, error: error.message };
  }
};

module.exports = sendPushNotification;
