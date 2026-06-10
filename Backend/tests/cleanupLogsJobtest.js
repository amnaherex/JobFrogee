const fs = require('fs').promises;
const path = require('path');
const CleanupLogsJob = require('../jobs/cleanupLogsJob');

/**
 * Test suite for CleanupLogsJob with Scheduling Support
 * Run this file to test the cleanup job functionality
 */

async function setupTestEnvironment() {
  console.log('Setting up test environment...');
  
  const testDirs = {
    logs: './test-logs',
    data: './test-data'
  };

  // Create test directories
  for (const dir of Object.values(testDirs)) {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (error) {
      console.error(`Failed to create directory ${dir}:`, error.message);
    }
  }

  // Create old log files (8 days old)
  const oldDate = new Date();
  oldDate.setDate(oldDate.getDate() - 8);
  
  const oldFiles = [
    path.join(testDirs.logs, 'old-app.log'),
    path.join(testDirs.logs, 'old-error.log'),
    path.join(testDirs.data, 'old-cache.tmp'),
    path.join(testDirs.data, 'old-session.cache')
  ];

  for (const file of oldFiles) {
    await fs.writeFile(file, 'This is old test data that should be cleaned up');
    await fs.utimes(file, oldDate, oldDate);
    console.log(`Created old file: ${file}`);
  }

  // Create recent files (1 day old)
  const recentFiles = [
    path.join(testDirs.logs, 'recent-app.log'),
    path.join(testDirs.logs, 'recent-error.log'),
    path.join(testDirs.data, 'recent-cache.tmp')
  ];

  for (const file of recentFiles) {
    await fs.writeFile(file, 'This is recent test data that should NOT be cleaned up');
    console.log(`Created recent file: ${file}`);
  }

  // Create files that don't match patterns
  const unmatchedFiles = [
    path.join(testDirs.logs, 'important-data.json'),
    path.join(testDirs.data, 'config.yaml')
  ];

  const veryOldDate = new Date();
  veryOldDate.setDate(veryOldDate.getDate() - 30);

  for (const file of unmatchedFiles) {
    await fs.writeFile(file, 'This file should NOT be deleted (wrong pattern)');
    await fs.utimes(file, veryOldDate, veryOldDate);
    console.log(`Created unmatched file: ${file}`);
  }

  console.log('Test environment setup complete!\n');
  return testDirs;
}

async function cleanupTestEnvironment(testDirs) {
  console.log('\nCleaning up test environment...');
  
  for (const dir of Object.values(testDirs)) {
    try {
      const files = await fs.readdir(dir);
      for (const file of files) {
        await fs.unlink(path.join(dir, file));
      }
      await fs.rmdir(dir);
      console.log(`Removed test directory: ${dir}`);
    } catch (error) {
      console.error(`Failed to cleanup ${dir}:`, error.message);
    }
  }
}

