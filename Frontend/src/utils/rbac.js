/**
 * Role-Based Access Control (RBAC) Utilities
 * Defines permissions for admin, user, and viewer roles
 */

// Role constants
export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  VIEWER: 'viewer'
};

// Permission definitions
export const PERMISSIONS = {
  // Job permissions
  JOB_CREATE: 'job:create',
  JOB_VIEW_ALL: 'job:view_all',
  JOB_VIEW_OWN: 'job:view_own',
  JOB_EDIT_ALL: 'job:edit_all',
  JOB_EDIT_OWN: 'job:edit_own',
  JOB_DELETE_ALL: 'job:delete_all',
  JOB_DELETE_OWN: 'job:delete_own',
  JOB_CANCEL_ALL: 'job:cancel_all',
  JOB_CANCEL_OWN: 'job:cancel_own',
  JOB_RETRY_ALL: 'job:retry_all',
  JOB_RETRY_OWN: 'job:retry_own',
  JOB_DOWNLOAD_ALL: 'job:download_all',
  JOB_DOWNLOAD_OWN: 'job:download_own',

  // User management permissions
  USER_VIEW_ALL: 'user:view_all',
  USER_VIEW_OWN: 'user:view_own',
  USER_EDIT_ALL: 'user:edit_all',
  USER_EDIT_OWN: 'user:edit_own',
  USER_MANAGE_ROLES: 'user:manage_roles',
  USER_DEACTIVATE: 'user:deactivate',

  // Logs & monitoring permissions
  LOGS_VIEW_SYSTEM: 'logs:view_system',
  LOGS_VIEW_OWN: 'logs:view_own',
  LOGS_DELETE: 'logs:delete',
  LOGS_DOWNLOAD: 'logs:download',

  // Analytics permissions
  ANALYTICS_VIEW_ALL: 'analytics:view_all',
  ANALYTICS_VIEW_OWN: 'analytics:view_own',
  ANALYTICS_EXPORT: 'analytics:export',

  // System configuration permissions
  SYSTEM_CONFIG_VIEW: 'system:config_view',
  SYSTEM_CONFIG_EDIT: 'system:config_edit',
  SYSTEM_WORKER_MANAGE: 'system:worker_manage',
};

// Role to permissions mapping
const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    // Admin has ALL permissions
    PERMISSIONS.JOB_CREATE,
    PERMISSIONS.JOB_VIEW_ALL,
    PERMISSIONS.JOB_VIEW_OWN,
    PERMISSIONS.JOB_EDIT_ALL,
    PERMISSIONS.JOB_EDIT_OWN,
    PERMISSIONS.JOB_DELETE_ALL,
    PERMISSIONS.JOB_DELETE_OWN,
    PERMISSIONS.JOB_CANCEL_ALL,
    PERMISSIONS.JOB_CANCEL_OWN,
    PERMISSIONS.JOB_RETRY_ALL,
    PERMISSIONS.JOB_RETRY_OWN,
    PERMISSIONS.JOB_DOWNLOAD_ALL,
    PERMISSIONS.JOB_DOWNLOAD_OWN,
    PERMISSIONS.USER_VIEW_ALL,
    PERMISSIONS.USER_VIEW_OWN,
    PERMISSIONS.USER_EDIT_ALL,
    PERMISSIONS.USER_EDIT_OWN,
    PERMISSIONS.USER_MANAGE_ROLES,
    PERMISSIONS.USER_DEACTIVATE,
    PERMISSIONS.LOGS_VIEW_SYSTEM,
    PERMISSIONS.LOGS_VIEW_OWN,
    PERMISSIONS.LOGS_DELETE,
    PERMISSIONS.LOGS_DOWNLOAD,
    PERMISSIONS.ANALYTICS_VIEW_ALL,
    PERMISSIONS.ANALYTICS_VIEW_OWN,
    PERMISSIONS.ANALYTICS_EXPORT,
    PERMISSIONS.SYSTEM_CONFIG_VIEW,
    PERMISSIONS.SYSTEM_CONFIG_EDIT,
    PERMISSIONS.SYSTEM_WORKER_MANAGE,
  ],

  [ROLES.USER]: [
    // User can manage own jobs
    PERMISSIONS.JOB_CREATE,
    PERMISSIONS.JOB_VIEW_OWN,
    PERMISSIONS.JOB_EDIT_OWN,
    PERMISSIONS.JOB_DELETE_OWN,
    PERMISSIONS.JOB_CANCEL_OWN,
    PERMISSIONS.JOB_RETRY_OWN,
    PERMISSIONS.JOB_DOWNLOAD_OWN,
    PERMISSIONS.USER_VIEW_OWN,
    PERMISSIONS.USER_EDIT_OWN,
    PERMISSIONS.LOGS_VIEW_OWN,
    PERMISSIONS.ANALYTICS_VIEW_OWN,
  ],

  [ROLES.VIEWER]: [
    // Viewer has read-only access to all jobs
    PERMISSIONS.JOB_VIEW_ALL,
    PERMISSIONS.JOB_VIEW_OWN,
    PERMISSIONS.JOB_DOWNLOAD_ALL,
    PERMISSIONS.JOB_DOWNLOAD_OWN,
    PERMISSIONS.USER_VIEW_OWN,
    PERMISSIONS.LOGS_VIEW_SYSTEM,
    PERMISSIONS.LOGS_VIEW_OWN,
    PERMISSIONS.LOGS_DOWNLOAD,
    PERMISSIONS.ANALYTICS_VIEW_ALL,
    PERMISSIONS.ANALYTICS_VIEW_OWN,
    PERMISSIONS.ANALYTICS_EXPORT,
  ],
};

