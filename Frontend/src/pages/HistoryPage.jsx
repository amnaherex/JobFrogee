import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { downloadJobResult, getjobs } from "@/services/api";
import { format } from "date-fns";
import {
    BarChart3,
    CheckCircle2,
    Clock,
    Download,
    History,
    Image as ImageIcon,
    Loader2,
    Mail,
    MessageSquare,
    Search,
    Smartphone,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const HistoryPage = () => {
  const [historyJobs, setHistoryJobs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  // ✅ Fetch Logic: Real API + Filter for COMPLETED only
  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getjobs();

      // Handle both array responses or { data: [] } patterns from API
      const allJobs = Array.isArray(response) ? response : response?.data || [];

      // Only show successful, non-cancelled jobs     
      const completedJobs = allJobs.filter(
        (job) => job.status?.toUpperCase() === "COMPLETED", // Remove isCancelled check
      );

      // Sort by latest completedAt first
      setHistoryJobs(
        completedJobs.sort(
          (a, b) =>
            new Date(b.completedAt || b.updatedAt) -
            new Date(a.completedAt || a.updatedAt),
        ),
      );
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // ✅ Download Handler: Uses the service logic we integrated
  const handleDownload = async (jobId) => {
    try {
      setDownloadingId(jobId);
      await downloadJobResult(jobId);
    } catch (error) {
      alert("Download Error: " + error.message);
    } finally {
      setDownloadingId(null);
    }
  };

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
      default:
        return null;
    }
  };

  const filteredHistory = historyJobs.filter(
    (job) =>
      job.payload?.to?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.payload?.reportType?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <History className="h-6 w-6 text-indigo-600" /> System Log History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit trail for all successfully completed tasks.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search completed jobs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white border-slate-200 shadow-sm rounded-xl"
          />
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-indigo-50/50 shadow-lg shadow-indigo-100/30 overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold text-slate-700 py-4">
                Job Category
              </TableHead>
              <TableHead className="font-bold text-slate-700">
                Target / Payload
              </TableHead>
              <TableHead className="font-bold text-slate-700">Status</TableHead>
              <TableHead className="font-bold text-slate-700">
                Completion Time
              </TableHead>
              <TableHead className="font-bold text-slate-700 text-right">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-64 text-center">
                  <Loader2 className="animate-spin mx-auto text-indigo-600 mb-2" />
                  <span className="text-sm text-slate-400">
                    Fetching history logs...
                  </span>
                </TableCell>
              </TableRow>
            ) : filteredHistory.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-64 text-center text-slate-400 font-medium"
                >
                  No successfully completed records found.
                </TableCell>
              </TableRow>
            ) : (
              filteredHistory.map((job) => (
                <TableRow
                  key={job.id}
                  className="hover:bg-slate-50/80 transition-colors border-b border-slate-50 last:border-0"
                >
                  <TableCell>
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
                    <div className="flex flex-col">
                      <span className="text-sm text-slate-700 font-medium truncate max-w-[200px] block">
                        {job.payload?.to ||
                          job.payload?.reportType ||
                          job.payload?.imageUrl ||
                          "Internal Task"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 font-bold text-[10px]">
                      <CheckCircle2 className="h-3 w-3" /> SUCCESS
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-300" />
                      {job.completedAt
                        ? format(new Date(job.completedAt), "HH:mm, MMM d")
                        : "N/A"}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {job.type === "GenerateReport" ||
                    job.type === "CompressImage" ? (
                      <button
                        onClick={() => handleDownload(job._id)}
                        disabled={downloadingId === job._id}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-all border border-indigo-100 shadow-sm active:scale-95 disabled:opacity-50"
                      >
                        {downloadingId === job._id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            FETCHING...
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            {job.type === "GenerateReport"
                              ? "GET REPORT"
                              : "GET IMAGE"}
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest px-2 py-1 bg-slate-50 rounded border border-slate-100">
                        Processed
                      </span>
                    )}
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

export default HistoryPage;
