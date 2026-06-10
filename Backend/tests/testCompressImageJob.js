require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const testCompressImageJob = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    console.log('═══════════════════════════════════════');
    console.log('Creating Image Compression Jobs');
    console.log('═══════════════════════════════════════\n');
    
    // Test 1: Basic compression
    console.log('1. Creating basic image compression job...');
    const job1 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920',
        quality: 80
      }
    });
    
    console.log(`   ✅ Job created: ${job1._id}`);
    
    // Test 2: High compression
    console.log('\n2. Creating high compression job (quality 50)...');
    const job2 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=3840',
        quality: 50
      }
    });
    
    console.log(`   ✅ Job created: ${job2._id}`);
    
    // Test 3: Resize + compress
    console.log('\n3. Creating resize + compress job...');
    const job3 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=3840',
        quality: 80,
        maxWidth: 1920,
        maxHeight: 1080
      }
    });
    
    console.log(`   ✅ Job created: ${job3._id}`);
    
    // Test 4: Convert to WebP
    console.log('\n4. Creating WebP conversion job...');
    const job4 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920',
        quality: 80,
        format: 'webp'
      }
    });
    
    console.log(`   ✅ Job created: ${job4._id}`);
    
    // Test 5: High priority compression
    console.log('\n5. Creating HIGH PRIORITY compression job...');
    const job5 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920',
        quality: 90,
        maxWidth: 800
      },
      priority: 10
    });
    
    console.log(`   ✅ Job created: ${job5._id}`);
    console.log(`   Priority: ${job5.priority} (will execute first)`);
    
    // Test 6: Delayed compression
    const futureTime = new Date(Date.now() + 45000); // 45 seconds
    console.log('\n6. Creating DELAYED compression job...');
    const job6 = await Job.create({
      type: 'CompressImage',
      payload: {
        imageUrl: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=2000',
        quality: 75
      },
      scheduledFor: futureTime
    });
    
    console.log(`   ✅ Job created: ${job6._id}`);
    console.log(`   Scheduled for: ${futureTime.toISOString()}`);
    console.log(`   Will execute in: 45 seconds`);
    
    console.log('\n\n═══════════════════════════════════════');
    console.log('Summary');
    console.log('═══════════════════════════════════════');
    console.log(`Total jobs created: 6`);
    console.log(`\n📊 Jobs will be processed by scheduler and worker`);
    console.log(`Compressed images saved in: backend/compressed/`);
    console.log(`\nMonitor jobs:`);
    console.log(`   http://localhost:5000/api/jobs?type=CompressImage`);
    console.log(`\nView compressed images (after completion):`);
    console.log(`   Check result.compressedUrl in job details`);
    console.log(`\n⚠️ Note: Job 5 (priority 10) will execute before others`);
    console.log(`⚠️ Note: Job 6 will wait 45 seconds before executing\n`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

testCompressImageJob();