/**
 * Check if a user has a specific permission
 * @param {string} userRole - User's role (admin, user, viewer)
 * @param {string} permission - Permission to check
 * @returns {boolean} - Whether user has permission
 */
export const hasPermission = (userRole, permission) => {
  if (!userRole) return false;
  
  const rolePermissions = ROLE_PERMISSIONS[userRole] || [];
  return rolePermissions.includes(permission);
};

/**
 * Check if user can perform action on a job
 * @param {string} userRole - User's role
 * @param {string} action - Action to perform (view, edit, delete, cancel, retry)
 * @param {string} jobOwnerId - Job owner's user ID
 * @param {string} currentUserId - Current user's ID
 * @returns {boolean} - Whether user can perform action
 */
export const canPerformJobAction = (userRole, action, jobOwnerId, currentUserId) => {
  // Admin can do everything
  if (userRole === ROLES.ADMIN) {
    return true;
  }

  // Map actions to permissions
  const actionPermissionMap = {
    view: {
      all: PERMISSIONS.JOB_VIEW_ALL,
      own: PERMISSIONS.JOB_VIEW_OWN
    },
    edit: {
      all: PERMISSIONS.JOB_EDIT_ALL,
      own: PERMISSIONS.JOB_EDIT_OWN
    },
    delete: {
      all: PERMISSIONS.JOB_DELETE_ALL,
      own: PERMISSIONS.JOB_DELETE_OWN
    },
    cancel: {
      all: PERMISSIONS.JOB_CANCEL_ALL,
      own: PERMISSIONS.JOB_CANCEL_OWN
    },
    retry: {
      all: PERMISSIONS.JOB_RETRY_ALL,
      own: PERMISSIONS.JOB_RETRY_OWN
    },
    download: {
      all: PERMISSIONS.JOB_DOWNLOAD_ALL,
      own: PERMISSIONS.JOB_DOWNLOAD_OWN
    }
  };

  const permissions = actionPermissionMap[action];
  if (!permissions) return false;

  // Check if user has permission for all jobs
  if (hasPermission(userRole, permissions.all)) {
    return true;
  }

  // Check if user has permission for own jobs and is the owner
  if (hasPermission(userRole, permissions.own) && jobOwnerId === currentUserId) {
    return true;
  }

  return false;
};

/**
 * Check if user is admin
 * @param {string} userRole - User's role
 * @returns {boolean}
 */
export const isAdmin = (userRole) => {
  return userRole === ROLES.ADMIN;
};

/**
 * Check if user is viewer
 * @param {string} userRole - User's role
 * @returns {boolean}
 */
export const isViewer = (userRole) => {
  return userRole === ROLES.VIEWER;
};

/**
 * Check if user is regular user
 * @param {string} userRole - User's role
 * @returns {boolean}
 */
export const isUser = (userRole) => {
  return userRole === ROLES.USER;
};

/**
 * Get user-friendly role name
 * @param {string} role - Role key
 * @returns {string} - Display name
 */
export const getRoleDisplayName = (role) => {
  const names = {
    [ROLES.ADMIN]: '👑 Admin',
    [ROLES.USER]: '👤 User',
    [ROLES.VIEWER]: '👁️ Viewer'
  };
  return names[role] || role;
};

/**
 * Get role badge color
 * @param {string} role - Role key
 * @returns {string} - Tailwind color class
 */
export const getRoleBadgeColor = (role) => {
  const colors = {
    [ROLES.ADMIN]: 'bg-red-100 text-red-800 border-red-200',
    [ROLES.USER]: 'bg-blue-100 text-blue-800 border-blue-200',
    [ROLES.VIEWER]: 'bg-gray-100 text-gray-800 border-gray-200'
  };
  return colors[role] || 'bg-gray-100 text-gray-800 border-gray-200';
};
