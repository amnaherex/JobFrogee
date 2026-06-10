/**
 * API Configuration Constants
 * Base URL for backend API endpoints
 */

export const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// WebSocket URL (replace http with ws)
export const WS_URL = BASE_URL.replace(/^http/, 'ws');

// Other constants can be added here as needed
export const ENDPOINTS = {
  AUTH: {
    ME: `${BASE_URL}/api/auth/me`,
    LOGIN: `${BASE_URL}/api/auth/login`,
    LOGOUT: `${BASE_URL}/api/auth/logout`,
    PROFILE: `${BASE_URL}/api/auth/profile`,
    USERS: `${BASE_URL}/api/auth/users`,
  },
  JOBS: {
    BASE: `${BASE_URL}/api/jobs`,
    TYPES: `${BASE_URL}/api/jobs/types`,
  },
  LOGS: `${BASE_URL}/api/logs`,
};

// Alias for backward compatibility
export const API_ENDPOINTS = ENDPOINTS;

// Firebase Configuration (if needed)
export const firebaseConfig = {
  apiKey: "AIzaSyC-tI8URV6-ltu-97fQBP75Blpjc5252hE",
  authDomain: "jobforge-259c2.firebaseapp.com",
  projectId: "jobforge-259c2",
  storageBucket: "jobforge-259c2.firebasestorage.app",
  messagingSenderId: "1006591808634",
  appId: "1:1006591808634:web:019910867ae47fdb1d17c3",
  measurementId: "G-9Y01QRGDGT"
};

// Application Constants
export const APP_CONFIG = {
  USE_MOCK_DATA: import.meta.env.VITE_USE_MOCK_DATA === 'true',
  ENABLE_MOCK_FALLBACK: true, // Auto-fallback to mock data when backend unavailable
  POLLING_INTERVAL: 10000, // 10 seconds
  CHART_REFRESH_INTERVAL: 30000, // 30 seconds
};

// Status Constants
export const JOB_STATUS = {
  COMPLETED: 'COMPLETED',
  RUNNING: 'RUNNING',
  QUEUED: 'QUEUED',
  FAILED: 'FAILED',
};

export const PRIORITY_LEVELS = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

