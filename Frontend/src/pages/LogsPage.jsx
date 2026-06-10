import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { cancelJob, deleteJob, downloadJobResult, getjobs, retryJob } from "@/services/api";
import { canPerformJobAction } from "@/utils/rbac";
import {
  Activity,
  BarChart3,
  Bell,
  Database,
  Download,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  Trash2,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const LogsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [isRefetching, setIsRefetching] = useState(false);
  
  // Get user role and ID for permission checks
  const { userRole, userId } = useAuth();

  const handleCancel = async (jobId) => {
    try {
      await cancelJob(jobId);
      alert("🚫 Job Cancelled Successfully!");
      fetchLogs(); // List refresh
    } catch (error) {
      alert("Error: " + error.message);
    }
  };

  // LogsPage.jsx
  const handleDownload = async (jobId) => {
    try {
      // We show a loading hint if you want, or just trigger the call
      await downloadJobResult(jobId);
    } catch (error) {
      alert("Download Error: " + error.message);
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;

    console.log('🗑️ Attempting to delete job:', jobId);
    
    try {
      await deleteJob(jobId);
      console.log('✅ Job deleted successfully');
      alert("Job deleted successfully!");
      fetchLogs();
    } catch (error) {
      console.error('❌ Delete failed:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      alert("Error: " + error.message);
    }
  };

  // ✅ Data Fetching Logic
  const fetchLogs = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    else setIsRefetching(true);

    try {
      const response = await getjobs();
      const joblist = Array.isArray(response) ? response : response?.data || [];
      setJobs(joblist);
    } catch (error) {
      console.error("API Error in Logs Page:", error);
    } finally {
      setLoading(false);
      setIsRefetching(false);
    }
  }, []);

  const handleRetry = async (jobId) => {
    try {
      // Add a small local loading state if you want to prevent double clicks
      console.log("Retrying job with ID:", jobId);

      await retryJob(jobId);

      // Success feedback
      alert("Job restarted successfully!");
      fetchLogs();
    } catch (error) {
      // If the error is 'Failed to check ownership',
      // it means the backend found the job but the UIDs didn't match.
      alert("Retry Error: " + error.message);
    }
  };

  // ✅ Simple Polling Effect
  useEffect(() => {
    fetchLogs(true); 

    const interval = setInterval(() => {
      fetchLogs();
    }, 5000); 

    return () => clearInterval(interval); // Cleanup on unmount
  }, [fetchLogs]);

  const getJobIcon = (type) => {
    switch (type) {
      case "SendEmail":
        return <Mail className="h-4 w-4 text-blue-500" />;
      case "SendWhatsapp":
        return <MessageSquare className="h-4 w-4 text-emerald-500" />;
      case "SendSMS":
        return <Smartphone className="h-4 w-4 text-indigo-500" />;
      case "GenerateReport":
        return <BarChart3 className="h-4 w-4 text-amber-500" />;
      case "CompressImage":
        return <ImageIcon className="h-4 w-4 text-purple-500" />;
      case "PushNotification":
        return <Bell className="h-4 w-4 text-amber-600" />;
      case "CleanupLogsJob":
        return <Database className="h-4 w-4 text-slate-600" />;
      default:
        return <Activity className="h-4 w-4 text-slate-400" />;
    }
  };

  const getPriorityBadge = (priority) => {
    if (priority >= 8)
      return (
        <Badge className="bg-rose-50 text-rose-600 border-rose-100 text-[10px] font-bold">
          URGENT
        </Badge>
      );
    if (priority >= 5)
      return (
        <Badge className="bg-amber-50 text-amber-600 border-amber-100 text-[10px] font-bold">
          HIGH
        </Badge>
      );
    return (
      <Badge className="bg-slate-50 text-slate-500 border-slate-100 text-[10px] font-bold">
        NORMAL
      </Badge>
    );
  };

  const filteredJobs = jobs.filter(
    (job) =>
      job.payload?.to?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.status?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <Activity className="h-6 w-6 text-indigo-600" />
            Active System Logs
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
            <RefreshCw
              className={`h-3 w-3 ${isRefetching ? "animate-spin text-indigo-500" : ""}`}
            />
            Auto-syncing every 5s
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-slate-200 shadow-sm rounded-xl"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => fetchLogs(true)}
            className="rounded-xl bg-white shadow-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-indigo-50/50 shadow-lg shadow-indigo-100/30 overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold text-slate-700 py-4">
                Job Type
              </TableHead>
              <TableHead className="font-bold text-slate-700">
                Recipient / Data
              </TableHead>
              <TableHead className="font-bold text-slate-700 text-center">
                Priority
              </TableHead>
              <TableHead className="font-bold text-slate-700">Status</TableHead>
              <TableHead className="font-bold text-slate-700 text-center">
                Retry Progress
              </TableHead>
              <TableHead className="font-bold text-slate-700 text-right">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center">
                  <Loader2 className="animate-spin mx-auto text-indigo-600 mb-2" />
                  <span className="text-sm text-slate-400">
                    Fetching latest logs...
                  </span>
                </TableCell>
              </TableRow>
            ) : filteredJobs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-32 text-center text-slate-400 font-medium"
                >
                  No active jobs found.
                </TableCell>
              </TableRow>
            ) : (
              filteredJobs.map((job, idx) => (
                <TableRow
                  key={job.id || idx}
                  className="group hover:bg-slate-50/80 transition-colors border-b border-slate-50 last:border-0"
                >
                  <TableCell className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white border border-slate-100 shadow-sm rounded-lg">
                        {getJobIcon(job.type)}
                      </div>
                      <span className="font-semibold text-slate-700">
                        {job.type}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-slate-600 font-medium truncate max-w-[200px] block">
                      {job.payload?.to ||
                        job.payload?.reportType ||
                        "Internal Task"}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {getPriorityBadge(job.priority)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`font-bold text-[10px] ${
                        job.status?.toUpperCase() === "RUNNING"
                          ? "bg-blue-50 text-blue-600 border-blue-100 animate-pulse"
                          : job.status?.toUpperCase() === "FAILED"
                            ? "bg-rose-50 text-rose-600 border-rose-100"
                            : job.status?.toUpperCase() === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                              : "bg-amber-50 text-amber-600 border-amber-100"
                      }`}
                    >
                      {job.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400">
                        {job.retryCount || 0}/3
                      </span>
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${job.retryCount >= 2 ? "bg-rose-500" : "bg-indigo-500"}`}
                          style={{
                            width: `${Math.min(((job.retryCount || 0) / 3) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-100  flex-wrap">
                      {/* Action 1: Download - Only for COMPLETED file-type jobs (Reports/Images) */}
                      {job.status === "COMPLETED" &&
                        !job.isCancelled &&
                        (job.type === "GenerateReport" ||
                          job.type === "CompressImage") &&
                        canPerformJobAction(userRole, 'download', job.createdBy, userId) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload(job._id)}
                            className="h-8 gap-2 text-green-600 border-green-100 hover:bg-green-50 transition-all"
                            title="Download result"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        )}

                      {/* Action 2: Retry - Visible if the job failed OR was manually cancelled */}
                      {(job.status?.toUpperCase() === "FAILED" ||
                        job.isCancelled) &&
                        canPerformJobAction(userRole, 'retry', job.createdBy, userId) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRetry(job._id || job.id)}
                          className="h-8 gap-2 text-indigo-600 border-indigo-100 hover:bg-indigo-50 hover:text-indigo-700"
                          title="Retry job"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {/* Action 3: Cancel - Only visible for active jobs that aren't cancelled yet */}
                      {!job.isCancelled &&
                        (job.status === "QUEUED" ||
                          job.status === "RUNNING") &&
                        canPerformJobAction(userRole, 'cancel', job.createdBy, userId) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCancel(job._id)}
                            className="h-8 gap-2 text-orange-600 hover:bg-orange-50"
                            title="Cancel job"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Cancel
                          </Button>
                        )}

                      {/* Action 4: Delete - Standard log removal */}
                      {canPerformJobAction(userRole, 'delete', job.createdBy, userId) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(job._id || job.id)}
                          className="h-8 gap-2 text-red-600 border-red-100 hover:bg-red-50 hover:text-red-700"
                          title="Delete job"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Button>
                      )}
                      
                      {/* Show "No actions" message for viewers on jobs they can't modify */}
                      {userRole === 'viewer' && 
                       !canPerformJobAction(userRole, 'delete', job.createdBy, userId) && (
                        <span className="text-xs text-slate-400 italic">Read-only</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default LogsPage;
