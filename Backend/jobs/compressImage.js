const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Create compressed images directory
const compressedDir = path.join(__dirname, '../compressed');
if (!fs.existsSync(compressedDir)) {
  fs.mkdirSync(compressedDir, { recursive: true });
}

/**
 * Compress and optimize image
 * @param {Object} payload - Image compression configuration
 * @param {string} payload.imageUrl - URL of image to compress
 * @param {number} payload.quality - Quality (1-100, default: 80)
 * @param {string} payload.format - Output format: jpeg | png | webp (default: original)
 * @param {number} payload.maxWidth - Max width in pixels (optional)
 * @param {number} payload.maxHeight - Max height in pixels (optional)
 * @throws {Error} If compression fails
 */
const compressImage = async (payload) => {
  const { imageUrl, quality, format, maxWidth, maxHeight } = payload;
  
  console.log(`🖼️ Compressing image from ${imageUrl}...`);
  
  try {
    // Validate required fields
    if (!imageUrl) {
      throw new Error('Missing required field: imageUrl');
    }
    
    // Validate URL format
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      throw new Error('imageUrl must be a valid HTTP/HTTPS URL');
    }
    
    // Validate quality
    const compressionQuality = quality || 80;
    if (compressionQuality < 1 || compressionQuality > 100) {
      throw new Error('Quality must be between 1 and 100');
    }
    
    // Validate format
    const validFormats = ['jpeg', 'png', 'webp'];
    if (format && !validFormats.includes(format)) {
      throw new Error(`Invalid format. Must be one of: ${validFormats.join(', ')}`);
    }
    
    // Download image
    console.log('   Downloading image...');
    const imageBuffer = await downloadImage(imageUrl);
    const originalSize = imageBuffer.length;
    console.log(`   Original size: ${(originalSize / 1024).toFixed(2)} KB`);
    
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    console.log(`   Original dimensions: ${metadata.width}x${metadata.height}`);
    console.log(`   Original format: ${metadata.format}`);
    
    // Determine output format
    const outputFormat = format || metadata.format;
    
    // Create sharp instance
    let image = sharp(imageBuffer);
    
    // Resize if dimensions specified
    if (maxWidth || maxHeight) {
      image = image.resize({
        width: maxWidth,
        height: maxHeight,
        fit: 'inside', // Maintain aspect ratio
        withoutEnlargement: true // Don't upscale
      });
      console.log(`   Resizing to max: ${maxWidth || 'auto'}x${maxHeight || 'auto'}`);
    }
    
    // Apply format-specific compression
    if (outputFormat === 'jpeg' || outputFormat === 'jpg') {
      image = image.jpeg({
        quality: compressionQuality,
        progressive: true,
        mozjpeg: true // Better compression
      });
    } else if (outputFormat === 'png') {
      image = image.png({
        quality: compressionQuality,
        compressionLevel: 9, // Max compression
        progressive: true
      });
    } else if (outputFormat === 'webp') {
      image = image.webp({
        quality: compressionQuality,
        lossless: false
      });
    }
    
    // Compress image
    console.log(`   Compressing (quality: ${compressionQuality})...`);
    const compressedBuffer = await image.toBuffer();
    const compressedSize = compressedBuffer.length;
    
    // Calculate compression ratio
    const compressionRatio = ((1 - compressedSize / originalSize) * 100).toFixed(2);
    
    console.log(`   Compressed size: ${(compressedSize / 1024).toFixed(2)} KB`);
    console.log(`   Saved: ${compressionRatio}%`);
    
    // Get final metadata
    const compressedMetadata = await sharp(compressedBuffer).metadata();
    
    // Save compressed image
    const timestamp = Date.now();
    const fileName = `compressed-${timestamp}.${outputFormat}`;
    const filePath = path.join(compressedDir, fileName);
    
    await sharp(compressedBuffer).toFile(filePath);
    
    // Generate public URL
    const compressedUrl = `http://localhost:5000/compressed/${fileName}`;
    
    console.log(`✅ Image compressed successfully!`);
    console.log(`   File: ${fileName}`);
    
    return {
      success: true,
      originalUrl: imageUrl,
      compressedUrl: compressedUrl,
      filePath: filePath,
      fileName: fileName,
      originalSize: originalSize,
      compressedSize: compressedSize,
      compressionRatio: parseFloat(compressionRatio),
      savedBytes: originalSize - compressedSize,
      originalDimensions: {
        width: metadata.width,
        height: metadata.height
      },
      compressedDimensions: {
        width: compressedMetadata.width,
        height: compressedMetadata.height
      },
      format: outputFormat,
      quality: compressionQuality,
      compressedAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Failed to compress image:', error.message);
    
    // Handle specific errors
    if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
      throw new Error('Failed to download image: URL not reachable');
    } else if (error.message.includes('Input buffer')) {
      throw new Error('Invalid image file or corrupted data');
    } else if (error.message.includes('unsupported')) {
      throw new Error('Unsupported image format');
    }
    
    throw error;
  }
};

/**
 * Download image from URL
 */
const downloadImage = (url) => {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    
    protocol.get(url, (response) => {
      // Check status code
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download image: HTTP ${response.statusCode}`));
        return;
      }
      
      // Check content type
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.startsWith('image/')) {
        reject(new Error(`URL does not point to an image. Content-Type: ${contentType}`));
        return;
      }
      
      const chunks = [];
      
      response.on('data', (chunk) => {
        chunks.push(chunk);
      });
      
      response.on('end', () => {
        const buffer = Buffer.concat(chunks);
        
        // Check if buffer is valid
        if (buffer.length === 0) {
          reject(new Error('Downloaded image is empty'));
          return;
        }
        
        resolve(buffer);
      });
      
    }).on('error', (error) => {
      reject(new Error(`Download failed: ${error.message}`));
    });
  });
};

module.exports = compressImage;