/**
 * MockDataBanner Component
 * 
 * Displays a banner at the top of the page when mock/sample data is being shown.
 * This helps users understand they're viewing sample data, not real backend data.
 */

import { Database } from 'lucide-react';

export const MockDataBanner = ({ 
  message = "📦 Displaying sample data - Backend unavailable",
  variant = "info" // "info" | "warning" | "success"
}) => {
  const variants = {
    info: "bg-blue-50 border-blue-200 text-blue-800",
    warning: "bg-yellow-50 border-yellow-200 text-yellow-800",
    success: "bg-green-50 border-green-200 text-green-800"
  };

  return (
    <div className={`border-l-4 p-4 mb-4 rounded ${variants[variant]}`}>
      <div className="flex items-center">
        <Database className="h-5 w-5 mr-2" />
        <p className="text-sm font-medium">{message}</p>
      </div>
    </div>
  );
};

export const MockDataIndicator = () => {
  return (
    <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 ml-2">
      <span className="relative flex h-2 w-2 mr-1">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
      </span>
      Mock Data
    </div>
  );
};

export default MockDataBanner;
