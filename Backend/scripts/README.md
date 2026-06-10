# 🛠️ Database Cleanup Scripts

This folder contains utility scripts for managing jobs in the database.

## Scripts

### 1. `cleanupStuckJobs.js` - Reset Stuck RUNNING Jobs

**Purpose:** Resets all jobs stuck in RUNNING status back to QUEUED.

**When to use:**
- Server crashed while jobs were running
- Jobs are stuck in RUNNING status and not completing
- After fixing bugs that caused jobs to hang

**Usage:**
```bash
node scripts/cleanupStuckJobs.js
```

**What it does:**
- Finds all jobs with status = RUNNING
- Resets them to status = QUEUED
- Clears workerId and startedAt fields
- Adds error message explaining the reset

---

### 2. `deleteAllJobs.js` - Delete All Jobs

**Purpose:** Deletes ALL jobs from the database (for cleaning up test data).

**⚠️ WARNING:** This is **permanent** and cannot be undone!

**When to use:**
- Clean up test/development jobs
- Start fresh with empty database
- Remove old completed jobs

**Usage:**
```bash
node scripts/deleteAllJobs.js
```

**Safety:**
- 3-second countdown before deletion
- Shows job count and status breakdown
- Press Ctrl+C to cancel

**What it does:**
- Counts and displays all jobs
- Shows breakdown by status (QUEUED, RUNNING, COMPLETED, FAILED)
- Deletes all jobs after 3-second warning

---

### 3. `deleteTestJobs.js` - Delete Test Jobs Only

**Purpose:** Deletes only test jobs (jobs with @example.com emails).

**When to use:**
- Remove jobs created by test scripts
- Clean up `concurrent@example.com`, `test@example.com`, etc.
- Keep real jobs, delete only test data

**Usage:**
```bash
node scripts/deleteTestJobs.js
```

**What it does:**
- Finds all jobs with `@example.com` in the recipient email
- Shows sample of what will be deleted
- Deletes after 3-second warning
- Keeps all other jobs intact

---

### 4. `checkJobStatus.js` - View Job Status Summary

**Purpose:** Display current job statistics and recent jobs.

**When to use:**
- Check how many jobs are in each status
- View recent job activity
- Diagnose system health

**Usage:**
```bash
node scripts/checkJobStatus.js
```

**What it shows:**
- Count of jobs by status (QUEUED, RUNNING, COMPLETED, FAILED)
- Last 5 jobs with details (ID, type, status, recipient)
- Database connection status

---

### 5. `diagnostics.js` - System Health Check

**Purpose:** Comprehensive system diagnostics and health check.

**When to use:**
- System not working as expected
- Before reporting bugs
- After making configuration changes

**Usage:**
```bash
node scripts/diagnostics.js
```

**What it checks:**
- MongoDB connection
- Job counts by status
- Stuck jobs (RUNNING for > 5 minutes)
- Failed jobs with retry analysis
- Recent activity (last hour)
- System configuration

---

## 🚨 Common Scenarios

### Scenario 1: Jobs Stuck in RUNNING
**Problem:** Frontend shows many jobs stuck in RUNNING status  
**Solution:** Run cleanup script
```bash
node scripts/cleanupStuckJobs.js
```
Then restart your server.

### Scenario 2: Too Many Test Jobs
**Problem:** Frontend shows `concurrent@example.com` and other test emails  
**Solution:** Delete only test jobs
```bash
node scripts/deleteTestJobs.js
```

### Scenario 3: Start Fresh (Delete Everything)
**Problem:** Database filled with old jobs  
**Solution:** Delete all and start fresh
```bash
node scripts/deleteAllJobs.js
```

### Scenario 3: Server Won't Process Jobs
**Problem:** New jobs not being picked up  
**Possible causes:**
1. Scheduler and Worker both picking jobs (conflict)
2. Jobs stuck in RUNNING status
3. Worker not running

**Solution:**
1. Stop server
2. Run cleanup: `node scripts/cleanupStuckJobs.js`
3. Make sure scheduler is disabled in `server.js`
4. Restart server

---

## 💡 Best Practices

1. **Don't run these in production** - They're for development only
2. **Stop your server** before running cleanup scripts
3. **Backup your database** before deleting all jobs
4. **Use cleanup script** instead of manual database edits

---

## 🔧 Troubleshooting

**Script won't connect to database:**
- Check MongoDB is running: `mongod`
- Check `.env` file has correct `MONGO_URI`
- Check connection string format

**Jobs still stuck after cleanup:**
- Make sure server is stopped
- Run cleanup again
- Check worker is actually executing jobs

**Too many jobs being created:**
- Check if you have duplicate API calls
- Look for infinite loops in tests
- Check scheduler isn't running alongside worker
