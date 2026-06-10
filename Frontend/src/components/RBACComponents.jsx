/**
 * Role-Based Access Control Components
 * Conditional rendering based on user permissions
 */

import { useAuth } from '@/contexts/AuthContext';
import { canPerformJobAction, hasPermission, isAdmin, isViewer } from '@/utils/rbac';
import React from 'react';

/**
 * Show content only if user has required permission
 */
export const RequirePermission = ({ permission, children, fallback = null }) => {
  const { userRole } = useAuth();

  if (hasPermission(userRole, permission)) {
    return <>{children}</>;
  }

  return fallback;
};

/**
 * Show content only if user has one of the required roles
 */
export const RequireRole = ({ roles, children, fallback = null }) => {
  const { userRole } = useAuth();

  if (Array.isArray(roles) ? roles.includes(userRole) : roles === userRole) {
    return <>{children}</>;
  }

  return fallback;
};

/**
 * Show content only for admin users
 */
export const AdminOnly = ({ children, fallback = null }) => {
  const { userRole } = useAuth();

  if (isAdmin(userRole)) {
    return <>{children}</>;
  }

  return fallback;
};

/**
 * Show content only for non-viewer users (admin + user)
 */
export const CanModify = ({ children, fallback = null }) => {
  const { userRole } = useAuth();

  if (!isViewer(userRole)) {
    return <>{children}</>;
  }

  return fallback;
};

/**
 * Show content based on job ownership and action permission
 */
export const CanPerformJobAction = ({ 
  action, 
  jobOwnerId, 
  children, 
  fallback = null 
}) => {
  const { userRole, userId } = useAuth();

  if (canPerformJobAction(userRole, action, jobOwnerId, userId)) {
    return <>{children}</>;
  }

  return fallback;
};

/**
 * Disable button/input based on permission
 */
export const DisableIfNoPermission = ({ 
  permission, 
  children, 
  disabledMessage = "You don't have permission to perform this action" 
}) => {
  const { userRole } = useAuth();
  const hasAccess = hasPermission(userRole, permission);

  return React.cloneElement(children, {
    disabled: !hasAccess,
    title: !hasAccess ? disabledMessage : undefined,
    className: `${children.props.className} ${!hasAccess ? 'opacity-50 cursor-not-allowed' : ''}`
  });
};

/**
 * Show role badge
 */
export const RoleBadge = ({ role, className = '' }) => {
  const colors = {
    admin: 'bg-red-100 text-red-800 border-red-200',
    user: 'bg-blue-100 text-blue-800 border-blue-200',
    viewer: 'bg-gray-100 text-gray-800 border-gray-200'
  };

  const icons = {
    admin: '👑',
    user: '👤',
    viewer: '👁️'
  };

  const names = {
    admin: 'Admin',
    user: 'User',
    viewer: 'Viewer'
  };

  return (
    <span 
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[role] || colors.user} ${className}`}
    >
      <span className="mr-1">{icons[role]}</span>
      {names[role] || role}
    </span>
  );
};

/**
 * Hook to check permissions
 */
export const usePermission = () => {
  const { userRole, userId } = useAuth();

  return {
    hasPermission: (permission) => hasPermission(userRole, permission),
    canPerformJobAction: (action, jobOwnerId) => 
      canPerformJobAction(userRole, action, jobOwnerId, userId),
    isAdmin: () => isAdmin(userRole),
    isViewer: () => isViewer(userRole),
  };
};
