/**
 * Custom Hook: useMockData
 * 
 * This hook allows components to gracefully fall back to mock data
 * when the backend is unavailable. It's completely optional and non-breaking.
 * 
 * Usage:
 * const { data, loading, error, isMockData } = useMockData(apiFunction, mockData);
 */

import { useEffect, useState } from 'react';

export const useMockData = (fetchFunction, mockData, options = {}) => {
  const {
    enableMock = true,        // Enable mock data fallback
    autoFetch = true,          // Auto-fetch on mount
    refreshInterval = null,    // Auto-refresh interval in ms
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(autoFetch);
  const [error, setError] = useState(null);
  const [isMockData, setIsMockData] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Try to fetch real data
      const result = await fetchFunction();
      setData(result);
      setIsMockData(false);
      setLoading(false);
      return result;
    } catch (err) {
      console.warn('⚠️ API call failed:', err.message);
      
      // Fall back to mock data if enabled
      if (enableMock && mockData) {
        console.log('📦 Using mock data as fallback');
        setData(mockData);
        setIsMockData(true);
        setError(null); // Clear error since we have fallback
      } else {
        setError(err);
        setData(null);
      }
      
      setLoading(false);
      return mockData;
    }
  };

  useEffect(() => {
    if (autoFetch) {
      fetchData();
    }

    // Set up auto-refresh if specified
    let intervalId;
    if (refreshInterval && refreshInterval > 0) {
      intervalId = setInterval(fetchData, refreshInterval);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [autoFetch, refreshInterval]);

  return {
    data,
    loading,
    error,
    isMockData,
    refetch: fetchData,
  };
};

/**
 * Hook for development mode mock data
 * Only returns mock data in development environment
 */
export const useDevMockData = (mockData) => {
  const isDevelopment = import.meta.env.MODE === 'development';
  
  return {
    data: isDevelopment ? mockData : null,
    isMockData: isDevelopment,
    isDevelopment,
  };
};