async function runTests() {
  console.log('='.repeat(60));
  console.log('CLEANUP LOGS JOB - TEST SUITE (WITH SCHEDULING)');
  console.log('='.repeat(60));
  console.log();

  const testDirs = await setupTestEnvironment();
  const job = new CleanupLogsJob();

  try {
    // TEST 1: Job Metadata
    console.log('TEST 1: Job Metadata');
    console.log('-'.repeat(60));
    
    const metadata = job.getMetadata();
    console.log('Job Name:', metadata.name);
    console.log('Job Type:', metadata.type);
    console.log('Description:', metadata.description);
    console.log('Features:', metadata.features.length);
    console.log('✓ Metadata retrieved successfully\n');

    // TEST 2: Dry Run Mode
    console.log('TEST 2: Running in DRY RUN mode');
    console.log('-'.repeat(60));
    
    const dryRunResult = await job.execute({
      logDirectory: testDirs.logs,
      dataDirectory: testDirs.data,
      maxLogAgeDays: 7,
      maxDataAgeDays: 7,
      filePatterns: ['.log', '.tmp', '.cache'],
      dryRun: true
    });

    console.log('\nDry Run Result:', JSON.stringify(dryRunResult, null, 2));
    
    if (dryRunResult.success) {
      console.log('✓ Dry run completed successfully');
    } else {
      console.log('✗ Dry run failed');
    }

    const filesAfterDryRun = await fs.readdir(testDirs.logs);
    console.log(`\nFiles in logs directory after dry run: ${filesAfterDryRun.length}\n`);

    // TEST 3: Scheduled Job (Future Date - Should Skip)
    console.log('TEST 3: Scheduled job with FUTURE runAt date');
    console.log('-'.repeat(60));
    
    const futureDate = new Date();
    futureDate.setHours(futureDate.getHours() + 2); // 2 hours from now
    
    const scheduledResult = await job.execute({
      logDirectory: testDirs.logs,
      dataDirectory: testDirs.data,
      runAt: futureDate.toISOString(),
      dryRun: false
    });

    console.log('\nScheduled Job Result:', JSON.stringify(scheduledResult, null, 2));
    
    if (scheduledResult.skipped) {
      console.log('✓ Job correctly skipped (not yet due to run)');
    } else {
      console.log('✗ Job should have been skipped');
    }
    console.log();

    // TEST 4: Scheduled Job (Past Date - Should Run)
    console.log('TEST 4: Scheduled job with PAST runAt date');
    console.log('-'.repeat(60));
    
    const pastDate = new Date();
    pastDate.setHours(pastDate.getHours() - 1); // 1 hour ago
    
    const pastScheduledResult = await job.execute({
      logDirectory: testDirs.logs,
      dataDirectory: testDirs.data,
      runAt: pastDate.toISOString(),
      maxLogAgeDays: 7,
      maxDataAgeDays: 7,
      filePatterns: ['.log', '.tmp', '.cache'],
      dryRun: false
    });

    console.log('\nPast Scheduled Job Result:', JSON.stringify(pastScheduledResult, null, 2));
    
    if (pastScheduledResult.success && !pastScheduledResult.skipped) {
      console.log('✓ Job correctly executed (due date passed)');
    } else {
      console.log('✗ Job should have executed');
    }

    const remainingLogsFiles = await fs.readdir(testDirs.logs);
    const remainingDataFiles = await fs.readdir(testDirs.data);
    
    console.log(`\nRemaining files in logs: ${remainingLogsFiles.length}`);
    console.log('Files:', remainingLogsFiles);
    console.log(`\nRemaining files in data: ${remainingDataFiles.length}`);
    console.log('Files:', remainingDataFiles);
    console.log();

    // TEST 5: Cron Schedule
    console.log('TEST 5: Job with cron schedule');
    console.log('-'.repeat(60));
    
    const cronResult = await job.execute({
      logDirectory: testDirs.logs,
      dataDirectory: testDirs.data,
      cronSchedule: '0 2 * * *', // Daily at 2 AM
      dryRun: true
    });

    console.log('\nCron Scheduled Job Result:', JSON.stringify(cronResult, null, 2));
    
    if (cronResult.nextRun) {
      console.log('✓ Next run calculated:', cronResult.nextRun);
    }
    console.log();

    // TEST 6: Configuration Validation
    console.log('TEST 6: Configuration validation');
    console.log('-'.repeat(60));
    
    const validConfig = job.validateConfig({
      maxLogAgeDays: 7,
      maxDataAgeDays: 3,
      filePatterns: ['.log'],
      runAt: new Date().toISOString(),
      cronSchedule: '0 2 * * *'
    });
    console.log(`Valid config test: ${validConfig.valid ? '✓ PASS' : '✗ FAIL'}`);

    const invalidConfig = job.validateConfig({
      maxLogAgeDays: -1,
      filePatterns: 'not-an-array',
      runAt: 'invalid-date',
      cronSchedule: 'invalid cron'
    });
    console.log(`Invalid config test: ${!invalidConfig.valid ? '✓ PASS' : '✗ FAIL'}`);
    console.log('Validation errors:', invalidConfig.errors);
    console.log();

    // TEST 7: shouldRun method
    console.log('TEST 7: Testing shouldRun method');
    console.log('-'.repeat(60));
    
    const futureDateTest = new Date();
    futureDateTest.setHours(futureDateTest.getHours() + 1);
    
    const pastDateTest = new Date();
    pastDateTest.setHours(pastDateTest.getHours() - 1);
    
    console.log(`Should run (no date): ${job.shouldRun(null) ? '✓ PASS' : '✗ FAIL'}`);
    console.log(`Should NOT run (future): ${!job.shouldRun(futureDateTest) ? '✓ PASS' : '✗ FAIL'}`);
    console.log(`Should run (past): ${job.shouldRun(pastDateTest) ? '✓ PASS' : '✗ FAIL'}`);
    console.log();

    // TEST 8: Non-existent directory
    console.log('TEST 8: Handling non-existent directory');
    console.log('-'.repeat(60));
    
    const nonExistentResult = await job.execute({
      logDirectory: './non-existent-dir',
      dataDirectory: './another-non-existent',
      dryRun: false
    });

    console.log('\nNon-existent dir Result:', JSON.stringify(nonExistentResult, null, 2));
    
    if (nonExistentResult.success && nonExistentResult.logsDeleted === 0) {
      console.log('✓ Gracefully handled non-existent directories');
    }

    console.log('\n');
    console.log('='.repeat(60));
    console.log('TEST SUITE COMPLETED');
    console.log('='.repeat(60));

    // Summary
    console.log('\nSUMMARY:');
    console.log(`- Dry run found ${dryRunResult.logsDeleted + dryRunResult.dataDeleted} files to delete`);
    console.log(`- Scheduled job (future) correctly skipped: ${scheduledResult.skipped}`);
    console.log(`- Scheduled job (past) deleted ${pastScheduledResult.logsDeleted + pastScheduledResult.dataDeleted} files`);
    console.log(`- Space saved: ${pastScheduledResult.spaceSavedMB} MB`);
    console.log(`- Recent files preserved: ${remainingLogsFiles.length + remainingDataFiles.length}`);
    console.log(`- Cron next run calculated: ${cronResult.nextRun ? 'Yes' : 'No'}`);

    console.log('\n📅 SCHEDULING EXAMPLES:');
    console.log('-'.repeat(60));
    console.log('1. Run tomorrow at 2 AM:');
    console.log('   runAt: new Date("2026-01-27T02:00:00Z")');
    console.log('\n2. Daily cleanup at 2 AM:');
    console.log('   cronSchedule: "0 2 * * *"');
    console.log('\n3. Weekly cleanup (Sunday 3 AM):');
    console.log('   cronSchedule: "0 3 * * 0"');
    console.log('\n4. Monthly cleanup (1st day, midnight):');
    console.log('   cronSchedule: "0 0 1 * *"');

  } catch (error) {
    console.error('\n✗ TEST SUITE FAILED');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await cleanupTestEnvironment(testDirs);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };