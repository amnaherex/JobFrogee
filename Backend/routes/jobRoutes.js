const express = require('express');
const router = express.Router();
const fs = require('fs');
const { Job, JobStatus } = require('../db/JobModel');
const { broadcast } = require('../utils/websocket');
const { authenticate, authorize, checkOwnership } = require('../middleware/auth');

/**
 * POST /api/jobs
 * Create a new job (authenticated users only)
 */
router.post('/', authenticate, authorize('user', 'admin'), async (req, res) => {
  try {
    const { type, payload, priority, scheduledFor } = req.body;

    // Validate job type
    if (!type) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: type'
      });
    }

    // Validate payload
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid payload'
      });
    }

    // Type-specific validation (your existing code)
    if (type === 'SendEmail') {
      const { to, subject, body } = payload;
      
      if (!to || !subject || !body) {
        return res.status(400).json({
          success: false,
          error: 'SendEmail requires: to, subject, body'
        });
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(to)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid email address'
        });
      }
    } else if (type === 'GenerateReport') {
      const { reportType, format } = payload;
      
      if (!reportType || !format) {
        return res.status(400).json({
          success: false,
          error: 'GenerateReport requires: reportType, format'
        });
      }
      
      const validReportTypes = ['sales', 'analytics', 'user-activity'];
      if (!validReportTypes.includes(reportType)) {
        return res.status(400).json({
          success: false,
          error: `Invalid reportType. Must be one of: ${validReportTypes.join(', ')}`
        });
      }
      
      const validFormats = ['pdf', 'csv', 'excel'];
      if (!validFormats.includes(format)) {
        return res.status(400).json({
          success: false,
          error: `Invalid format. Must be one of: ${validFormats.join(', ')}`
        });
      }
    }

    // Create new job with user info
    const job = new Job({
      type: type,
      payload: payload,
      priority: priority || 0,
      status: JobStatus.QUEUED,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      userId: req.user._id,           // NEW: Attach user ID
      createdBy: req.user.email        // NEW: Attach user email
    });

    // Save to database
    await job.save();

    console.log(`✅ New job created by ${req.user.email}: ${job._id}`);

    // Broadcast job creation to WebSocket clients
    broadcast('job:created', {
      jobId: job._id,
      type: job.type,
      status: job.status,
      createdAt: job.createdAt,
      createdBy: job.createdBy  // NEW: Include creator
    });

    // Return success response
    res.status(201).json({
      success: true,
      data: {
        jobId: job._id,
        status: job.status,
        createdAt: job.createdAt
      }
    });

  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create job'
    });
  }
});

/**
 * GET /api/jobs/types
 * Get all available job types from the job registry
 * Accessible to all authenticated users
 */
router.get('/types', authenticate, async (req, res) => {
  try {
    const jobRegistry = require('../jobs/jobRegistry');
    
    // Get all job types with their metadata
    const jobTypes = Object.keys(jobRegistry).map(type => ({
      type: type,
      handler: typeof jobRegistry[type] === 'function' ? 'Function' : 'Module'
    }));
    
    res.json({
      success: true,
      count: jobTypes.length,
      data: jobTypes.map(jt => jt.type) // Return just the type names
    });
    
  } catch (error) {
    console.error('Error fetching job types:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch job types'
    });
  }
});

/**
 * GET /api/jobs
 * Get all jobs (filtered by role, exclude deleted jobs)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    let query = { isDeleted: false };  // Exclude deleted jobs
    
    // Role-based filtering
    if (req.user.role === 'user') {
      // Users see only their own jobs
      query.userId = req.user._id;
    }
    // admin and viewer see all jobs (non-deleted)
    
    const jobs = await Job.find(query)
      .sort({ createdAt: -1 }) // newest first
      .select('-__v');

    res.json({
      success: true,
      count: jobs.length,
      data: jobs
    });

  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch jobs'
    });
  }
});

/**
 * GET /api/jobs/:id
 * Get a specific job (allow viewers to view all jobs)
 */
router.get('/:id', authenticate, checkOwnership(true), async (req, res) => {
  try {
    res.json({
      success: true,
      data: req.job  // Attached by checkOwnership middleware
    });

  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch job'
    });
  }
});

/**
 * POST /api/jobs/:id/retry
 * Retry a failed job (users: own only, admin: all, viewer: denied)
 */
router.post('/:id/retry', authenticate, checkOwnership(false), async (req, res) => {
  try {
    const { resetRetryCount } = require('../utils/retryHandler');
    const { updateJobStatus } = require('../utils/stateMachine');

    let job = req.job;
    
    // Viewers cannot retry jobs
    if (req.user.role === 'viewer') {
      return res.status(403).json({
        success: false,
        error: 'Viewers cannot retry jobs',
        code: 'FORBIDDEN'
      });
    }

    if (job.status !== JobStatus.FAILED) {
      return res.status(400).json({
        success: false,
        error: 'Can only retry FAILED jobs'
      });
    }

    // Reset retry count
    await resetRetryCount(job._id);

    // Re-fetch fresh job
    job = await Job.findById(job._id);

    // Move to QUEUED
    await updateJobStatus(job._id, JobStatus.QUEUED, null);

    console.log(`🔄 Job retried by ${req.user.email}: ${job._id}`);

    // Broadcast
    broadcast('job:retried', {
      jobId: job._id,
      status: JobStatus.QUEUED
    });

    res.json({
      success: true,
      message: 'Job queued for retry',
      data: {
        jobId: job._id,
        status: JobStatus.QUEUED
      }
    });

  } catch (error) {
    console.error('Error retrying job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retry job'
    });
  }
});

