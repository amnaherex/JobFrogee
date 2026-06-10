import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { createjob } from "@/services/api";
import { hasPermission, PERMISSIONS } from "@/utils/rbac";
import {
  Bell,
  FileBarChart,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function Newjob() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activetab, setActiveTab] = useState("email");
  const { userRole } = useAuth();
  
  // Check if user can create jobs
  const canCreateJob = hasPermission(userRole, PERMISSIONS.JOB_CREATE);

  // Form state
  const [formData, setFormData] = useState({
    // Email fields
    email: "",
    subject: "",
    body: "",

    // WhatsApp fields
    whatsappPhone: "",
    whatsappMessage: "",

    // SMS fields
    smsPhone: "",
    smsMessage: "",

    // Report fields
    reportType: "sales",
    reportFormat: "pdf",

    // CompressImage fields
    imageUrl: "",
    imageQuality: 80,
    imageFormat: "jpeg",

    // PushNotification fields
    notificationToken: "",
    notificationTitle: "",
    notificationBody: "",
    notificationData: "",

    // CleanupLogsJob fields
    cleanupDaysToKeep: 30,
    cleanupLogType: "all",

    // Shared metadata
    priority: 5,
    scheduledFor: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Validate scheduledFor to prevent past dates
    if (name === 'scheduledFor' && value) {
      const selectedDate = new Date(value);
      const now = new Date();
      
      if (selectedDate < now) {
        toast.error('Cannot schedule jobs in the past. Please select a future date/time.');
        return; // Don't update the state with past date
      }
    }
    
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({
      email: "",
      subject: "",
      body: "",
      whatsappPhone: "",
      whatsappMessage: "",
      smsPhone: "",
      smsMessage: "",
      reportType: "sales",
      reportFormat: "pdf",
      imageUrl: "",
      imageQuality: 80,
      imageFormat: "jpeg",
      notificationToken: "",
      notificationTitle: "",
      notificationBody: "",
      notificationData: "",
      cleanupDaysToKeep: 30,
      cleanupLogType: "all",
      priority: 5,
      scheduledFor: "",
    });
  };

  async function handleCreateJob() {
    setIsLoading(true);

    try {
      let jobType = "";
      let jobPayload = {};

      switch (activetab) {
        case "email":
          jobType = "SendEmail";
          jobPayload = {
            to: formData.email,
            subject: formData.subject,
            body: formData.body,
          };
          break;

        case "whatsapp":
          jobType = "SendWhatsapp";
          jobPayload = {
            to: formData.whatsappPhone,
            message: formData.whatsappMessage,
          };
          break;

        case "sms":
          jobType = "SendSMS";
          jobPayload = {
            to: formData.smsPhone,
            message: formData.smsMessage,
          };
          break;

        case "report":
          jobType = "GenerateReport";
          jobPayload = {
            reportType: formData.reportType,
            format: formData.reportFormat,
          };
          break;

        case "image":
          jobType = "CompressImage";
          jobPayload = {
            imageUrl: formData.imageUrl,
            quality: Number(formData.imageQuality),
            format: formData.imageFormat,
          };
          break;

        case "notification":
          jobType = "PushNotification";
          jobPayload = {
            token: formData.notificationToken,
            title: formData.notificationTitle,
            body: formData.notificationBody,
          };
          break;

        case "cleanup":
          jobType = "CleanupLogsJob";
          jobPayload = {
            maxLogAgeDays: Number(formData.cleanupDaysToKeep),
            logDirectory: './logs',  // Backend/logs directory
            dataDirectory: './data/temp',
            filePatterns: ['.log', '.tmp', '.cache'],
            dryRun: false  // Set to true to test without deleting
          };
          break;

        default:
          throw new Error("Invalid job type selected");
      }

      // Parse scheduledFor to ISO string if provided
      const scheduledForValue = formData.scheduledFor
        ? new Date(formData.scheduledFor).toISOString()
        : null;

      // Call API with aligned parameters
      console.log(" Creating job:", {
        type: jobType,
        payload: jobPayload,
        priority: Number(formData.priority),
        scheduledFor: scheduledForValue,
      });

      const result = await createjob(
        jobType,
        jobPayload,
        Number(formData.priority),
        scheduledForValue,
      );

      alert("job created successfully:", result);
      toast.success(`${jobType} job created successfully!`);

      setOpen(false);
      resetForm();
    } catch (error) {
      alert("Job creation failed");
      console.error(" Job creation failed:", error);
      toast.error(error.message || "Failed to create job");
    } finally {
      setIsLoading(false);
    }
  }

  // Validation functions
  const isEmailValid = () => {
    return (
      formData.email.includes("@") &&
      formData.subject.trim().length > 0 &&
      formData.body.trim().length > 0
    );
  };

  const isWhatsAppValid = () => {
    return (
      formData.whatsappPhone.startsWith("+") &&
      formData.whatsappMessage.trim().length > 0
    );
  };

  const isSMSValid = () => {
    return (
      formData.smsPhone.startsWith("+") && formData.smsMessage.trim().length > 0
    );
  };

  const isReportValid = () => {
    return formData.reportType && formData.reportFormat;
  };

  const isImageValid = () => {
    return (
      formData.imageUrl.startsWith("http") &&
      formData.imageQuality >= 1 &&
      formData.imageQuality <= 100
    );
  };

  const isNotificationValid = () => {
    return (
      formData.notificationToken.trim().length > 0 &&
      formData.notificationTitle.trim().length > 0 &&
      formData.notificationBody.trim().length > 0
    );
  };

  const isCleanupValid = () => {
    return (
      formData.cleanupDaysToKeep >= 1 &&
      formData.cleanupDaysToKeep <= 365
    );
  };

  return (
    <Dialog open={open} onOpenChange={canCreateJob ? setOpen : undefined}>
      <DialogTrigger asChild>
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!canCreateJob}
          title={!canCreateJob ? "Viewers cannot create jobs" : "Create a new job"}
        >
          <Plus className="h-4 w-4" /> New Job
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[700px] bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6 bg-slate-50 border-b flex-shrink-0">
          <DialogTitle className="text-xl font-bold">
            Create New Job
          </DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto flex-1">
          <Tabs
            value={activetab}
            onValueChange={setActiveTab}
            className="w-full p-6"
          >
          {/* Tab Navigation */}
          <TabsList className="bg-slate-100 p-1 flex flex-wrap gap-1 h-auto mb-6">
            <TabsTrigger value="email" className="gap-2">
              <Mail size={14} /> Email
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="gap-2">
              <MessageSquare size={14} /> WhatsApp
            </TabsTrigger>
            <TabsTrigger value="sms" className="gap-2">
              <Smartphone size={14} /> SMS
            </TabsTrigger>
            <TabsTrigger value="report" className="gap-2">
              <FileBarChart size={14} /> Report
            </TabsTrigger>
            <TabsTrigger value="image" className="gap-2">
              <ImageIcon size={14} /> Image
            </TabsTrigger>
            <TabsTrigger value="notification" className="gap-2">
              <Bell size={14} /> Push Notification
            </TabsTrigger>
            <TabsTrigger value="cleanup" className="gap-2">
              <Trash2 size={14} /> Cleanup Logs
            </TabsTrigger>
          </TabsList>

          {/* Shared Settings Section */}
          {/* Condensed Shared Settings - NOW ON A SINGLE LINE */}
          <div className="flex flex-row items-end gap-3 mb-4 p-2 bg-blue-50/50 rounded-lg border border-blue-100">
            <div className="flex-1 space-y-1">
              <Label className="text-[10px] font-bold text-blue-700 uppercase leading-none">
                Priority (0-10)
              </Label>
              <Input
                name="priority"
                type="number"
                value={formData.priority}
                onChange={handleChange}
                className="h-8 bg-white"
              />
            </div>
            <div className="flex-[1.5] space-y-1">
              <Label className="text-[10px] font-bold text-blue-700 uppercase leading-none">
                Schedule For
              </Label>
              <Input
                name="scheduledFor"
                type="datetime-local"
                min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                value={formData.scheduledFor}
                onChange={handleChange}
                className="h-8 bg-white text-xs"
              />
              <p className="text-[10px] text-slate-500">
                Leave empty to run immediately
              </p>
            </div>
          </div>

          {/* EMAIL TAB */}
          <TabsContent value="email" className="space-y-4 pb-6">
            <div className="space-y-2">
              <Label className="font-semibold">Recipient Email *</Label>
              <Input
                name="email"
                type="email"
                placeholder="user@example.com"
                value={formData.email}
                onChange={handleChange}
                className="border-slate-300"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Subject *</Label>
              <Input
                name="subject"
                placeholder="Email subject line"
                value={formData.subject}
                onChange={handleChange}
                className="border-slate-300"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Body *</Label>
              <Textarea
                name="body"
                placeholder="Email content..."
                className="min-h-[80px] border-slate-300"
                value={formData.body}
                onChange={handleChange}
              />
            </div>
            <Button
              disabled={!isEmailValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-blue-600 hover:bg-blue-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Create Email Job"
              )}
            </Button>
          </TabsContent>

          {/* WHATSAPP TAB */}
          <TabsContent value="whatsapp" className="space-y-4">
            <div className="space-y-2">
              <Label className="font-semibold">Phone Number (E.164) *</Label>
              <Input
                name="whatsappPhone"
                placeholder="+14155238886"
                value={formData.whatsappPhone}
                onChange={handleChange}
                className="border-slate-300"
              />
              <p className="text-xs text-slate-500">
                Must start with + and country code (e.g., +1 for US, +92 for
                Pakistan)
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Message *</Label>
              <Textarea
                name="whatsappMessage"
                placeholder="Your WhatsApp message..."
                className="min-h-[80px] border-slate-300"
                value={formData.whatsappMessage}
                onChange={handleChange}
              />
            </div>
            <Button
              disabled={!isWhatsAppValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-green-600 hover:bg-green-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Create WhatsApp Job"
              )}
            </Button>
          </TabsContent>

          {/* SMS TAB */}
          <TabsContent value="sms" className="space-y-4">
            <div className="space-y-2">
              <Label className="font-semibold">Phone Number (E.164) *</Label>
              <Input
                name="smsPhone"
                placeholder="+14155238886"
                value={formData.smsPhone}
                onChange={handleChange}
                className="border-slate-300"
              />
              <p className="text-xs text-slate-500">
                Must start with + and country code
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Message *</Label>
              <Textarea
                name="smsMessage"
                placeholder="SMS text (160 chars recommended)..."
                className="min-h-[80px] border-slate-300"
                value={formData.smsMessage}
                onChange={handleChange}
              />
              <p className="text-xs text-slate-500">
                Characters: {formData.smsMessage.length}
                {formData.smsMessage.length > 160 &&
                  ` (${Math.ceil(formData.smsMessage.length / 160)} segments)`}
              </p>
            </div>
            <Button
              disabled={!isSMSValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-slate-800 hover:bg-slate-900 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Create SMS Job"
              )}
            </Button>
          </TabsContent>

          {/* REPORT TAB */}
          <TabsContent value="report" className="space-y-4 pb-6">
            <div className="space-y-2">
              <Label className="font-semibold">Report Type *</Label>
              <select
                name="reportType"
                value={formData.reportType}
                onChange={handleChange}
                className="w-full p-3 border border-slate-300 rounded-md bg-white"
              >
                <option value="sales">Sales Report</option>
                <option value="analytics">Analytics Report</option>
                <option value="user-activity">User Activity Report</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Format *</Label>
              <select
                name="reportFormat"
                value={formData.reportFormat}
                onChange={handleChange}
                className="w-full p-3 border border-slate-300 rounded-md bg-white"
              >
                <option value="pdf">PDF</option>
                <option value="csv">CSV</option>
                <option value="excel">Excel</option>
              </select>
            </div>

            <Button
              disabled={!isReportValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-purple-600 hover:bg-purple-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                " Create Report Job"
              )}
            </Button>
          </TabsContent>

          {/* IMAGE COMPRESSION TAB */}
          <TabsContent value="image" className="space-y-4 pb-6">
            <div className="space-y-2">
              <Label className="font-semibold">Image URL *</Label>
              <Input
                name="imageUrl"
                placeholder="https://example.com/image.jpg"
                value={formData.imageUrl}
                onChange={handleChange}
                className="border-slate-300"
              />
              <p className="text-xs text-slate-500">
                Must be a publicly accessible image URL
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Quality (1-100) *</Label>
              <Input
                name="imageQuality"
                type="number"
                min="1"
                max="100"
                value={formData.imageQuality}
                onChange={handleChange}
                className="border-slate-300"
              />
              <p className="text-xs text-slate-500">
                Lower = smaller file, Higher = better quality (Current:{" "}
                {formData.imageQuality})
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Output Format *</Label>
              <select
                name="imageFormat"
                value={formData.imageFormat}
                onChange={handleChange}
                className="w-full p-3 border border-slate-300 rounded-md bg-white"
              >
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP (Best compression)</option>
              </select>
            </div>
            <Button
              disabled={!isImageValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-indigo-600 hover:bg-indigo-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Create Compression Job"
              )}
            </Button>
          </TabsContent>

          {/* PUSH NOTIFICATION TAB */}
          <TabsContent value="notification" className="space-y-4 pb-6">
            <div className="space-y-2">
              <Label className="font-semibold">FCM Device Token *</Label>
              <Input
                name="notificationToken"
                placeholder="Paste FCM token from test page"
                value={formData.notificationToken}
                onChange={handleChange}
                className="border-slate-300 font-mono text-sm"
              />
              <p className="text-xs text-slate-500">
                Get token from: <a href="http://localhost:5000/test-push" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">http://localhost:5000/test-push</a>
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Notification Title *</Label>
              <Input
                name="notificationTitle"
                placeholder="Order Confirmed 🎉"
                value={formData.notificationTitle}
                onChange={handleChange}
                className="border-slate-300"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Notification Body *</Label>
              <Textarea
                name="notificationBody"
                placeholder="Your order #12345 has been confirmed and will be delivered soon."
                value={formData.notificationBody}
                onChange={handleChange}
                className="min-h-20 border-slate-300"
              />
            </div>
            <Button
              disabled={!isNotificationValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-amber-600 hover:bg-amber-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Send Push Notification"
              )}
            </Button>
          </TabsContent>

          {/* CLEANUP LOGS TAB */}
          <TabsContent value="cleanup" className="space-y-4 pb-6">
            <div className="space-y-2">
              <Label className="font-semibold">Days to Keep *</Label>
              <Input
                name="cleanupDaysToKeep"
                type="number"
                min="1"
                max="365"
                value={formData.cleanupDaysToKeep}
                onChange={handleChange}
                className="border-slate-300"
              />
              <p className="text-xs text-slate-500">
                Logs older than this will be deleted (1-365 days). Current:{" "}
                {formData.cleanupDaysToKeep} days
              </p>
            </div>
            <div className="space-y-2">
              <Label className="font-semibold">Log Type to Clean *</Label>
              <select
                name="cleanupLogType"
                value={formData.cleanupLogType}
                onChange={handleChange}
                className="w-full p-3 border border-slate-300 rounded-md bg-white"
              >
                <option value="all">All Logs</option>
                <option value="error">Error Logs Only</option>
                <option value="info">Info Logs Only</option>
                <option value="warning">Warning Logs Only</option>
                <option value="debug">Debug Logs Only</option>
              </select>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-sm text-slate-700">
                <strong>⚠️ Warning:</strong> This action will permanently delete
                old log files. Make sure you have backups if needed.
              </p>
            </div>
            <Button
              disabled={!isCleanupValid() || isLoading}
              onClick={handleCreateJob}
              className="w-full bg-slate-600 hover:bg-slate-700 h-12"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 mr-2" /> Creating...
                </>
              ) : (
                "Schedule Cleanup Job"
              )}
            </Button>
          </TabsContent>
        </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
