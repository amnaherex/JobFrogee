# 📚 Job Scheduler System - Complete Documentation

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Installation & Setup](#installation--setup)
4. [API Reference](#api-reference)
5. [Frontend Guide](#frontend-guide)
6. [Database Schema](#database-schema)
7. [Job Lifecycle](#job-lifecycle)
8. [Features](#features)
9. [Configuration](#configuration)
10. [Troubleshooting](#troubleshooting)
11. [Security](#security)
12. [Future Enhancements](#future-enhancements)

---

## System Overview

### What is Job Scheduler System?

A **distributed job scheduling and monitoring system** that accepts background jobs, schedules their execution, tracks progress, retries failures, and provides a real-time monitoring dashboard.

### Key Capabilities

- ✅ **Job Queue Management** - Accept and queue jobs for processing
- ✅ **Smart Scheduling** - Priority-based and time-based scheduling
- ✅ **Concurrent Processing** - Multiple jobs processed simultaneously
- ✅ **Automatic Retries** - Exponential backoff retry strategy
- ✅ **Real-time Monitoring** - WebSocket-powered live dashboard
- ✅ **Job Cancellation** - Cancel queued or running jobs
- ✅ **Failure Handling** - Comprehensive error tracking and logging
- ✅ **State Management** - Enforced job state transitions

### Technology Stack

**Backend:**
- Node.js + Express.js
- MongoDB + Mongoose
- WebSocket (ws)
- Resend API (for emails)

**Frontend:**
- Vanilla HTML/CSS/JavaScript
- WebSocket client
- Real-time updates

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT (Frontend)                        │
│  - Job Creation Form                                        │
│  - Real-time Dashboard                                      │
│  - WebSocket Client                                         │
└────────────────┬────────────────────────────────────────────┘
                 │
                 │ HTTP/WebSocket
                 │
┌────────────────▼────────────────────────────────────────────┐
│                    API SERVER (Express)                      │
│  - Job Routes (POST, GET, DELETE)                          │
│  - WebSocket Server                                         │
│  - CORS Configuration                                       │
└────────────────┬────────────────────────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
        ▼                 ▼
┌──────────────┐   ┌──────────────┐
│  SCHEDULER   │   │   WORKER     │
│  (Marks      │   │  (Executes   │
│   Ready)     │   │   Jobs)      │
└──────┬───────┘   └──────┬───────┘
       │                  │
       │                  │
       └────────┬─────────┘
                │
                ▼
        ┌──────────────┐
        │   MongoDB    │
        │  (Job Store) │
        └──────────────┘
```

### Component Responsibilities

#### **1. API Server** (`server.js`)
- Accept job creation requests
- Serve job data via REST API
- Handle WebSocket connections
- Validate incoming requests

#### **2. Scheduler** (`scheduler/scheduler.js`)
**Role:** Mark jobs as ready for execution
- Runs every 5 seconds
- Finds QUEUED jobs where:
  - `scheduledFor` time has arrived (or null)
  - `nextRetryAt` time has arrived (or null)
- Updates status: `QUEUED → RUNNING`
- Does NOT execute jobs

#### **3. Worker** (`worker/worker.js`)
**Role:** Execute job handlers
- Runs every 3 seconds
- Processes 3 jobs concurrently
- Picks RUNNING jobs atomically
- Executes job handlers
- Updates status: `RUNNING → COMPLETED/FAILED`
- Does NOT schedule jobs

#### **4. Database** (`db/`)
- MongoDB for job persistence
- Mongoose for schema validation
- Atomic operations to prevent race conditions

#### **5. Job Handlers** (`jobs/`)
- `sendEmail.js` - Email sending logic
- `jobRegistry.js` - Maps job types to handlers

#### **6. Utilities** (`utils/`)
- `logger.js` - Centralized logging
- `stateMachine.js` - Enforces valid state transitions
- `retryHandler.js` - Exponential backoff retry logic
- `websocket.js` - Real-time event broadcasting

---

## Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account OR local MongoDB
- Resend API key (for email sending)

### Step 1: Clone Repository

```bash
git clone https://github.com/asra-shahbaz123/JobFroge.git
cd JobFroge/Backend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Environment Configuration

Create `.env` file in `Backend/` directory:

```env
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/jobForge?retryWrites=true&w=majority
RESEND_API_KEY=re_YourAPIKey
```

### Step 4: Start Backend Server

```bash
npm start
```

Server starts on: `http://localhost:5000`

### Step 5: Open Frontend

Open `Frontend/index.html` in browser or use Live Server.

---

## API Reference

### Base URL
```
http://localhost:5000/api/jobs
```

---

### **1. Create Job**

**Endpoint:** `POST /api/jobs`

**Request Body:**
```json
{
  "to": "recipient@example.com",
  "subject": "Email Subject",
  "body": "Email body content",
  "priority": 5,                    // Optional: 0-10 (default: 0)
  "scheduledFor": "2026-01-22T10:00:00"  // Optional: ISO8601 date
}
```

**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "jobId": "677f1234567890abcdef1234",
    "status": "QUEUED",
    "createdAt": "2026-01-21T10:30:00.000Z"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": "Missing required fields: to, subject, body"
}
```

---

### **2. Get All Jobs**

**Endpoint:** `GET /api/jobs`

**Success Response (200):**
```json
{
  "success": true,
  "count": 25,
  "data": [
    {
      "_id": "677f1234567890abcdef1234",
      "type": "SendEmail",
      "payload": {
        "to": "user@example.com",
        "subject": "Test",
        "body": "Test email"
      },
      "status": "COMPLETED",
      "priority": 5,
      "scheduledFor": null,
      "retryCount": 0,
      "maxRetries": 2,
      "error": null,
      "createdAt": "2026-01-21T10:30:00.000Z",
      "updatedAt": "2026-01-21T10:30:05.000Z",
      "startedAt": "2026-01-21T10:30:03.000Z",
      "completedAt": "2026-01-21T10:30:05.000Z",
      "workerId": "worker-1",
      "isCancelled": false,
      "cancelledAt": null
    }
  ]
}
```

---

### **3. Get Job by ID**

**Endpoint:** `GET /api/jobs/:id`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "677f1234567890abcdef1234",
    "type": "SendEmail",
    "status": "COMPLETED",
    // ... full job details
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "error": "Job not found"
}
```

---

### **4. Cancel Job**

**Endpoint:** `DELETE /api/jobs/:id`

**Request Body (Optional):**
```json
{
  "reason": "No longer needed"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Job cancelled successfully",
  "data": {
    "jobId": "677f1234567890abcdef1234",
    "status": "FAILED",
    "isCancelled": true,
    "cancelledAt": "2026-01-21T10:35:00.000Z"
  }
}
```

**Error Responses:**

**400 - Cannot Cancel:**
```json
{
  "success": false,
  "error": "Cannot cancel completed jobs"
}
```

**400 - Already Cancelled:**
```json
{
  "success": false,
  "error": "Job is already cancelled"
}
```

---

### **5. Retry Failed Job**

**Endpoint:** `POST /api/jobs/:id/retry`

**Success Response (200):**
```json
{
  "success": true,
  "message": "Job reset and requeued",
  "data": {
    // Full job object with reset retry count
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": "Can only retry FAILED jobs"
}
```

---

## Frontend Guide

### Dashboard Features

#### **1. Job Statistics Cards**
- **Queued** - Jobs waiting to run (yellow)
- **Running** - Jobs currently executing (blue)
- **Completed** - Successfully finished jobs (green)
- **Failed** - Jobs that failed (red)

#### **2. Connection Status Indicator**
- 🟢 **Connected** - WebSocket active, real-time updates
- 🟡 **Connecting** - Attempting to connect
- 🔴 **Disconnected** - Polling mode (updates every 5 seconds)

#### **3. Jobs Table**

**Columns:**
- **Job ID** - Truncated MongoDB ObjectId
- **Recipient** - Email recipient
- **Subject** - Email subject line
- **Priority** - Color-coded (0-10)
  - 🔴 Red (8-10): Urgent
  - 🟠 Orange (5-7): High
  - 🔵 Blue (3-4): Medium
  - ⚪ Gray (0-2): Normal
- **Status** - QUEUED/RUNNING/COMPLETED/FAILED
- **Scheduled** - When job will run (or "Immediate")
- **Retries** - Current/Max retry attempts
- **Error** - Error message if failed
- **Created** - Job creation timestamp
- **Actions** - Cancel button (if eligible)

#### **4. Create Job Modal**

**Fields:**
- **Recipient Email** (Required) - HTML5 email validation
- **Subject** (Required) - Email subject
- **Body** (Required) - Email message content
- **Priority** (Optional) - 0-10 slider (default: 0)
- **Schedule For** (Optional) - DateTime picker for delayed execution

---

## Database Schema

### Job Model

```javascript
{
  // Job Identity
  _id: ObjectId,
  type: String,              // 'SendEmail', 'SendSMS', etc.
  
  // Job Data
  payload: {
    to: String,              // Email recipient
    subject: String,         // Email subject
    body: String             // Email body
  },
  
  // Lifecycle
  status: String,            // QUEUED, RUNNING, COMPLETED, FAILED
  createdAt: Date,           // Job submission time
  updatedAt: Date,           // Last modification time
  startedAt: Date,           // Execution start time
  completedAt: Date,         // Execution completion time
  
  // Scheduling
  priority: Number,          // 0-10 (0=normal, 10=urgent)
  scheduledFor: Date,        // When to run (null=immediate)
  
  // Retry Logic
  retryCount: Number,        // Current retry attempt
  maxRetries: Number,        // Maximum retry attempts (default: 2)
  nextRetryAt: Date,         // When next retry should happen
  
  // Failure Handling
  error: String,             // Error message if failed
  
  // Worker Tracking
  workerId: String,          // Which worker processed this
  
  // Cancellation
  isCancelled: Boolean,      // Whether job was cancelled
  cancelledAt: Date,         // When job was cancelled
  cancelledBy: String,       // Who cancelled it (for future auth)
  cancellationReason: String // Why it was cancelled
}
```

### Indexes

```javascript
// Priority-based scheduling
{ priority: -1, createdAt: 1 }

// Status filtering
{ status: 1 }

// Worker assignment
{ workerId: 1, status: 1 }
```

---

## Job Lifecycle

### State Diagram

```
┌──────────┐
│ QUEUED   │ ◄─── Job Created
└────┬─────┘
     │
     │ Scheduler marks ready
     ▼
┌──────────┐
│ RUNNING  │ ◄─── Worker picks up
└────┬─────┘
     │
     ├─── Success ───► COMPLETED ✅
     │
     └─── Failure ───► FAILED ❌
                        │
                        ├─── Retries available ──► QUEUED (with nextRetryAt)
                        │
                        └─── Max retries reached ──► Stays FAILED
```

### Valid State Transitions

| From | To | Trigger |
|------|-----|---------|
| QUEUED | RUNNING | Scheduler marks ready |
| RUNNING | COMPLETED | Job succeeds |
| RUNNING | FAILED | Job fails |
| FAILED | QUEUED | Retry available |
| QUEUED | FAILED | Job cancelled |
| RUNNING | FAILED | Job cancelled |

### Invalid Transitions (Blocked)

- ❌ COMPLETED → QUEUED (can't requeue completed jobs)
- ❌ COMPLETED → RUNNING (can't re-run completed jobs)
- ❌ RUNNING → QUEUED (must complete or fail first)

---

## Features

### 1. Priority-Based Scheduling

Jobs are sorted by:
1. **Priority** (descending: 10 → 0)
2. **Next Retry Time** (ascending: soonest first)
3. **Scheduled Time** (ascending: soonest first)
4. **Creation Time** (ascending: oldest first)

**Example:**
```
Priority 10, Created 10:00 → Runs first
Priority 5,  Created 09:00 → Runs second
Priority 0,  Created 08:00 → Runs third
```

### 2. Delayed Job Execution

Schedule jobs for future execution:

```javascript
{
  "scheduledFor": "2026-01-22T15:00:00"
}
```

Job stays in QUEUED until scheduled time arrives.

### 3. Exponential Backoff Retry

Failed jobs retry with increasing delays:

| Attempt | Delay |
|---------|-------|
| 1st retry | 2 minutes |
| 2nd retry | 4 minutes |
| 3rd retry | 8 minutes |
| 4th retry | 16 minutes |

Formula: `2^retryCount` minutes

### 4. Concurrent Processing

Worker processes **3 jobs simultaneously** using Promise.all():

```javascript
const CONCURRENT_JOBS = 3;
```

Adjust this value to increase/decrease throughput.

### 5. Real-time Updates

WebSocket broadcasts events:
- `job:created` - New job added
- `job:updated` - Job status changed
- `job:cancelled` - Job cancelled

Frontend receives instant updates without polling.

### 6. Job Cancellation

Cancel jobs that are:
- ✅ QUEUED
- ✅ RUNNING
- ✅ FAILED

Cannot cancel:
- ❌ COMPLETED jobs
- ❌ Already cancelled jobs

---

## Configuration

### Backend Configuration

**File:** `Backend/server.js`

```javascript
const PORT = 5000;                    // API server port
const SCHEDULER_INTERVAL = 5000;      // Scheduler runs every 5s
const WORKER_INTERVAL = 3000;         // Worker checks every 3s
const CONCURRENT_JOBS = 3;            // Jobs processed simultaneously
```

### CORS Configuration

```javascript
app.use(cors({
  origin: '*',                        // Allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

**Production:** Change `origin: '*'` to specific domain.

### MongoDB Connection

```javascript
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});
```

### Retry Configuration

**File:** `Backend/db/JobModel.js`

```javascript
maxRetries: {
  type: Number,
  default: 2                          // Change default retry count
}
```

---

## Troubleshooting

### Issue: Jobs Stuck in RUNNING

**Cause:** Server crashed while jobs were executing.

**Solution:**
```bash
node Backend/scripts/cleanupStuckJobs.js
```

This resets RUNNING jobs to QUEUED.

---

### Issue: WebSocket Connection Failed

**Symptoms:** Yellow "Connecting..." status indicator

**Causes:**
1. Backend server not running
2. Port mismatch
3. Firewall blocking WebSocket

**Solution:**
1. Check backend is running on port 5000
2. Verify `WS_URL` in frontend: `ws://localhost:5000`
3. Check browser console for errors

---

### Issue: Jobs Not Executing

**Possible Causes:**

1. **Scheduler not running**
   - Check logs: `grep "Scheduler started" logs/combined.log`
   
2. **Worker not running**
   - Check logs: `grep "Worker started" logs/combined.log`

3. **Job scheduled for future**
   - Check `scheduledFor` field

4. **Job has future retry time**
   - Check `nextRetryAt` field

**Solution:**
```bash
node Backend/scripts/diagnostics.js
```

---

### Issue: Email Sending Fails

**Error:** "403 Forbidden" from Resend

**Cause:** Free tier only allows sending to verified email address.

**Solution:**
1. Go to resend.com/domains
2. Add and verify your domain
3. Update `from` address in `sendEmail.js`

OR

Test with your own verified email address.

---

### Issue: Cannot Cancel Jobs

**Error:** "Failed to cancel job"

**Cause:** CORS not allowing DELETE method

**Solution:** Already fixed - CORS now allows DELETE.

---

## Security

### Current Security Status: ⚠️ DEVELOPMENT MODE

#### What's Implemented:
- ✅ Email format validation
- ✅ Priority range validation (0-10)
- ✅ CORS configuration
- ✅ Input sanitization (basic)

#### What's Missing: ❌

1. **No Authentication**
   - Anyone can create jobs
   - Anyone can cancel jobs
   - Anyone can view all jobs

2. **No Authorization**
   - No user ownership of jobs
   - No permission checks
   - No admin roles

3. **No Rate Limiting**
   - API can be spammed
   - No throttling

4. **No API Keys**
   - Endpoints are public
   - No access control

### Security Roadmap (Future)

#### Phase 1: Authentication
```javascript
// Add JWT-based authentication
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/logout
```

#### Phase 2: Authorization
```javascript
// Add userId to jobs
{
  userId: "user123",
  submittedBy: "user@example.com"
}

// Protect endpoints
router.delete('/:id', authMiddleware, async (req, res) => {
  // Check if req.user.id === job.userId
});
```

#### Phase 3: Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100                    // 100 requests per window
});

app.use('/api/', limiter);
```

---

## Future Enhancements

### Planned Features

#### 1. Multiple Job Types
- ✅ SendEmail (implemented)
- ⏳ SendSMS
- ⏳ ProcessFile
- ⏳ GenerateReport
- ⏳ WebhookCall

#### 2. Job Dependencies
```javascript
{
  "dependencies": ["job-id-1", "job-id-2"]  // Run after these complete
}
```

#### 3. Job Chains
```javascript
{
  "onSuccess": "next-job-id",   // Run if this succeeds
  "onFailure": "error-job-id"   // Run if this fails
}
```

#### 4. Cron Jobs
```javascript
{
  "schedule": "0 9 * * *"  // Run daily at 9 AM
}
```

#### 5. Worker Health Monitoring
- Worker heartbeats
- Dead worker detection
- Auto-restart failed workers

#### 6. Job Templates
- Predefined job configurations
- Quick job creation from templates

#### 7. Batch Operations
- Cancel multiple jobs
- Retry multiple jobs
- Bulk job creation

#### 8. Advanced Dashboard
- Job execution timeline
- Performance metrics
- Failure rate charts
- Worker utilization graphs

#### 9. Webhook Notifications
```javascript
{
  "webhook": "https://example.com/notify",
  "notifyOn": ["completed", "failed"]
}
```

#### 10. Job Archives
- Archive old completed jobs
- Separate hot/cold storage
- Job history retention policy

---

## Maintenance Scripts

### Location: `Backend/scripts/`

#### 1. Cleanup Stuck Jobs
```bash
node scripts/cleanupStuckJobs.js
```
Resets RUNNING jobs to QUEUED.

#### 2. Check Job Status
```bash
node scripts/checkJobStatus.js
```
Shows job count by status and recent jobs.

#### 3. Delete All Jobs
```bash
node scripts/deleteAllJobs.js
```
⚠️ Deletes all jobs (3-second warning).

#### 4. Delete Test Jobs
```bash
node scripts/deleteTestJobs.js
```
Deletes only jobs with @example.com emails.

#### 5. System Diagnostics
```bash
node scripts/diagnostics.js
```
Comprehensive health check of entire system.

---

## Development Workflow

### Adding a New Job Type

**Step 1:** Create handler in `Backend/jobs/`

```javascript
// Backend/jobs/sendSMS.js
const sendSMS = async (payload) => {
  const { to, message } = payload;
  
  // SMS sending logic here
  console.log(`Sending SMS to ${to}: ${message}`);
};

module.exports = sendSMS;
```

**Step 2:** Register in job registry

```javascript
// Backend/jobs/jobRegistry.js
const sendEmail = require('./sendEmail');
const sendSMS = require('./sendSMS');

const jobRegistry = {
  'SendEmail': sendEmail,
  'SendSMS': sendSMS      // Add new type
};
```

**Step 3:** Update frontend to support new type

```html
<!-- Add job type selector -->
<select id="job-type">
  <option value="SendEmail">Send Email</option>
  <option value="SendSMS">Send SMS</option>
</select>
```

---

## Performance Optimization

### Current Performance

- **Scheduler:** Checks jobs every 5 seconds
- **Worker:** Processes 3 jobs concurrently
- **Throughput:** ~36 jobs/minute (assuming 5s per job)

### Scaling Strategies

#### Horizontal Scaling (Add More Workers)

```javascript
// In server.js
startWorker('worker-1');
startWorker('worker-2');
startWorker('worker-3');
```

3 workers × 3 concurrent = **9 jobs simultaneously**

#### Vertical Scaling (Increase Concurrency)

```javascript
// In worker.js
const CONCURRENT_JOBS = 5;  // Increase from 3 to 5
```

#### Optimize Intervals

```javascript
// More frequent checks
const SCHEDULER_INTERVAL = 2000;  // 2 seconds
const WORKER_INTERVAL = 1000;     // 1 second
```

---

## Logging

### Log Files

**Location:** `Backend/logs/`

- `combined.log` - All logs
- `error.log` - Errors only
- `scheduler.log` - Scheduler activity
- `worker.log` - Worker activity

### Log Levels

- `info` - General information
- `warn` - Warnings (non-critical)
- `error` - Errors (critical)

### Example Log Entry

```
2026-01-21 10:30:00 [INFO] ✅ New job created: 677f1234567890abcdef1234
2026-01-21 10:30:03 [INFO] ⚙️ [worker-1] Picked job 677f123... | Priority: 5
2026-01-21 10:30:05 [INFO] ✅ [worker-1] Job 677f123... COMPLETED in 2000ms
```

---

## Testing

### Manual Testing

1. **Create immediate job** - Should execute within seconds
2. **Create scheduled job** - Should wait until scheduled time
3. **Create high priority job** - Should execute before lower priority
4. **Trigger failure** - Send to unverified email, check retries
5. **Cancel job** - Should mark as cancelled and not execute

### Test Files

**Location:** `Backend/tests/`

Run individual tests:
```bash
node tests/testEmail.js
node tests/testPriority.js
node tests/testRetryLogic.js
node tests/testScheduler.js
node tests/testWorker.js
```

---

## Deployment

### Production Checklist

- [ ] Update CORS origin to production domain
- [ ] Add authentication/authorization
- [ ] Set up rate limiting
- [ ] Configure production MongoDB
- [ ] Add HTTPS/SSL
- [ ] Set up monitoring/alerting
- [ ] Configure log rotation
- [ ] Add environment-specific configs
- [ ] Set up CI/CD pipeline
- [ ] Add health check endpoints
- [ ] Configure auto-scaling
- [ ] Set up backup strategy

---

## Support & Contributing

### Getting Help

- Check [Troubleshooting](#troubleshooting) section
- Run diagnostics: `node scripts/diagnostics.js`
- Check logs in `Backend/logs/`
- Review [ARCHITECTURE.md](./Backend/ARCHITECTURE.md)

### Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

---

## License

This project is for educational/portfolio purposes.

---

## Changelog

### v1.0.0 (2026-01-21)
- ✅ Initial release
- ✅ Job queue with scheduler and worker
- ✅ Priority-based scheduling
- ✅ Delayed job execution
- ✅ Exponential backoff retry
- ✅ Real-time WebSocket updates
- ✅ Job cancellation
- ✅ Frontend dashboard
- ✅ MongoDB persistence
- ✅ Email job type

---

**Last Updated:** January 21, 2026  
**Version:** 1.0.0  
**Author:** Asra Shahbaz  
**Repository:** [JobFroge](https://github.com/asra-shahbaz123/JobFroge)
