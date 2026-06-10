const pushNotification = require("../jobs/pushNotification.job");

(async () => {
  console.log("🧪 Running Push Notification Job Test...");

  const result = await pushNotification({
    token: "YOUR_DEVICE_FCM_TOKEN_HERE",
    title: "Test Notification",
    body: "Hello! This is a test push notification from JobFroge.",
  });

  console.log("✅ Job Result:", result);
})();
