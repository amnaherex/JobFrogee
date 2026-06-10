const admin = require('../config/firebase');
const User = require('../db/UserModel');

/**
 * Verify Firebase ID Token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    
    // Verify Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    
    // Get or create user in database
    let user = await User.findOne({ firebaseUid: decodedToken.uid });
    
    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        firebaseUid: decodedToken.uid,
        email: decodedToken.email,
        displayName: decodedToken.name || decodedToken.email.split('@')[0],
        role: 'user' // Default role
      });
      await user.save();
      console.log(`✅ New user created: ${user.email}`);
    }
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated',
        code: 'ACCOUNT_DEACTIVATED'
      });
    }
    
    // Attach user to request
    req.user = user;
    next();
    
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token',
      code: 'INVALID_TOKEN'
    });
  }
};

/**
 * Check if user has required role
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
        code: 'FORBIDDEN'
      });
    }
    
    next();
  };
};

/**
 * Check if user owns the resource or is admin/viewer
 * @param {boolean} allowViewer - If true, viewers can access (read-only)
 */
const checkOwnership = (allowViewer = false) => {
  return async (req, res, next) => {
    try {
      const { Job } = require('../db/JobModel');
      
      console.log('🔍 Checking ownership for job:', req.params.id);
      console.log('👤 User role:', req.user.role);
      console.log('📧 User email:', req.user.email);
      
      const job = await Job.findById(req.params.id);
      
      if (!job) {
        console.log('❌ Job not found:', req.params.id);
        return res.status(404).json({
          success: false,
          error: 'Job not found'
        });
      }
      
      console.log('✅ Job found:', job._id, 'userId:', job.userId);
      
      // Admin can access any job
      if (req.user.role === 'admin') {
        console.log('👑 Admin access granted');
        req.job = job; // Attach job to request
        return next();
      }
      
      // Viewer can access if allowed (read-only operations)
      if (allowViewer && req.user.role === 'viewer') {
        req.job = job; // Attach job to request
        return next();
      }
      
      // User can only access own jobs
      if (!job.userId) {
        // Old job without userId - deny access for regular users
        return res.status(403).json({
          success: false,
          error: 'Cannot verify ownership of this job. Please contact an admin.',
          code: 'FORBIDDEN'
        });
      }

      // Compare using .equals() for MongoDB ObjectIds
      const jobUserId = job.userId.toString();
      const requestUserId = req.user._id.toString();
      
      console.log('🔍 Comparing IDs:');
      console.log('   Job userId:', jobUserId);
      console.log('   Request user._id:', requestUserId);
      
      if (jobUserId !== requestUserId) {
        console.log('❌ ID mismatch - access denied');
        return res.status(403).json({
          success: false,
          error: 'Access denied. You can only access your own jobs.',
          code: 'FORBIDDEN'
        });
      }
      
      console.log('✅ Ownership verified');
      req.job = job; // Attach job to request
      next();
      
    } catch (error) {
      console.error('❌ Ownership check error:', error.message);
      console.error('Stack:', error.stack);
      console.error('Job ID:', req.params.id);
      console.error('User:', req.user?.email);
      res.status(500).json({
        success: false,
        error: 'Failed to check ownership',
        details: error.message
      });
    }
  };
};

module.exports = {
  authenticate,
  authorize,
  checkOwnership
};