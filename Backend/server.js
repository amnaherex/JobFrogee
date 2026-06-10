const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const http = require('http');
const { initWebSocket } = require('./utils/websocket');

const connectDB = require('./db/connection');
const jobRoutes = require('./routes/jobRoutes');
const logRoutes = require('./routes/logsRoutes');
const authRoutes = require('./routes/authRoutes');
const startScheduler = require('./scheduler/scheduler');
const startWorker = require('./worker/worker');

// Initialize Firebase Admin
require('./config/firebase');

const app = express();
const PORT = process.env.PORT || 5000;

/* =========================
   Middleware
========================= */
app.use(cors({
  origin: '*',  // Allow all origins (use specific origin in production)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.use('/reports', express.static(path.join(__dirname, 'reports')));

// Serve static compressed images
app.use('/compressed', express.static(path.join(__dirname, 'compressed')));

/* =========================
   Routes
========================= */
app.use('/api/jobs', jobRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/auth', authRoutes);

/* =========================
   Health Check
========================= */
app.get('/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

/* =========================
   Test Push Notification Page
========================= */
app.get('/test-push', (req, res) => {
  res.sendFile(path.join(__dirname, 'test-push-notification.html'));
});

/* =========================
   Firebase Service Worker
========================= */
app.get('/firebase-messaging-sw.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(__dirname, 'firebase-messaging-sw.js'));
});

/* =========================
   Create HTTP Server
========================= */
const server = http.createServer(app);

/* =========================
   Initialize WebSocket
========================= */
initWebSocket(server);

/* =========================
   Start Everything
========================= */
const startServer = async () => {
  try {
    // 1️⃣ Connect Database
    await connectDB();
    console.log('✅ MongoDB connected');

    // 2️⃣ Start Scheduler (schedules QUEUED → RUNNING)
    startScheduler();
    console.log('📅 Scheduler started (QUEUED → RUNNING)');

    // 3️⃣ Start Workers (executes RUNNING jobs)
    startWorker('worker-1');
    console.log('⚙️ Worker started (concurrency: 3 jobs)');

    // 4️⃣ Start HTTP + WebSocket Server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
