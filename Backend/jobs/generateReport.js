const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');
const path = require('path');
const { Job } = require('../db/JobModel');
const User = require('../db/UserModel');

// Create reports directory if doesn't exist
const reportsDir = path.join(__dirname, '../reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

/**
 * Generate report in specified format
 * @param {Object} payload - Report configuration
 * @param {string} payload.reportType - Type: sales | analytics | user-activity
 * @param {string} payload.format - Format: pdf | csv | excel
 * @param {Object} payload.dateRange - Optional: { start, end }
 * @param {Object} payload.filters - Optional: additional filters
 * @throws {Error} If generation fails
 */
const generateReport = async (payload) => {
  const { reportType, format, dateRange, filters } = payload;
  
  console.log(`📊 Generating ${reportType} report in ${format} format...`);
  
  try {
    // Validate required fields
    if (!reportType || !format) {
      throw new Error('Missing required fields: reportType, format');
    }
    
    // Validate reportType
    const validReportTypes = ['sales', 'analytics', 'user-activity'];
    if (!validReportTypes.includes(reportType)) {
      throw new Error(`Invalid reportType. Must be one of: ${validReportTypes.join(', ')}`);
    }
    
    // Validate format
    const validFormats = ['pdf', 'csv', 'excel'];
    if (!validFormats.includes(format)) {
      throw new Error(`Invalid format. Must be one of: ${validFormats.join(', ')}`);
    }
    
    // Fetch report data based on type
    const reportData = await fetchReportData(reportType, dateRange, filters);
    
    // Generate report in requested format
    let filePath;
    let fileSize;
    
    if (format === 'pdf') {
      filePath = await generatePDFReport(reportType, reportData, dateRange);
    } else if (format === 'csv') {
      filePath = await generateCSVReport(reportType, reportData);
    } else if (format === 'excel') {
      filePath = await generateExcelReport(reportType, reportData);
    }
    
    // Get file size
    const stats = fs.statSync(filePath);
    fileSize = stats.size;
    
    // Generate public URL (in production, upload to S3/Cloud Storage)
    const fileName = path.basename(filePath);
    const reportUrl = `http://localhost:5000/reports/${fileName}`;
    
    // Set expiration (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    console.log(`✅ Report generated successfully!`);
    console.log(`   File: ${fileName}`);
    console.log(`   Size: ${(fileSize / 1024).toFixed(2)} KB`);
    
    return {
      success: true,
      reportUrl: reportUrl,
      filePath: filePath,
      fileName: fileName,
      fileSize: fileSize,
      reportType: reportType,
      format: format,
      generatedAt: new Date().toISOString(),
      expiresAt: expiresAt.toISOString()
    };
    
  } catch (error) {
    console.error('❌ Failed to generate report:', error.message);
    throw error;
  }
};

/**
 * Fetch report data based on type
 * Queries real data from MongoDB database
 */
const fetchReportData = async (reportType, dateRange, filters) => {
  console.log(`   Fetching ${reportType} data from database...`);
  
  // Set default date range (last 30 days)
  const endDate = dateRange?.end ? new Date(dateRange.end) : new Date();
  const startDate = dateRange?.start ? new Date(dateRange.start) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  if (reportType === 'sales') {
    // Query completed jobs as "orders/transactions"
    const jobs = await Job.find({
      createdAt: { $gte: startDate, $lte: endDate },
      status: 'COMPLETED'
    }).sort({ createdAt: 1 });
    
    const totalOrders = jobs.length;
    const jobsByType = {};
    
    // Count jobs by type
    jobs.forEach(job => {
      jobsByType[job.type] = (jobsByType[job.type] || 0) + 1;
    });
    
    // Group by date for daily trends
    const dailyData = {};
    jobs.forEach(job => {
      const date = job.createdAt.toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { date, completedJobs: 0, types: {} };
      }
      dailyData[date].completedJobs++;
      dailyData[date].types[job.type] = (dailyData[date].types[job.type] || 0) + 1;
    });
    
    const mostUsedType = Object.keys(jobsByType).length > 0 
      ? Object.keys(jobsByType).reduce((a, b) => jobsByType[a] > jobsByType[b] ? a : b)
      : 'N/A';
    
    return {
      title: 'Job Completion Report',
      dateRange: { 
        start: startDate.toISOString().split('T')[0], 
        end: endDate.toISOString().split('T')[0] 
      },
      summary: {
        totalCompletedJobs: totalOrders,
        mostUsedJobType: mostUsedType,
        jobTypeBreakdown: jobsByType,
        dateRangeDescription: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
      },
      data: Object.values(dailyData).map(day => ({
        ...day,
        typesBreakdown: Object.entries(day.types).map(([type, count]) => `${type}: ${count}`).join(', ')
      }))
    };
    
  } else if (reportType === 'analytics') {
    // Query all jobs for analytics (status breakdown, success rate, etc.)
    const allJobs = await Job.find({
      createdAt: { $gte: startDate, $lte: endDate }
    }).sort({ createdAt: -1 });
    
    const statusCounts = {
      COMPLETED: 0,
      FAILED: 0,
      QUEUED: 0,
      RUNNING: 0
    };
    
    const typePerformance = {};
    
    allJobs.forEach(job => {
      statusCounts[job.status]++;
      
      // Track performance by job type
      if (!typePerformance[job.type]) {
        typePerformance[job.type] = {
          total: 0,
          completed: 0,
          failed: 0,
          avgRetries: 0,
          totalRetries: 0
        };
      }
      typePerformance[job.type].total++;
      if (job.status === 'COMPLETED') typePerformance[job.type].completed++;
      if (job.status === 'FAILED') typePerformance[job.type].failed++;
      typePerformance[job.type].totalRetries += job.retryCount;
    });
    
    // Calculate success rate and avg retries per type
    Object.keys(typePerformance).forEach(type => {
      const perf = typePerformance[type];
      perf.successRate = perf.total > 0 ? ((perf.completed / perf.total) * 100).toFixed(2) + '%' : '0%';
      perf.avgRetries = perf.total > 0 ? (perf.totalRetries / perf.total).toFixed(2) : 0;
      delete perf.totalRetries; // Remove internal counter
    });
    
    const overallSuccessRate = allJobs.length > 0 
      ? ((statusCounts.COMPLETED / allJobs.length) * 100).toFixed(2) 
      : 0;
    
    return {
      title: 'Job Analytics Report',
      dateRange: { 
        start: startDate.toISOString().split('T')[0], 
        end: endDate.toISOString().split('T')[0] 
      },
      summary: {
        totalJobs: allJobs.length,
        overallSuccessRate: `${overallSuccessRate}%`,
        ...statusCounts,
        typePerformance
      },
      data: allJobs.slice(0, 100).map(job => ({ // Limit to 100 most recent for report size
        id: job._id.toString(),
        type: job.type,
        status: job.status,
        retries: job.retryCount,
        priority: job.priority,
        createdAt: job.createdAt.toISOString(),
        error: job.error ? job.error.substring(0, 100) : null
      }))
    };
    
  } else if (reportType === 'user-activity') {
    // Query users and their job creation activity
    const users = await User.find({}).sort({ createdAt: -1 });
    
    const jobs = await Job.find({
      createdAt: { $gte: startDate, $lte: endDate }
    });
    
    // Group jobs by user
    const jobsByUser = {};
    const jobStatusByUser = {};
    
    jobs.forEach(job => {
      if (job.userId) {
        jobsByUser[job.userId] = (jobsByUser[job.userId] || 0) + 1;
        
        if (!jobStatusByUser[job.userId]) {
          jobStatusByUser[job.userId] = { completed: 0, failed: 0, total: 0 };
        }
        jobStatusByUser[job.userId].total++;
        if (job.status === 'COMPLETED') jobStatusByUser[job.userId].completed++;
        if (job.status === 'FAILED') jobStatusByUser[job.userId].failed++;
      }
    });
    
    const activeUsers = Object.keys(jobsByUser).length;
    const avgJobsPerActiveUser = activeUsers > 0 ? (jobs.length / activeUsers).toFixed(2) : 0;
    
    // New users in date range
    const newUsers = users.filter(u => u.createdAt >= startDate && u.createdAt <= endDate);
    
    return {
      title: 'User Activity Report',
      dateRange: { 
        start: startDate.toISOString().split('T')[0], 
        end: endDate.toISOString().split('T')[0] 
      },
      summary: {
        totalUsers: users.length,
        newUsers: newUsers.length,
        activeUsersInPeriod: activeUsers,
        totalJobsInPeriod: jobs.length,
        avgJobsPerActiveUser: avgJobsPerActiveUser,
        roleBreakdown: {
          admins: users.filter(u => u.role === 'admin').length,
          users: users.filter(u => u.role === 'user').length,
          viewers: users.filter(u => u.role === 'viewer').length
        }
      },
      data: users.map(user => {
        const userJobStats = jobStatusByUser[user.firebaseUid] || { completed: 0, failed: 0, total: 0 };
        return {
          email: user.email,
          displayName: user.displayName || 'N/A',
          role: user.role,
          jobsCreated: jobsByUser[user.firebaseUid] || 0,
          completedJobs: userJobStats.completed,
          failedJobs: userJobStats.failed,
          successRate: userJobStats.total > 0 ? ((userJobStats.completed / userJobStats.total) * 100).toFixed(1) + '%' : 'N/A',
          lastLogin: user.lastLogin ? user.lastLogin.toISOString() : 'N/A',
          accountAge: Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)) + ' days'
        };
      })
    };
  }
  
  throw new Error(`Unknown report type: ${reportType}`);
};

