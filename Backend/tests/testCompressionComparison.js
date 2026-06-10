require('dotenv').config();
const mongoose = require('mongoose');
const { Job } = require('../db/JobModel');

const testBatchCompression = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');
    
    console.log('═══════════════════════════════════════');
    console.log('Batch Image Compression Test');
    console.log('═══════════════════════════════════════\n');
    
    // List of images to compress
    const images = [
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920',
      'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=1920',
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1920',
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920',
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920'
    ];
    
    console.log(`Creating ${images.length} compression jobs...\n`);
    
    const jobs = [];
    
    for (let i = 0; i < images.length; i++) {
      const job = await Job.create({
        type: 'CompressImage',
        payload: {
          imageUrl: images[i],
          quality: 80,
          maxWidth: 1920,
          maxHeight: 1080
        }
      });
      
      jobs.push(job);
      console.log(`${i + 1}. Job created: ${job._id}`);
    }
    
    console.log(`\n✅ All ${jobs.length} jobs created`);
    console.log(`\n📊 With 3 concurrent workers, these should process in parallel`);
    console.log(`Expected time: ~${Math.ceil(jobs.length / 3)} rounds of processing`);
    console.log(`\nMonitor progress: http://localhost:5000/api/jobs?type=CompressImage\n`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

testBatchCompression();