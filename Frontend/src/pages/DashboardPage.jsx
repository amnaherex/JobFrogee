import { WS_URL } from "@/lib/constants";
import { getjobs } from "@/services/api";
import {
    CategoryScale,
    Chart as ChartJS,
    Filler,
    Legend,
    LinearScale,
    LineElement,
    PointElement,
    Title,
    Tooltip,
} from "chart.js";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import {
    Activity,
    RefreshCw,
    Share2,
    Terminal as TerminalIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Line } from "react-chartjs-2";
import { StatusCard } from "../components/Dashboard/StatusCard";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

export default function DashboardPage() {
  const [loading, setLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [stats, setStats] = useState({
    completed: 0,
    running: 0,
    queued: 0,
    failed: 0,
  });
  const [terminalLogs, setTerminalLogs] = useState([
    { id: 1, msg: "[system] Initializing monitoring...", type: "info" },
  ]);

  const socketRef = useRef(null);
  const pollingRef = useRef(null);
  const auth = getAuth();

  const addLog = useCallback((msg, type = "default") => {
    const timestamp = new Date().toLocaleTimeString();
    setTerminalLogs((prev) => [
      { id: Date.now(), msg: `[${timestamp}] ${msg}`, type },
      ...prev.slice(0, 9),
    ]);
  }, []);

  const processJobs = useCallback(
    (data, source = "ws") => {
      const joblist = Array.isArray(data) ? data : data?.data || [];
      const counts = {
        completed: joblist.filter(
          (j) => j.status?.toUpperCase() === "COMPLETED",
        ).length,
        running: joblist.filter((j) => j.status?.toUpperCase() === "RUNNING")
          .length,
        queued: joblist.filter((j) => j.status?.toUpperCase() === "QUEUED")
          .length,
        failed: joblist.filter((j) => j.status?.toUpperCase() === "FAILED")
          .length,
      };
      setStats(counts);
      setLastUpdated(new Date());
      if (source === "ws")
        addLog(`Update received: ${joblist.length} active tasks`, "success");
    },
    [addLog],
  );

  const fetchstats = async () => {
    setLoading(true);
    try {
      const response = await getjobs();
      processJobs(response, "polling");
    } catch (error) {
      addLog("Polling failed: Server unreachable", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Initial Data Load
    fetchstats();

    const startPolling = () => {
      if (pollingRef.current) return;
      addLog("Switching to HTTP Polling mode", "warn");
      fetchstats();
      pollingRef.current = setInterval(fetchstats, 5000);
    };

    const stopPolling = () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };

    const connectWS = async (user) => {
      if (socketRef.current?.readyState === WebSocket.OPEN) return;
      try {
        const token = await user.getIdToken();
        const wsUrl = `${WS_URL}?token=${token}`;
        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onopen = () => {
          setIsLive(true);
          stopPolling();
        };

        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === "JOB_UPDATE") {
              processJobs(message.data, "ws");
            } else {
              processJobs(message, "ws");
            }
          } catch (e) {
            console.error("Parse error");
          }
        };

        socket.onerror = () => startPolling();
        socket.onclose = () => {
          setIsLive(false);
          socketRef.current = null;
          startPolling();
        };
      } catch (err) {
        startPolling();
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        connectWS(user);
      } else {
        addLog("Authentication required for live updates", "error");
        startPolling();
      }
    });

    return () => {
      unsubscribe();
      if (socketRef.current) {
        socketRef.current.onclose = null;
        socketRef.current.close();
      }
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chartData = {
    labels: ["Completed", "Running", "Queued", "Failed"],
    datasets: [
      {
        data: [stats.completed, stats.running, stats.queued, stats.failed],
        fill: true,
        borderColor: "#6366f1",
        backgroundColor: "rgba(99, 102, 241, 0.1)",
        tension: 0.4,
        pointBackgroundColor: "#fff",
        pointBorderColor: "#6366f1",
        pointRadius: 6,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Overview</h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <Activity
              className={`h-3 w-3 ${isLive ? "text-emerald-500" : "text-amber-500"}`}
            />
            {isLive ? "Live Sync Active" : "Polling Active"}:{" "}
            {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={fetchstats}
          disabled={loading}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors"
        >
          <RefreshCw
            className={`h-4 w-4 text-slate-400 ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          title="Completed"
          value={stats.completed}
          colorClass="border-l-emerald-500"
        />
        <StatusCard
          title="Running"
          value={stats.running}
          colorClass="border-l-blue-500"
        />
        <StatusCard
          title="Queued"
          value={stats.queued}
          colorClass="border-l-amber-500"
        />
        <StatusCard
          title="Failed"
          value={stats.failed}
          colorClass="border-l-rose-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 min-h-[350px] flex flex-col shadow-lg">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
            <TerminalIcon className="h-4 w-4 text-slate-400" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Live System Logs
            </h3>
          </div>
          <div className="flex-1 font-mono text-[11px] space-y-1 overflow-y-auto">
            {terminalLogs.map((log) => (
              <p
                key={log.id}
                className={
                  log.type === "success"
                    ? "text-emerald-600 font-medium"
                    : log.type === "error"
                      ? "text-rose-600 font-medium"
                      : log.type === "warn"
                        ? "text-amber-600 font-medium"
                        : "text-slate-600"
                }
              >
                {log.msg}
              </p>
            ))}
            <p className="text-slate-400 animate-pulse">_</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-indigo-50/50 shadow-lg flex flex-col min-h-[350px]">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 rounded-lg">
                <Share2 className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Performance
                </h3>
                <p className="text-sm font-semibold text-slate-700">
                  Job Distribution
                </p>
              </div>
            </div>
          </div>
          <div className="flex-1">
            <Line
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