/**
 * Generate PDF Report
 */
const generatePDFReport = async (reportType, data, dateRange) => {
  return new Promise((resolve, reject) => {
    try {
      const fileName = `${reportType}-report-${Date.now()}.pdf`;
      const filePath = path.join(reportsDir, fileName);
      
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      
      doc.pipe(stream);
      
      // Header
      doc.fontSize(24).text(data.title, { align: 'center' });
      doc.moveDown();
      
      // Date range
      if (data.dateRange) {
        doc.fontSize(12).text(
          `Period: ${data.dateRange.start} to ${data.dateRange.end}`,
          { align: 'center' }
        );
      }
      doc.moveDown(2);
      
      // Summary section
      doc.fontSize(16).text('Summary', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      
      Object.entries(data.summary).forEach(([key, value]) => {
        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        doc.text(`${label}: ${value}`);
      });
      
      doc.moveDown(2);
      
      // Data table
      doc.fontSize(16).text('Detailed Data', { underline: true });
      doc.moveDown();
      doc.fontSize(10);
      
      // Table headers
      const headers = Object.keys(data.data[0]);
      let x = 50;
      headers.forEach(header => {
        doc.text(header.toUpperCase(), x, doc.y, { width: 100 });
        x += 120;
      });
      
      doc.moveDown();
      
      // Table rows
      data.data.forEach(row => {
        x = 50;
        headers.forEach(header => {
          doc.text(String(row[header]), x, doc.y, { width: 100 });
          x += 120;
        });
        doc.moveDown(0.5);
      });
      
      // Footer
      doc.moveDown(3);
      doc.fontSize(8).text(
        `Generated on ${new Date().toLocaleString()}`,
        { align: 'center' }
      );
      
      doc.end();
      
      stream.on('finish', () => {
        console.log(`   PDF saved: ${fileName}`);
        resolve(filePath);
      });
      
      stream.on('error', reject);
      
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate CSV Report
 */
const generateCSVReport = async (reportType, data) => {
  const fileName = `${reportType}-report-${Date.now()}.csv`;
  const filePath = path.join(reportsDir, fileName);
  
  // Get headers from first data row
  const headers = Object.keys(data.data[0]).map(key => ({
    id: key,
    title: key.toUpperCase()
  }));
  
  const csvWriter = createCsvWriter({
    path: filePath,
    header: headers
  });
  
  await csvWriter.writeRecords(data.data);
  
  console.log(`   CSV saved: ${fileName}`);
  return filePath;
};

/**
 * Generate Excel Report
 */
const generateExcelReport = async (reportType, data) => {
  const fileName = `${reportType}-report-${Date.now()}.xlsx`;
  const filePath = path.join(reportsDir, fileName);
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(data.title);
  
  // Add title
  worksheet.mergeCells('A1:E1');
  const titleCell = worksheet.getCell('A1');
  titleCell.value = data.title;
  titleCell.font = { size: 16, bold: true };
  titleCell.alignment = { horizontal: 'center' };
  
  // Add date range
  if (data.dateRange) {
    worksheet.mergeCells('A2:E2');
    const dateCell = worksheet.getCell('A2');
    dateCell.value = `Period: ${data.dateRange.start} to ${data.dateRange.end}`;
    dateCell.alignment = { horizontal: 'center' };
  }
  
  // Add summary section
  worksheet.addRow([]);
  worksheet.addRow(['SUMMARY']);
  worksheet.getCell('A4').font = { bold: true };
  
  Object.entries(data.summary).forEach(([key, value]) => {
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
    worksheet.addRow([label, value]);
  });
  
  // Add data table
  worksheet.addRow([]);
  worksheet.addRow(['DETAILED DATA']);
  worksheet.getCell(`A${worksheet.lastRow.number}`).font = { bold: true };
  
  // Add headers
  const headers = Object.keys(data.data[0]);
  const headerRow = worksheet.addRow(headers.map(h => h.toUpperCase()));
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' }
  };
  
  // Add data rows
  data.data.forEach(row => {
    worksheet.addRow(Object.values(row));
  });
  
  // Auto-fit columns
  worksheet.columns.forEach(column => {
    let maxLength = 0;
    column.eachCell({ includeEmpty: true }, cell => {
      const columnLength = cell.value ? cell.value.toString().length : 10;
      if (columnLength > maxLength) {
        maxLength = columnLength;
      }
    });
    column.width = maxLength < 10 ? 10 : maxLength + 2;
  });
  
  await workbook.xlsx.writeFile(filePath);
  
  console.log(`   Excel saved: ${fileName}`);
  return filePath;
};

module.exports = generateReport;