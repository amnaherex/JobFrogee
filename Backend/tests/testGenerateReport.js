require('dotenv').config();
const generateReport = require('../jobs/generateReport');
const fs = require('fs');

const testGenerateReport = async () => {
  console.log('🧪 Testing GenerateReport handler...\n');
  
  console.log('═══════════════════════════════════════');
  console.log('Test 1: Generate PDF Sales Report');
  console.log('═══════════════════════════════════════\n');
  
  const test1Payload = {
    reportType: 'sales',
    format: 'pdf',
    dateRange: {
      start: '2026-01-01',
      end: '2026-01-31'
    }
  };
  
  try {
    console.log('Generating PDF sales report...');
    const result = await generateReport(test1Payload);
    
    console.log('\n✅ TEST 1 PASSED');
    console.log('Result:', JSON.stringify(result, null, 2));
    console.log(`\nFile saved at: ${result.filePath}`);
    console.log(`Download URL: ${result.reportUrl}`);
    
    // Verify file exists
    if (fs.existsSync(result.filePath)) {
      console.log('✓ File exists on disk');
    } else {
      console.log('✗ File not found on disk');
    }
    
  } catch (error) {
    console.log('\n❌ TEST 1 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 2: Generate CSV Analytics Report');
  console.log('═══════════════════════════════════════\n');
  
  const test2Payload = {
    reportType: 'analytics',
    format: 'csv'
  };
  
  try {
    console.log('Generating CSV analytics report...');
    const result = await generateReport(test2Payload);
    
    console.log('\n✅ TEST 2 PASSED');
    console.log(`File: ${result.fileName}`);
    console.log(`Size: ${(result.fileSize / 1024).toFixed(2)} KB`);
    console.log(`URL: ${result.reportUrl}`);
    
  } catch (error) {
    console.log('\n❌ TEST 2 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 3: Generate Excel User Activity Report');
  console.log('═══════════════════════════════════════\n');
  
  const test3Payload = {
    reportType: 'user-activity',
    format: 'excel',
    dateRange: {
      start: '2026-01-01',
      end: '2026-01-15'
    }
  };
  
  try {
    console.log('Generating Excel user activity report...');
    const result = await generateReport(test3Payload);
    
    console.log('\n✅ TEST 3 PASSED');
    console.log(`File: ${result.fileName}`);
    console.log(`URL: ${result.reportUrl}`);
    
  } catch (error) {
    console.log('\n❌ TEST 3 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 4: Invalid Report Type (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test4Payload = {
    reportType: 'invalid-type',
    format: 'pdf'
  };
  
  try {
    await generateReport(test4Payload);
    console.log('\n❌ TEST 4 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 4 PASSED - Correctly rejected invalid report type');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 5: Invalid Format (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test5Payload = {
    reportType: 'sales',
    format: 'invalid'
  };
  
  try {
    await generateReport(test5Payload);
    console.log('\n❌ TEST 5 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 5 PASSED - Correctly rejected invalid format');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('All tests completed!');
  console.log('═══════════════════════════════════════');
  console.log('\n💡 Check backend/reports/ folder for generated files');
  console.log('💡 Access reports via: http://localhost:5000/reports/[filename]\n');
};

testGenerateReport();