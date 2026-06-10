# 🔍 Troubleshooting: Jobs Stuck in RUNNING Status

## Problem
SendEmail and GenerateReport jobs are stuck in RUNNING status and never complete.

---

## 🚨 Common Causes & Solutions

### 1. **Worker Not Running**

**Symptom:** Jobs stay in RUNNING but nothing happens
**Check:**
```bash
# Check if worker is started in server.js
cd Backend
grep -n "startWorker" server.js
```

**Fix:** Make sure `server.js` contains:
```javascript
const startWorker = require('./worker/worker');
// ... after MongoDB connection
startWorker('worker-1');
```

---

### 2. **Status Update Failing Silently**

**Symptom:** Job executes successfully but status doesn't update to COMPLETED
**Cause:** The `updateJobStatus()` function might be throwing an error

**Fix:** Check `worker.js` line 72:
```javascript
// Add error handling around status update
try {
  await updateJobStatus(job, JobStatus.COMPLETED);
  console.log(`✅ Status updated to COMPLETED`);
} catch (statusError) {
  console.error(`❌ Failed to update status:`, statusError);
  // Manually set status if state machine fails
  job.status = JobStatus.COMPLETED;
  await job.save();
}
```

---

### 3. **Database Connection Lost During Execution**

**Symptom:** Job starts but connection drops before completion
**Fix:** Add connection monitoring in `db/connection.js`

---

### 4. **Job Handler Throws Error But Not Caught**

**Symptom:** Handler fails but error isn't caught properly
**Check:** Look at your email/report handlers

**Common Issues:**
- Missing environment variables (RESEND_API_KEY)
- File system permissions (for report generation)
- Async/await not properly handled

---

## 🔧 Diagnostic Commands

### Run Diagnostics Script
```bash
cd Backend
node scripts/diagnoseJobs.js
```

This will show you:
- How many jobs are stuck in RUNNING
- How long they've been stuck
- Whether they have a worker assigned
- If they have completedAt but wrong status

---

### Check Backend Logs
```bash
cd Backend/logs
# Check worker logs
type worker.log | findstr "ERROR"

# Check combined logs
type combined.log | findstr "SendEmail GenerateReport"
```

---

### Check MongoDB Directly
```javascript
// In MongoDB Compass or mongosh
db.jobs.find({ 
  type: { $in: ["SendEmail", "GenerateReport"] },
  status: "RUNNING"
}).sort({ updatedAt: -1 })
```

---

## ✅ Quick Fixes

### Fix 1: Reset Stuck Jobs
```bash
cd Backend
node scripts/resetStuckJobs.js
```

This will:
- Find jobs stuck in RUNNING for >5 minutes
- Reset them back to QUEUED
- Clear worker assignment
- They'll be picked up again

---

### Fix 2: Manually Update Status (Emergency)

If you have specific job IDs stuck:
```javascript
// In MongoDB Compass
db.jobs.updateMany(
  { 
    status: "RUNNING",
    completedAt: { $exists: true, $ne: null }
  },
  { 
    $set: { status: "COMPLETED" }
  }
)
```

---

### Fix 3: Add Better Error Handling

Update `Backend/worker/worker.js` around line 60-80:

```javascript
// 3️⃣ Mark completed with extra error handling
try {
  job.completedAt = new Date();
  
  if (result) {
    job.result = result;
  }
  
  await job.save();
  console.log(`💾 [${workerId}] Job saved with completedAt`);
  
  // Try state machine first
  try {
    await updateJobStatus(job, JobStatus.COMPLETED);
  } catch (stateError) {
    console.warn(`⚠️ State machine failed, updating directly`);
    job.status = JobStatus.COMPLETED;
    await job.save();
  }
  
  const executionTime = job.completedAt - job.startedAt;
  console.log(`✅ [${workerId}] Job ${job._id} COMPLETED in ${executionTime}ms`);
  
} catch (saveError) {
  console.error(`❌ Failed to save completion:`, saveError);
  throw saveError; // Let outer catch handle it
}
```

---

## 🐛 Debug Mode

Enable verbose logging in worker:

```javascript
// In worker.js, add at the top
const DEBUG = true;

// Then add debug logs:
if (DEBUG) {
  console.log('📝 Debug: Job before save:', {
    id: job._id,
    status: job.status,
    completedAt: job.completedAt,
    result: job.result
  });
}
```

---

## 📋 Checklist

Before jobs can complete, verify:

- [ ] ✅ Worker is started in `server.js`
- [ ] ✅ MongoDB connection is stable
- [ ] ✅ Environment variables are set (RESEND_API_KEY, etc.)
- [ ] ✅ Job handlers return successfully
- [ ] ✅ No errors in `Backend/logs/worker.log`
- [ ] ✅ `updateJobStatus()` doesn't throw errors
- [ ] ✅ Job model validation passes

---

## 🔍 Real-Time Monitoring

Watch jobs in real-time:
```bash
# Terminal 1: Watch worker logs
cd Backend/logs
powershell -Command "Get-Content worker.log -Wait -Tail 20"

# Terminal 2: Watch MongoDB
# Use MongoDB Compass with auto-refresh

# Terminal 3: Run test job
# Create a job from frontend and watch it complete
```

---

## 📞 Still Stuck?

If jobs are still not completing after trying above fixes:

1. **Check `Backend/logs/error.log`** for uncaught exceptions
2. **Restart your backend server** completely
3. **Run diagnostics**: `node scripts/diagnoseJobs.js`
4. **Check individual handler**:
   ```bash
   # Test email handler directly
   node -e "const sendEmail = require('./jobs/sendEmail'); sendEmail({to: 'test@example.com', subject: 'Test', body: 'Test'}).then(r => console.log('Result:', r)).catch(e => console.error('Error:', e));"
   ```

---

## 📊 Expected Flow

```
1. Job Created → QUEUED
2. Scheduler picks it → RUNNING (scheduledFor check)
3. Worker picks it → RUNNING (with workerId)
4. Handler executes → SUCCESS
5. Status updated → COMPLETED ✅
6. WebSocket broadcast → Frontend updates
```

If stuck at step 5, it's a status update issue!

---

**Run the diagnostic script first, then report what it finds!**
```bash
node scripts/diagnoseJobs.js
```
