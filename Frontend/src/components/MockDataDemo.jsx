/**
 * Example Component: MockDataDemo
 * 
 * This demonstrates how to use the mock data system in your components.
 * You can use this as a reference or copy the pattern to your own components.
 */

import { MockDataBanner, MockDataIndicator } from '../components/MockDataBanner';
import { useMockData } from '../hooks/useMockData';
import { getjobs } from '../services/api';
import { MOCK_JOBS, MOCK_STATS, generateMockChartData } from '../utils/mockData';

export default function MockDataDemo() {
  // Example 1: Using the custom hook with automatic fallback
  const { 
    data: jobs, 
    loading, 
    error, 
    isMockData,
    refetch 
  } = useMockData(
    getjobs,           // Real API function
    MOCK_JOBS,         // Fallback mock data
    { 
      enableMock: true,      // Enable mock data fallback
      autoFetch: true,       // Auto-fetch on mount
      refreshInterval: null  // No auto-refresh (set to 10000 for 10s refresh)
    }
  );

  // Example 2: Generate chart data
  const chartData = generateMockChartData(7); // Last 7 days

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Show banner when using mock data */}
      {isMockData && (
        <MockDataBanner 
          message="📦 Backend unavailable - Displaying sample data for demonstration"
          variant="info"
        />
      )}

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          Mock Data Demo
          {isMockData && <MockDataIndicator />}
        </h1>
        <button
          onClick={refetch}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
          Refresh Data
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Completed"
          value={MOCK_STATS.completed}
          color="green"
        />
        <StatCard
          title="Running"
          value={MOCK_STATS.running}
          color="blue"
        />
        <StatCard
          title="Queued"
          value={MOCK_STATS.queued}
          color="yellow"
        />
        <StatCard
          title="Failed"
          value={MOCK_STATS.failed}
          color="red"
        />
      </div>

      {/* Jobs List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Recent Jobs</h2>
          <p className="text-sm text-gray-500">
            {isMockData ? 'Sample jobs data' : 'Live data from backend'}
          </p>
        </div>
        <div className="divide-y">
          {jobs?.slice(0, 5).map((job) => (
            <JobItem key={job._id} job={job} />
          ))}
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">💡 How to Use Mock Data</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>✅ Mock data automatically loads when backend is unavailable</li>
          <li>✅ Switch to real data by starting your backend server</li>
          <li>✅ Use the "Refresh Data" button to retry backend connection</li>
          <li>✅ Check <code className="bg-blue-100 px-1 rounded">MOCK_DATA_GUIDE.md</code> for full documentation</li>
        </ul>
      </div>
    </div>
  );
}

// Helper Components
const StatCard = ({ title, value, color }) => {
  const colors = {
    green: 'bg-green-100 text-green-800 border-green-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    red: 'bg-red-100 text-red-800 border-red-200',
  };

  return (
    <div className={`border rounded-lg p-4 ${colors[color]}`}>
      <div className="text-sm font-medium opacity-80">{title}</div>
      <div className="text-3xl font-bold mt-2">{value}</div>
    </div>
  );
};

const JobItem = ({ job }) => {
  const statusColors = {
    COMPLETED: 'bg-green-100 text-green-800',
    RUNNING: 'bg-blue-100 text-blue-800',
    QUEUED: 'bg-yellow-100 text-yellow-800',
    FAILED: 'bg-red-100 text-red-800',
  };

  return (
    <div className="p-4 hover:bg-gray-50 transition">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium">{job.type}</div>
          <div className="text-sm text-gray-500">
            {new Date(job.createdAt).toLocaleString()}
          </div>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[job.status]}`}>
          {job.status}
        </span>
      </div>
    </div>
  );
};
