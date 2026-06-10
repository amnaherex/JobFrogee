const mongoose = require('mongoose');

// Define allowed job statuses
const JobStatus = {
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED'
};

// Define the job schema
const jobSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    default: 'SendEmail'
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,  // Flexible payload for different job types
    required: true
  },
  status: {
    type: String,
    enum: Object.values(JobStatus),
    default: JobStatus.QUEUED
  },
  retryCount: {
    type: Number,
    default: 0
  },
  maxRetries: {
    type: Number,
    default: 2
  },
  error: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  priority: {
  type: Number,
  default: 0,        // 0 = normal, higher = more important
  min: 0,
  max: 10
},
scheduledFor: {
  type: Date,
  default: null     // null = execute immediately
},
nextRetryAt: {
  type: Date,
  default: null     // When next retry should happen
},
workerId: {
  type: String,
  default: null     // Which worker is processing this
},
startedAt: {
  type: Date,
  default: null     // When job execution started
},
completedAt: {
  type: Date,
  default: null     // When job execution completed
},
isCancelled: {
  type: Boolean,
  default: false    // Whether job was cancelled
},
cancelledAt: {
  type: Date,
  default: null     // When job was cancelled
},
cancelledBy: {
  type: String,
  default: null     // Who cancelled it (for future auth)
},
cancellationReason: {
  type: String,
  default: null     // Optional reason for cancellation
},
result: {
  type: mongoose.Schema.Types.Mixed,
  default: null     // Job result data (e.g., file paths for reports)
},
userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false  // Set to true after migration
  },
  createdBy: {
    type: String,  // User's email or displayName
    required: false  // Set to true after migration
  },
  isDeleted: {
    type: Boolean,
    default: false   // Soft delete flag
  },
  deletedAt: {
    type: Date,
    default: null    // When job was deleted
  },
  deletedBy: {
    type: String,
    default: null    // Who deleted it (email)
  }
});

// index for userId
jobSchema.index({ userId: 1 });
// Update the updatedAt field before saving (fixed for Mongoose 6+)
jobSchema.pre('save', function() {
  this.updatedAt = Date.now();
});


const Job = mongoose.models.Job || mongoose.model('Job', jobSchema);

module.exports = {
  Job,
  JobStatus
};
