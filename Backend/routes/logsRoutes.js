const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

/**
 * GET /api/logs/:type
 * Get recent logs
 */
router.get('/:type', (req, res) => {
    try {
        const { type } = req.params;
        const allowedTypes = ['combined', 'error', 'scheduler', 'worker'];

        if (!allowedTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid log type'
            });
        }

        const logFile = path.join(__dirname, '../logs', `${type}.log`);

        if (!fs.existsSync(logFile)) {
            return res.json({
                success: true,
                logs: [],
                message: 'No logs yet'
            });
        }

        const logs = fs.readFileSync(logFile, 'utf8')
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
                try {
                    return JSON.parse(line);
                } catch {
                    return { message: line };
                }
            })
            .slice(-100); // Last 100 lines

        res.json({
            success: true,
            count: logs.length,
            logs: logs.reverse() // Newest first
        });

    } catch (error) {
        console.error('Error reading logs:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to read logs'
        });
    }
});

module.exports = router;