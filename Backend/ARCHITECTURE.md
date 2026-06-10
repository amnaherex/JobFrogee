# Job Scheduler System Architecture

## 🏗️ System Overview

This is a distributed job scheduling and execution system with clear separation of concerns between **scheduling** and **execution**.

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   API       │────▶│  SCHEDULER  │────▶│   WORKER    │
│ (Create Job)│     │ (Schedule)  │     │ (Execute)   │
└─────────────┘     └─────────────┘     └─────────────┘
      │                    │                    │
      │                    │                    │
      ▼                    ▼                    ▼
┌──────────────────────────────────────────────────────┐
│                    MongoDB                            │
│  QUEUED ────▶ RUNNING ────▶ COMPLETED/FAILED        │
└──────────────────────────────────────────────────────┘
```

---

## 📦 Component Responsibilities

### 1️⃣ **API Server** (`server.js` + `routes/`)
**Responsibility:** Accept job creation requests

- Receives POST requests to create jobs
- Validates job payload
- Stores job in MongoDB with status: `QUEUED`
- Returns job ID to client

**Does NOT:** Schedule or execute jobs

---

### 2️⃣ **Scheduler** (`scheduler/scheduler.js`)
**Responsibility:** Mark jobs as ready for execution

- **Runs every 5 seconds** (configurable via `SCHEDULER_INTERVAL`)
- Finds `QUEUED` jobs where:
  - `scheduledFor` time has arrived (or is null for immediate jobs)
  - `nextRetryAt` time has arrived (for retries, or is null)
- **Updates status: `QUEUED → RUNNING`** (makes jobs available for workers)
- Processes up to 10 jobs per tick to avoid overwhelming workers

**Does NOT:** Execute job logic - only marks jobs as ready

**Key Function:**
```javascript
scheduleReadyJobs() {
  // Find QUEUED jobs whose time has come
  // Mark them as RUNNING
  // Workers will pick them up
}
```

---

### 3️⃣ **Worker** (`worker/worker.js`)
**Responsibility:** Execute jobs

- **Runs every 3 seconds** (configurable via `WORKER_INTERVAL`)
- **Concurrency:** 3 jobs simultaneously (configurable via `CONCURRENT_JOBS`)
- Finds `RUNNING` jobs that are not assigned to any worker
- **Atomically claims job** using `findOneAndUpdate`
- Executes job handler from `jobRegistry`
- Updates status: `RUNNING → COMPLETED` (or `FAILED`)
- Tracks execution time (`startedAt`, `completedAt`)
- Broadcasts updates via WebSocket

**Does NOT:** Schedule jobs - only executes what's already marked RUNNING

**Key Function:**
```javascript
executeJob(workerId) {
  // Pick RUNNING job atomically
  // Execute handler
  // Mark COMPLETED or FAILED
}
```

---

## 🔄 Job Lifecycle

```
1. API receives job creation request
   └─▶ Status: QUEUED
   
2. Scheduler checks if job is ready (time arrived)
   └─▶ Status: QUEUED → RUNNING
   
3. Worker picks RUNNING job
   └─▶ Executes handler
   
4. Job completes successfully
   └─▶ Status: RUNNING → COMPLETED
   
   OR
   
4. Job fails
   └─▶ Status: RUNNING → FAILED
   └─▶ RetryHandler checks if retries available
       ├─▶ Yes: Status: FAILED → QUEUED (with nextRetryAt set)
       └─▶ No: Stays FAILED
