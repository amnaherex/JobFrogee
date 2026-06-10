/**
 * System Diagnostic Script
 * 
 * Checks if all components are properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Running System Diagnostics...\n');

const checks = {
  passed: 0,
  failed: 0,
  warnings: 0
};

// Check 1: Job Registry exists
console.log('1️⃣ Checking Job Registry...');
const registryPath = path.join(__dirname, '../jobs/jobRegistry.js');
if (fs.existsSync(registryPath)) {
  console.log('   ✅ jobRegistry.js exists');
  checks.passed++;
  
  try {
    const registry = require('../jobs/jobRegistry');
    if (registry && registry.SendEmail) {
      console.log('   ✅ SendEmail handler registered');
      checks.passed++;
    } else {
      console.log('   ❌ SendEmail handler NOT registered');
      checks.failed++;
    }
  } catch (e) {
    console.log('   ❌ Error loading registry:', e.message);
    checks.failed++;
  }
} else {
  console.log('   ❌ jobRegistry.js MISSING');
  checks.failed++;
}

// Check 2: Send Email handler exists
console.log('\n2️⃣ Checking Email Handler...');
const emailPath = path.join(__dirname, '../jobs/sendEmail.js');
if (fs.existsSync(emailPath)) {
  console.log('   ✅ sendEmail.js exists');
  checks.passed++;
} else {
  console.log('   ❌ sendEmail.js MISSING');
  checks.failed++;
}

// Check 3: Environment variables
console.log('\n3️⃣ Checking Environment Variables...');
require('dotenv').config();

if (process.env.RESEND_API_KEY) {
  console.log('   ✅ RESEND_API_KEY configured');
  checks.passed++;
} else {
  console.log('   ⚠️  RESEND_API_KEY not set (emails will fail)');
  checks.warnings++;
}

if (process.env.MONGODB_URI || process.env.MONGO_URI) {
  console.log('   ✅ MONGODB_URI configured');
  checks.passed++;
} else {
  console.log('   ⚠️  MONGODB_URI not set (using default)');
  checks.warnings++;
}

// Check 4: Worker configuration
console.log('\n4️⃣ Checking Worker Configuration...');
const workerPath = path.join(__dirname, '../worker/worker.js');
const workerCode = fs.readFileSync(workerPath, 'utf8');

if (workerCode.includes('jobRegistry')) {
  console.log('   ✅ Worker imports jobRegistry');
  checks.passed++;
} else {
  console.log('   ❌ Worker does NOT import jobRegistry');
  checks.failed++;
}

// Check 5: Scheduler status
console.log('\n5️⃣ Checking Scheduler Status...');
const serverPath = path.join(__dirname, '../server.js');
const serverCode = fs.readFileSync(serverPath, 'utf8');

if (serverCode.includes('// startScheduler()')) {
  console.log('   ✅ Scheduler is DISABLED (correct)');
  checks.passed++;
} else if (serverCode.includes('startScheduler()')) {
  console.log('   ⚠️  Scheduler is ENABLED (may cause conflicts)');
  checks.warnings++;
} else {
  console.log('   ⚠️  Could not determine scheduler status');
  checks.warnings++;
}

// Summary
console.log('\n' + '='.repeat(50));
console.log('📊 DIAGNOSTIC SUMMARY');
console.log('='.repeat(50));
console.log(`✅ Passed:   ${checks.passed}`);
console.log(`❌ Failed:   ${checks.failed}`);
console.log(`⚠️  Warnings: ${checks.warnings}`);
console.log('='.repeat(50) + '\n');

if (checks.failed === 0) {
  console.log('🎉 All critical checks passed!');
  console.log('💡 Your system should be working correctly.\n');
  
  if (checks.warnings > 0) {
    console.log('⚠️  Note: There are some warnings above.');
    console.log('   These won\'t prevent the system from working,');
    console.log('   but you should address them.\n');
  }
} else {
  console.log('🚨 CRITICAL ISSUES FOUND!');
  console.log('   Fix the errors above before starting the server.\n');
  process.exit(1);
}
