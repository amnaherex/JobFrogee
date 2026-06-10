require('dotenv').config();
const compressImage = require('../jobs/compressImage');

const testCompressImage = async () => {
  console.log('🧪 Testing CompressImage handler...\n');
  
  // Test images (public URLs)
  const TEST_IMAGES = {
    jpeg: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920',
    png: 'https://via.placeholder.com/1920x1080.png',
    large: 'https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=3840'
  };
  
  console.log('═══════════════════════════════════════');
  console.log('Test 1: Basic JPEG Compression');
  console.log('═══════════════════════════════════════\n');
  
  const test1Payload = {
    imageUrl: TEST_IMAGES.jpeg,
    quality: 80
  };
  
  try {
    console.log(`Testing with: ${TEST_IMAGES.jpeg}`);
    const result = await compressImage(test1Payload);
    
    console.log('\n✅ TEST 1 PASSED');
    console.log(`Original: ${(result.originalSize / 1024).toFixed(2)} KB`);
    console.log(`Compressed: ${(result.compressedSize / 1024).toFixed(2)} KB`);
    console.log(`Saved: ${result.compressionRatio}%`);
    console.log(`URL: ${result.compressedUrl}`);
    
  } catch (error) {
    console.log('\n❌ TEST 1 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 2: High Compression (Quality 60)');
  console.log('═══════════════════════════════════════\n');
  
  const test2Payload = {
    imageUrl: TEST_IMAGES.jpeg,
    quality: 60
  };
  
  try {
    const result = await compressImage(test2Payload);
    
    console.log('\n✅ TEST 2 PASSED');
    console.log(`Compression ratio: ${result.compressionRatio}%`);
    console.log(`Quality: ${result.quality}`);
    
  } catch (error) {
    console.log('\n❌ TEST 2 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 3: Resize + Compress');
  console.log('═══════════════════════════════════════\n');
  
  const test3Payload = {
    imageUrl: TEST_IMAGES.large,
    quality: 80,
    maxWidth: 1920,
    maxHeight: 1080
  };
  
  try {
    console.log('Compressing large image with resize...');
    const result = await compressImage(test3Payload);
    
    console.log('\n✅ TEST 3 PASSED');
    console.log(`Original: ${result.originalDimensions.width}x${result.originalDimensions.height}`);
    console.log(`Compressed: ${result.compressedDimensions.width}x${result.compressedDimensions.height}`);
    console.log(`File size reduced: ${result.compressionRatio}%`);
    
  } catch (error) {
    console.log('\n❌ TEST 3 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 4: Convert to WebP');
  console.log('═══════════════════════════════════════\n');
  
  const test4Payload = {
    imageUrl: TEST_IMAGES.jpeg,
    quality: 80,
    format: 'webp'
  };
  
  try {
    console.log('Converting JPEG to WebP...');
    const result = await compressImage(test4Payload);
    
    console.log('\n✅ TEST 4 PASSED');
    console.log(`Format: ${result.format}`);
    console.log(`Compression: ${result.compressionRatio}%`);
    
  } catch (error) {
    console.log('\n❌ TEST 4 FAILED');
    console.error('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 5: Invalid URL (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test5Payload = {
    imageUrl: 'https://invalid-url-that-does-not-exist.com/image.jpg',
    quality: 80
  };
  
  try {
    await compressImage(test5Payload);
    console.log('\n❌ TEST 5 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 5 PASSED - Correctly rejected invalid URL');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('Test 6: Non-image URL (should fail)');
  console.log('═══════════════════════════════════════\n');
  
  const test6Payload = {
    imageUrl: 'https://www.google.com',
    quality: 80
  };
  
  try {
    await compressImage(test6Payload);
    console.log('\n❌ TEST 6 FAILED - Should have thrown error');
  } catch (error) {
    console.log('\n✅ TEST 6 PASSED - Correctly rejected non-image URL');
    console.log('Error:', error.message);
  }
  
  console.log('\n\n═══════════════════════════════════════');
  console.log('All tests completed!');
  console.log('═══════════════════════════════════════');
  console.log('\n💡 Check backend/compressed/ folder for compressed images');
  console.log('💡 Access images via: http://localhost:5000/compressed/[filename]\n');
};

testCompressImage();