/**
 * POST /api/jobs/:id/cancel
 * Cancel a job (check ownership for users, allow all for admin)
 */
router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    // Check permissions
    if (req.user.role === 'viewer') {
      return res.status(403).json({
        success: false,
        error: 'Viewers cannot cancel jobs',
        code: 'FORBIDDEN'
      });
    }

    if (req.user.role === 'user' && job.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You can only cancel your own jobs',
        code: 'FORBIDDEN'
      });
    }

    // Check if can be cancelled
    if (![JobStatus.QUEUED, JobStatus.RUNNING, JobStatus.FAILED].includes(job.status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot cancel job in ${job.status} status`
      });
    }

    // Check if already cancelled
    if (job.isCancelled) {
      return res.status(400).json({
        success: false,
        error: 'Job is already cancelled'
      });
    }

    // Mark as cancelled
    job.isCancelled = true;
    job.cancelledAt = new Date();
    job.cancellationReason = req.body.reason || 'Cancelled by user';
    
    // If job is QUEUED or RUNNING, mark as FAILED
    if (job.status === JobStatus.QUEUED || job.status === JobStatus.RUNNING) {
      job.status = JobStatus.FAILED;
      job.error = 'Job cancelled by user';
    }

    await job.save();

    console.log(`🚫 Job cancelled by ${req.user.email}: ${job._id}`);

    // Broadcast cancellation to WebSocket clients
    broadcast('job:cancelled', {
      jobId: job._id,
      status: job.status,
      isCancelled: true,
      cancelledAt: job.cancelledAt
    });

    res.json({
      success: true,
      message: 'Job cancelled successfully',
      data: {
        jobId: job._id,
        status: job.status,
        isCancelled: job.isCancelled,
        cancelledAt: job.cancelledAt
      }
    });

  } catch (error) {
    console.error('Error cancelling job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel job'
    });
  }
});

/**
 * GET /api/jobs/:id/download
 * Download report file (no ownership check - anyone authenticated can download)
 */
router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const { Job, JobStatus } = require('../db/JobModel');
    
    console.log('📥 Download request for job:', req.params.id);
    console.log('   Type of ID:', typeof req.params.id);
    console.log('   ID value:', JSON.stringify(req.params.id));
    
    // Ensure ID is a string
    const jobId = typeof req.params.id === 'string' ? req.params.id : req.params.id.toString();
    
    // Find the job
    const job = await Job.findById(jobId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }
    
    if (job.type !== 'GenerateReport' && job.type !== 'CompressImage') {
      return res.status(400).json({
        success: false,
        error: 'This endpoint is only for GenerateReport and CompressImage jobs'
      });
    }
    
    if (job.status !== JobStatus.COMPLETED) {
      return res.status(400).json({
        success: false,
        error: 'Report not ready. Current status: ' + job.status
      });
    }
    
    // Get file path from result
    const filePath = job.result.filePath;
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'Report file not found (may have expired)'
      });
    }
    
    // Send file for download
    res.download(filePath, job.result.fileName);
    
  } catch (error) {
    console.error('Error downloading report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to download report'
    });
  }
});

/**
 * DELETE /api/jobs/:id
 * Delete a job (soft delete) - users: own only, admin: all, viewer: denied
 */
router.delete('/:id', authenticate, checkOwnership(false), async (req, res) => {
  try {
    const job = req.job;
    
    // Viewers cannot delete jobs
    if (req.user.role === 'viewer') {
      return res.status(403).json({
        success: false,
        error: 'Viewers cannot delete jobs',
        code: 'FORBIDDEN'
      });
    }
    
    // Check if already deleted
    if (job.isDeleted) {
      return res.status(400).json({
        success: false,
        error: 'Job is already deleted'
      });
    }
    
    // Soft delete
    job.isDeleted = true;
    job.deletedAt = new Date();
    job.deletedBy = req.user.email;
    await job.save();
    
    console.log(`🗑️ Job deleted by ${req.user.email}: ${job._id}`);
    
    // Broadcast deletion
    broadcast('job:deleted', {
      jobId: job._id,
      isDeleted: true,
      deletedAt: job.deletedAt,
      deletedBy: job.deletedBy
    });
    
    res.json({
      success: true,
      message: 'Job deleted successfully',
      data: {
        jobId: job._id,
        isDeleted: job.isDeleted,
        deletedAt: job.deletedAt
      }
    });
    
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete job'
    });
  }
});

module.exports = router;