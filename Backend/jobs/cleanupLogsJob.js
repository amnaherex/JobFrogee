const fs = require('fs').promises;
const path = require('path');

/**
 * Cleanup Logs Job with Scheduling Support
 * Removes old log files and unneeded data based on schedule
 */
class CleanupLogsJob {
  constructor() {
    this.name = 'cleanupLogsJob';
    this.description = 'Cleans up old logs and unneeded data files with scheduling support';
    this.type = 'CLEANUP_LOGS';
  }

  /**
   * Main execution method
   * @param {Object} context - Job execution context
   * @returns {Promise<Object>} - Job execution result
   */
  async execute(context = {}) {
    const startTime = Date.now();
    const now = new Date();
    
    console.log(`[${this.name}] Starting cleanup job at ${now.toISOString()}`);

    try {
      // Check if job should run based on runAt date
      if (context.runAt) {
        const runAtDate = new Date(context.runAt);
        if (now < runAtDate) {
          console.log(`[${this.name}] Job scheduled for ${runAtDate.toISOString()}, skipping for now`);
          return {
            success: true,
            skipped: true,
            scheduledFor: runAtDate.toISOString(),
            currentTime: now.toISOString(),
            message: 'Job not yet due to run'
          };
        }
      }

      const config = {
        logDirectory: context.logDirectory || './logs',
        dataDirectory: context.dataDirectory || './data/temp',
        maxLogAgeDays: context.maxLogAgeDays || 7,
        maxDataAgeDays: context.maxDataAgeDays || 3,
        filePatterns: context.filePatterns || ['.log', '.tmp', '.cache'],
        dryRun: context.dryRun || false,
        runAt: context.runAt || null,
        cronSchedule: context.cronSchedule || null
      };

      console.log(`[${this.name}] Configuration:`, {
        logDirectory: config.logDirectory,
        dataDirectory: config.dataDirectory,
        maxLogAgeDays: config.maxLogAgeDays,
        maxDataAgeDays: config.maxDataAgeDays,
        filePatterns: config.filePatterns,
        mode: config.dryRun ? 'DRY RUN' : 'PRODUCTION',
        scheduledFor: config.runAt || 'immediate',
        cronSchedule: config.cronSchedule || 'none'
      });

      const results = {
        logsDeleted: 0,
        dataDeleted: 0,
        spaceSaved: 0,
        errors: [],
        directories: []
      };

      // Clean up log files
      console.log(`[${this.name}] Cleaning logs from: ${config.logDirectory}`);
      const logCleanup = await this.cleanupDirectory(
        config.logDirectory,
        config.maxLogAgeDays,
        config.filePatterns,
        config.dryRun
      );
      results.logsDeleted = logCleanup.filesDeleted;
      results.spaceSaved += logCleanup.spaceSaved;
      results.errors.push(...logCleanup.errors);
      results.directories.push({
        path: config.logDirectory,
        filesDeleted: logCleanup.filesDeleted,
        spaceSaved: logCleanup.spaceSaved
      });

      // Clean up temporary data
      console.log(`[${this.name}] Cleaning temp data from: ${config.dataDirectory}`);
      const dataCleanup = await this.cleanupDirectory(
        config.dataDirectory,
        config.maxDataAgeDays,
        config.filePatterns,
        config.dryRun
      );
      results.dataDeleted = dataCleanup.filesDeleted;
      results.spaceSaved += dataCleanup.spaceSaved;
      results.errors.push(...dataCleanup.errors);
      results.directories.push({
        path: config.dataDirectory,
        filesDeleted: dataCleanup.filesDeleted,
        spaceSaved: dataCleanup.spaceSaved
      });

      const duration = Date.now() - startTime;
      const spaceSavedMB = (results.spaceSaved / (1024 * 1024)).toFixed(2);
      const totalFilesDeleted = results.logsDeleted + results.dataDeleted;

      console.log(`[${this.name}] Cleanup completed in ${duration}ms`);
      console.log(`[${this.name}] Files deleted: ${totalFilesDeleted}`);
      console.log(`[${this.name}] Space saved: ${spaceSavedMB} MB`);
      
      if (results.errors.length > 0) {
        console.log(`[${this.name}] Errors encountered: ${results.errors.length}`);
      }

      // Calculate next run time if cron schedule exists
      let nextRun = null;
      if (config.cronSchedule) {
        nextRun = this.calculateNextRun(config.cronSchedule);
        console.log(`[${this.name}] Next scheduled run: ${nextRun}`);
      }

      return {
        success: true,
        duration,
        executedAt: now.toISOString(),
        ...results,
        spaceSavedMB,
        mode: config.dryRun ? 'dry-run' : 'production',
        scheduledFor: config.runAt || 'immediate',
        cronSchedule: config.cronSchedule || 'none',
        nextRun
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[${this.name}] Job failed:`, error.message);
      
      return {
        success: false,
        duration,
        executedAt: now.toISOString(),
        error: error.message,
        stack: error.stack
      };
    }
  }

  /**
   * Clean up files in a directory based on age
   * @param {string} directory - Directory to clean
   * @param {number} maxAgeDays - Maximum age of files in days
   * @param {Array<string>} patterns - File patterns to match
   * @param {boolean} dryRun - If true, don't actually delete files
   * @returns {Promise<Object>} - Cleanup results
   */
  async cleanupDirectory(directory, maxAgeDays, patterns, dryRun) {
    const results = {
      filesDeleted: 0,
      spaceSaved: 0,
      errors: []
    };

    try {
      // Check if directory exists
      try {
        await fs.access(directory);
      } catch {
        console.log(`[${this.name}] Directory does not exist: ${directory}`);
        return results;
      }

      const files = await fs.readdir(directory);
      const cutoffDate = Date.now() - (maxAgeDays * 24 * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(directory, file);

        try {
          const stats = await fs.stat(filePath);

          // Skip directories
          if (stats.isDirectory()) {
            continue;
          }

          // Check if file matches patterns
          const matchesPattern = patterns.some(pattern => 
            file.endsWith(pattern)
          );

          if (!matchesPattern) {
            continue;
          }

          // Check if file is old enough to delete
          if (stats.mtimeMs < cutoffDate) {
            const fileSize = stats.size;
            const fileAgeDays = Math.floor((Date.now() - stats.mtimeMs) / (24 * 60 * 60 * 1000));
            
            if (dryRun) {
              console.log(`[${this.name}] [DRY RUN] Would delete: ${filePath} (${(fileSize / 1024).toFixed(2)} KB, ${fileAgeDays} days old)`);
            } else {
              await fs.unlink(filePath);
              console.log(`[${this.name}] Deleted: ${filePath} (${(fileSize / 1024).toFixed(2)} KB, ${fileAgeDays} days old)`);
            }
            
            results.filesDeleted++;
            results.spaceSaved += fileSize;
          }
        } catch (error) {
          const errorMsg = `Failed to process ${filePath}: ${error.message}`;
          console.error(`[${this.name}] ${errorMsg}`);
          results.errors.push(errorMsg);
        }
      }

    } catch (error) {
      const errorMsg = `Failed to read directory ${directory}: ${error.message}`;
      console.error(`[${this.name}] ${errorMsg}`);
      results.errors.push(errorMsg);
    }

    return results;
  }

  /**
   * Calculate next run time based on cron schedule (simplified)
   * @param {string} cronSchedule - Cron schedule string
   * @returns {string} - Next run time ISO string
   */
  calculateNextRun(cronSchedule) {
    // This is a simplified version
    // In production, use a proper cron parser like 'node-cron' or 'cron-parser'
    
    const now = new Date();
    
    // Parse basic cron patterns
    // Format: minute hour day month dayOfWeek
    // Example: "0 2 * * *" = Every day at 2 AM
    
    const parts = cronSchedule.split(' ');
    if (parts.length !== 5) {
      return 'Invalid cron schedule';
    }

    const [minute, hour, day, month, dayOfWeek] = parts;
    
    // Simple daily schedule calculation
    if (day === '*' && month === '*' && dayOfWeek === '*') {
      const nextRun = new Date(now);
      nextRun.setHours(parseInt(hour) || 0);
      nextRun.setMinutes(parseInt(minute) || 0);
      nextRun.setSeconds(0);
      nextRun.setMilliseconds(0);
      
      // If time has passed today, schedule for tomorrow
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
      
      return nextRun.toISOString();
    }
    
    return 'Complex cron pattern - use cron parser library';
  }

  /**
   * Check if job should run based on runAt date
   * @param {string|Date} runAt - Scheduled run date
   * @returns {boolean} - Whether job should run now
   */
  shouldRun(runAt) {
    if (!runAt) return true;
    
    const runAtDate = new Date(runAt);
    const now = new Date();
    
    return now >= runAtDate;
  }

  /**
   * Validate job configuration
   * @param {Object} config - Configuration to validate
   * @returns {Object} - Validation result with errors
   */
  validateConfig(config = {}) {
    const errors = [];

    if (config.maxLogAgeDays !== undefined && config.maxLogAgeDays < 0) {
      errors.push('maxLogAgeDays must be >= 0');
    }

    if (config.maxDataAgeDays !== undefined && config.maxDataAgeDays < 0) {
      errors.push('maxDataAgeDays must be >= 0');
    }

    if (config.filePatterns && !Array.isArray(config.filePatterns)) {
      errors.push('filePatterns must be an array');
    }

    if (config.runAt) {
      const runAtDate = new Date(config.runAt);
      if (isNaN(runAtDate.getTime())) {
        errors.push('runAt must be a valid date');
      }
    }

    if (config.cronSchedule) {
      const parts = config.cronSchedule.split(' ');
      if (parts.length !== 5) {
        errors.push('cronSchedule must be in format: "minute hour day month dayOfWeek"');
      }
    }

    if (errors.length > 0) {
      console.error(`[${this.name}] Configuration errors:`, errors);
      return { valid: false, errors };
    }

    return { valid: true, errors: [] };
  }

  /**
   * Get job metadata
   * @returns {Object} - Job metadata
   */
  getMetadata() {
    return {
      name: this.name,
      type: this.type,
      description: this.description,
      features: [
        'Scheduled cleanup with runAt date',
        'Cron-based recurring cleanup',
        'Configurable retention periods',
        'Dry-run mode for testing',
        'Multiple directory support',
        'Pattern-based file matching',
        'Detailed logging and reporting'
      ],
      configOptions: {
        logDirectory: 'Path to logs directory (default: ./logs)',
        dataDirectory: 'Path to temp data directory (default: ./data/temp)',
        maxLogAgeDays: 'Max age for log files in days (default: 7)',
        maxDataAgeDays: 'Max age for data files in days (default: 3)',
        filePatterns: 'Array of file extensions to clean (default: [.log, .tmp, .cache])',
        dryRun: 'Test mode without actual deletion (default: false)',
        runAt: 'ISO date string for scheduled execution (optional)',
        cronSchedule: 'Cron schedule for recurring cleanup (optional)'
      }
    };
  }
}

// Export an async function wrapper that the worker can call
const cleanupLogsJobHandler = async (payload) => {
  const job = new CleanupLogsJob();
  return await job.execute(payload);
};

module.exports = cleanupLogsJobHandler;