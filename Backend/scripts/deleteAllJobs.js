/**
 * Delete All Jobs Script
 * 
 * This script DELETES ALL jobs from the database.
 * Use this to clean up test/development jobs.
 * 
 * ⚠️ WARNING: This will delete ALL jobs permanently!
 * 
 * Usage: node scripts/deleteAllJobs.js
 */

const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');
require('dotenv').config();

const deleteAllJobs = async () => {
  try {
    // Connect to database
    const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/jobscheduler';
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to database\n');

    // Count total jobs
    const totalJobs = await Job.countDocuments({});
    
    if (totalJobs === 0) {
      console.log('✅ No jobs found in database!');
      process.exit(0);
    }

    console.log(`⚠️  Found ${totalJobs} jobs in database`);
    console.log('⚠️  This will DELETE ALL jobs permanently!\n');

    // Get job status breakdown
    const statusCounts = await Job.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    console.log('📊 Jobs by status:');
    statusCounts.forEach(({ _id, count }) => {
      console.log(`   ${_id}: ${count}`);
    });
    console.log('');

    // Delete all jobs
    console.log('🗑️  Deleting all jobs...\n');
    const result = await Job.deleteMany({});

    console.log(`✅ Successfully deleted ${result.deletedCount} jobs!`);
    console.log('💡 Your database is now clean.\n');
    
    process.exit(0);

  } catch (error) {
    console.error('❌ Error deleting jobs:', error);
    process.exit(1);
  }
};

// Confirmation prompt
console.log('\n⚠️  WARNING: This will delete ALL jobs from the database!');
console.log('Press Ctrl+C to cancel, or wait 3 seconds to proceed...\n');

setTimeout(() => {
  deleteAllJobs();
}, 3000);