```

---

## ⚡ Why This Architecture?

### **Problem with Previous Design:**
- Both Scheduler and Worker were picking from `QUEUED` status
- Race conditions: same job picked by both
- Jobs stuck in `RUNNING` status forever

### **Solution:**
1. **Scheduler** only marks jobs as ready (`QUEUED → RUNNING`)
2. **Worker** only executes ready jobs (`RUNNING → COMPLETED/FAILED`)
3. No overlap in responsibilities = **No conflicts**

### **Benefits:**
✅ Clear separation of concerns  
✅ No race conditions  
✅ Easy to scale (add more workers)  
✅ Scheduler can batch-schedule multiple jobs  
✅ Workers can process concurrently  

---

## 🔐 Concurrency & Atomicity

### **Scheduler:**
Uses `updateJobStatus()` which internally uses atomic operations:
```javascript
// From stateMachine.js
const updatedJob = await Job.findByIdAndUpdate(
  job._id,
  { status: newStatus, updatedAt: Date.now() },
  { new: true }
);
```

### **Worker:**
Uses atomic `findOneAndUpdate` to claim jobs:
```javascript
const job = await Job.findOneAndUpdate(
  { 
    status: JobStatus.RUNNING,
    $or: [
      { workerId: null },
      { workerId: { $exists: false } }
    ]
  },
  { 
    workerId: workerId,
    startedAt: new Date()
  },
  { new: true }
);
```

**This ensures:**
- Only ONE worker can claim a job
- No duplicate processing
- No stuck jobs

---

## 📊 Priority & Scheduling Logic

### **Priority System:**
- Range: 0-10 (default: 0)
- Higher number = higher priority
- Jobs sorted by: `priority (DESC) → updatedAt (ASC)`

### **Delayed Jobs:**
- Set `scheduledFor` field when creating job
- Scheduler will only mark as RUNNING when time arrives

### **Retry Logic:**
- Exponential backoff: 2^n minutes (2, 4, 8, 16...)
- Set `nextRetryAt` when job fails
- Scheduler respects `nextRetryAt` - won't schedule before that time

---

## 🚀 Scaling Strategy

### **Horizontal Scaling:**
Add more workers to process more jobs concurrently:

```javascript
// In server.js
startWorker('worker-1');
startWorker('worker-2');
startWorker('worker-3');
```

Each worker can handle 3 concurrent jobs (9 total in this example).

### **Scheduler:**
- Only run ONE scheduler instance
- Scheduler is lightweight (just updates status)
- If needed, increase batch size from 10 to higher

---

## 🛠️ Configuration

### **Scheduler:**
```javascript
const SCHEDULER_INTERVAL = 5000;  // Check every 5 seconds
const BATCH_SIZE = 10;            // Schedule max 10 jobs per tick
```

### **Worker:**
```javascript
const WORKER_INTERVAL = 3000;     // Check every 3 seconds
const CONCURRENT_JOBS = 3;        // Process 3 jobs simultaneously
```

---

## 📝 Logging & Monitoring

### **Scheduler Logs:**
- "No ready jobs found" - No jobs ready to schedule
- "Scheduled X jobs for execution" - Marked jobs as RUNNING
- Each scheduled job logged with ID, type, priority

### **Worker Logs:**
- "Picked job X | Type: Y | Priority: Z" - Claimed job
- "Executing handler for X..." - Starting execution
- "Handler completed successfully" - Success
- "Job X COMPLETED in Yms" - Done with timing
- "ERROR: ..." - Failure details

---

## 🔧 Troubleshooting

### **Jobs stuck in QUEUED:**
- Check if scheduler is running: `grep "Scheduler starting" logs/combined.log`
- Check if `scheduledFor` or `nextRetryAt` is in the future

### **Jobs stuck in RUNNING:**
- Worker might have crashed mid-execution
- Run cleanup script: `node scripts/cleanupStuckJobs.js`

### **No jobs being processed:**
- Check both scheduler and worker are running
- Check MongoDB connection: `node scripts/diagnostics.js`
- Verify job handlers exist in `jobRegistry.js`

---

## 📚 Related Files

- **State Machine:** `utils/stateMachine.js` - Enforces valid status transitions
- **Retry Handler:** `utils/retryHandler.js` - Exponential backoff logic
- **Job Registry:** `jobs/jobRegistry.js` - Maps job types to handlers
- **WebSocket:** `utils/websocket.js` - Real-time frontend updates
- **Cleanup Scripts:** `scripts/` - Maintenance tools

---

## 🎯 Summary

**Scheduler:** QUEUED → RUNNING (when ready)  
**Worker:** RUNNING → COMPLETED/FAILED (execute)  
**Result:** Clean separation, no conflicts, scalable architecture
