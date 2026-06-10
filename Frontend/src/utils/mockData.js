/**
 * Mock Data Utility for Development & Testing
 * This file provides sample data to display in the UI when backend is unavailable
 * or for testing purposes. It's completely optional and won't break existing functionality.
 */

// Sample Job Types based on your backend
export const MOCK_JOB_TYPES = [
  "SendEmail",
  "SendWhatsapp",
  "SendSMS",
  "GenerateReport",
  "CompressImage",
  "PushNotification",
  "CleanupLogsJob"
];

// Sample Jobs with various statuses
export const MOCK_JOBS = [
  {
    _id: "mock-job-1",
    type: "SendEmail",
    status: "COMPLETED",
    priority: "high",
    payload: {
      to: "user@example.com",
      subject: "Welcome to JobForge",
      body: "Thank you for signing up!"
    },
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    completedAt: new Date(Date.now() - 3000000).toISOString(),
    userId: "mock-user-1",
    result: { success: true, messageId: "msg_12345" }
  },
  {
    _id: "mock-job-2",
    type: "CompressImage",
    status: "RUNNING",
    priority: "medium",
    payload: {
      imagePath: "/uploads/image-001.jpg",
      quality: 80
    },
    createdAt: new Date(Date.now() - 600000).toISOString(), // 10 min ago
    userId: "mock-user-1",
    progress: 65
  },
  {
    _id: "mock-job-3",
    type: "GenerateReport",
    status: "QUEUED",
    priority: "low",
    payload: {
      reportType: "sales",
      startDate: "2026-01-01",
      endDate: "2026-01-30"
    },
    createdAt: new Date(Date.now() - 300000).toISOString(), // 5 min ago
    userId: "mock-user-1"
  },
  {
    _id: "mock-job-4",
    type: "SendSMS",
    status: "FAILED",
    priority: "high",
    payload: {
      to: "+1234567890",
      message: "Your verification code is 123456"
    },
    createdAt: new Date(Date.now() - 1800000).toISOString(), // 30 min ago
    failedAt: new Date(Date.now() - 1740000).toISOString(),
    userId: "mock-user-1",
    error: "Invalid phone number format"
  },
  {
    _id: "mock-job-5",
    type: "SendWhatsapp",
    status: "COMPLETED",
    priority: "medium",
    payload: {
      to: "+1234567890",
      message: "Hello from JobForge!"
    },
    createdAt: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
    completedAt: new Date(Date.now() - 7100000).toISOString(),
    userId: "mock-user-1",
    result: { success: true, messageId: "whatsapp_67890" }
  },
  {
    _id: "mock-job-6",
    type: "PushNotification",
    status: "COMPLETED",
    priority: "high",
    payload: {
      userId: "user-123",
      title: "New Message",
      body: "You have a new message!"
    },
    createdAt: new Date(Date.now() - 900000).toISOString(), // 15 min ago
    completedAt: new Date(Date.now() - 840000).toISOString(),
    userId: "mock-user-1",
    result: { success: true, delivered: true }
  },
  {
    _id: "mock-job-7",
    type: "CleanupLogsJob",
    status: "RUNNING",
    priority: "low",
    payload: {
      daysToKeep: 30
    },
    createdAt: new Date(Date.now() - 120000).toISOString(), // 2 min ago
    userId: "system",
    progress: 42
  },
  {
    _id: "mock-job-8",
    type: "GenerateReport",
    status: "QUEUED",
    priority: "medium",
    payload: {
      reportType: "analytics",
      format: "xlsx"
    },
    createdAt: new Date(Date.now() - 180000).toISOString(), // 3 min ago
    userId: "mock-user-1"
  }
];

// Sample Stats
export const MOCK_STATS = {
  completed: MOCK_JOBS.filter(j => j.status === "COMPLETED").length,
  running: MOCK_JOBS.filter(j => j.status === "RUNNING").length,
  queued: MOCK_JOBS.filter(j => j.status === "QUEUED").length,
  failed: MOCK_JOBS.filter(j => j.status === "FAILED").length
};

// Sample Logs
export const MOCK_LOGS = [
  {
    _id: "log-1",
    level: "info",
    message: "Job SendEmail completed successfully",
    timestamp: new Date(Date.now() - 3000000).toISOString(),
    jobId: "mock-job-1"
  },
  {
    _id: "log-2",
    level: "info",
    message: "Job CompressImage started processing",
    timestamp: new Date(Date.now() - 600000).toISOString(),
    jobId: "mock-job-2"
  },
  {
    _id: "log-3",
    level: "error",
    message: "Job SendSMS failed: Invalid phone number format",
    timestamp: new Date(Date.now() - 1740000).toISOString(),
    jobId: "mock-job-4"
  },
  {
    _id: "log-4",
    level: "info",
    message: "Job SendWhatsapp completed successfully",
    timestamp: new Date(Date.now() - 7100000).toISOString(),
    jobId: "mock-job-5"
  },
  {
    _id: "log-5",
    level: "info",
    message: "Job PushNotification delivered to device",
    timestamp: new Date(Date.now() - 840000).toISOString(),
    jobId: "mock-job-6"
  }
];

// Sample Users
export const MOCK_USERS = [
  {
    uid: "mock-user-1",
    email: "admin@jobforge.com",
    role: "admin",
    displayName: "Admin User",
    createdAt: new Date(Date.now() - 86400000 * 30).toISOString() // 30 days ago
  },
  {
    uid: "mock-user-2",
    email: "user@jobforge.com",
    role: "user",
    displayName: "Regular User",
    createdAt: new Date(Date.now() - 86400000 * 15).toISOString() // 15 days ago
  },
  {
    uid: "mock-user-3",
    email: "viewer@jobforge.com",
    role: "viewer",
    displayName: "Viewer User",
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString() // 7 days ago
  }
];

// Chart data generator for dashboard
export const generateMockChartData = (days = 7) => {
  const labels = [];
  const completedData = [];
  const failedData = [];
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    
    // Generate random data that looks realistic
    completedData.push(Math.floor(Math.random() * 50) + 20); // 20-70 completed jobs
    failedData.push(Math.floor(Math.random() * 10)); // 0-10 failed jobs
  }
  
  return {
    labels,
    datasets: [
      {
        label: 'Completed Jobs',
        data: completedData,
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'Failed Jobs',
        data: failedData,
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };
};

// Helper function to check if backend is available
export const isBackendAvailable = async () => {
  try {
    const response = await fetch('http://localhost:5000/health', { 
      method: 'GET',
      timeout: 3000 
    });
    return response.ok;
  } catch {
    return false;
  }
};

// Export a function that returns either real data or mock data
export const getDataWithFallback = async (fetchFunction, mockData) => {
  try {
    const data = await fetchFunction();
    return { data, isMock: false };
  } catch (error) {
    console.warn('⚠️ Backend unavailable, using mock data:', error.message);
    return { data: mockData, isMock: true };
  }
};
