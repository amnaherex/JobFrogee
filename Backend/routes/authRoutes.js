const express = require('express');
const router = express.Router();
const User = require('../db/UserModel');
const { authenticate, authorize } = require('../middleware/auth');
const admin = require('../config/firebase');

/**
 * POST /api/auth/register
 * Register a new user (called after Firebase signup)
 * If adminCode matches ADMIN_SECRET_CODE, user becomes admin
 * NOTE: Does NOT use authenticate middleware to avoid creating user as 'user' first
 */
router.post('/register', async (req, res) => {
  try {
    const { firebaseUid, email, name, adminCode } = req.body;
    
    // Verify Firebase token manually (without authenticate middleware)
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    let decodedToken;
    
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token'
      });
    }
    
    // Check if user already exists
    let user = await User.findOne({ firebaseUid: decodedToken.uid });
    
    // Determine role based on admin code
    let role = 'user'; // Default role
    
    console.log('🔐 Admin Code Check:');
    console.log('   Received adminCode:', adminCode);
    console.log('   Expected code:', process.env.ADMIN_SECRET_CODE);
    console.log('   Match:', adminCode === process.env.ADMIN_SECRET_CODE);
    
    if (adminCode && adminCode === process.env.ADMIN_SECRET_CODE) {
      role = 'admin';
      console.log(`👑 ADMIN CODE VERIFIED for: ${email}`);
    } else if (adminCode) {
      console.log(`❌ ADMIN CODE MISMATCH for: ${email}`);
    }
    
    if (user) {
      // User already exists - UPDATE role if admin code provided
      if (role === 'admin' && user.role !== 'admin') {
        user.role = 'admin';
        await user.save();
        console.log(`👑 USER UPGRADED TO ADMIN: ${email}`);
      }
      
      return res.json({
        success: true,
        message: user.role === 'admin' ? 'Admin account ready' : 'User already registered',
        user: {
          _id: user._id,
          email: user.email,
          displayName: user.displayName,
          role: user.role
        }
      });
    }
    
    // Create new user with proper role
    user = new User({
      firebaseUid: decodedToken.uid,
      email: email || decodedToken.email,
      displayName: name || decodedToken.name || email.split('@')[0],
      role,
      isActive: true
    });
    
    await user.save();
    
    console.log(`✅ New user registered: ${email} (role: ${role})`);
    
    res.status(201).json({
      success: true,
      message: `User registered successfully as ${role}`,
      user: {
        _id: user._id,
        email: user.email,
        displayName: user.displayName,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register user'
    });
  }
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        _id: req.user._id,
        email: req.user.email,
        displayName: req.user.displayName,
        role: req.user.role,
        isActive: req.user.isActive,
        createdAt: req.user.createdAt,
        lastLogin: req.user.lastLogin
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user info'
    });
  }
});

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { displayName } = req.body;
    
    if (displayName) {
      req.user.displayName = displayName;
      await req.user.save();
    }
    
    res.json({
      success: true,
      user: {
        _id: req.user._id,
        email: req.user.email,
        displayName: req.user.displayName,
        role: req.user.role
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

/**
 * GET /api/auth/users
 * Get all users (admin only)
 */
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find()
      .select('-__v')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get users'
    });
  }
});

/**
 * PUT /api/auth/users/:id/role
 * Update user role (admin only)
 */
router.put('/users/:id/role', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!['admin', 'user', 'viewer'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role. Must be: admin, user, or viewer'
      });
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    const oldRole = user.role;
    user.role = role;
    await user.save();
    
    console.log(`👑 Role updated by ${req.user.email}: ${user.email} (${oldRole} → ${role})`);
    
    res.json({
      success: true,
      message: `User role updated to ${role}`,
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        oldRole: oldRole
      }
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user role'
    });
  }
});

/**
 * PUT /api/auth/users/:id/status
 * Activate or deactivate user (admin only)
 */
router.put('/users/:id/status', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'isActive must be a boolean value'
      });
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString() && !isActive) {
      return res.status(400).json({
        success: false,
        error: 'You cannot deactivate your own account'
      });
    }
    
    user.isActive = isActive;
    await user.save();
    
    const action = isActive ? 'activated' : 'deactivated';
    console.log(`🔐 User ${action} by ${req.user.email}: ${user.email}`);
    
    res.json({
      success: true,
      message: `User ${action} successfully`,
      user: {
        _id: user._id,
        email: user.email,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user status'
    });
  }
});

module.exports = router;