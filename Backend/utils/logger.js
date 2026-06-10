const winston = require('winston');
const path = require('path');

// Create logs directory if it doesn't exist
const fs = require('fs');
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
}

// Define log format
const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

// Console format (colorized for readability)
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        if (Object.keys(meta).length > 0) {
            msg += ` ${JSON.stringify(meta)}`;
        }
        return msg;
    })
);

// Create logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: logFormat,
    transports: [
        // Write all logs to combined.log
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 5242880, // 5MB
            maxFiles: 5,
        }),

        // Write errors to error.log
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 5242880,
            maxFiles: 5,
        }),

        // Write scheduler logs
        new winston.transports.File({
            filename: path.join(logsDir, 'scheduler.log'),
            level: 'info',
            maxsize: 5242880,
            maxFiles: 3,
        }),

        // Write worker logs
        new winston.transports.File({
            filename: path.join(logsDir, 'worker.log'),
            level: 'info',
            maxsize: 5242880,
            maxFiles: 3,
        }),
    ],
});

// Also log to console in development
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: consoleFormat,
    }));
}

// Export helper functions
module.exports = {
    logger,

    // Scheduler-specific logger
    logScheduler: (message, meta = {}) => {
        logger.info(message, { component: 'SCHEDULER', ...meta });
    },

    // Worker-specific logger
    logWorker: (message, meta = {}) => {
        logger.info(message, { component: 'WORKER', ...meta });
    },

    // Job-specific logger
    logJob: (jobId, message, meta = {}) => {
        logger.info(message, { component: 'JOB', jobId, ...meta });
    },

    // Error logger
    logError: (error, context = {}) => {
        logger.error(error.message, {
            stack: error.stack,
            ...context,
        });
    },
};