import { getAuth } from "firebase/auth";
import { ENDPOINTS } from "../lib/constants";

export const createjob = async (type, payload, priority, scheduledFor) => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) {
      throw new Error("You must be logged in to create a job.");
    }
    const token = await user.getIdToken();

    const jobData = {
      type: type,
      payload: payload,
      priority: priority,
      scheduledFor: scheduledFor,
    };

    const response = await fetch(ENDPOINTS.JOBS.BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(jobData),
    });

    if (response.ok === false) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Something went wrong on the server.");
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Job Creation Error:", error.message);
    throw error;
  }
};

export const getjobs = async () => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      throw new Error("User not logged in.");
    }

    const token = await user.getIdToken();
    const response = await fetch(ENDPOINTS.JOBS.BASE, {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
    });

    if (response.ok === false) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to fetch jobs.");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Fetch Jobs Error:", error.message);
    throw error;
  }
};

export const retryJob = async (jobId) => {
  if (!jobId) throw new Error("Job ID is required for retry.");

  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) throw new Error("Authentication required.");

    const token = await user.getIdToken();

    const response = await fetch(
      `${ENDPOINTS.JOBS.BASE}/${jobId}/retry`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
      },
    );

    const contentType = response.headers.get("content-type");
    if (!response.ok) {
      if (contentType && contentType.includes("application/json")) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Retry failed.");
      } else {
        throw new Error(
          `Server error ${response.status}. Address check karein.`,
        );
      }
    }

    return await response.json();
  } catch (error) {
    console.error("Retry API Error:", error.message);
    throw error;
  }
};

export const deleteJob = async (jobId) => {
  console.log('🔍 deleteJob called with jobId:', jobId);
  
  if (!jobId) {
    console.error('❌ No job ID provided');
    throw new Error("Job ID is required for deletion.");
  }

  try {
    const auth = getAuth();
    const user = auth.currentUser;
    
    console.log('👤 Current user:', user?.email);
    
    if (!user) {
      console.error('❌ No authenticated user');
      throw new Error("Authentication required.");
    }

    const token = await user.getIdToken();
    console.log('🔑 Got token, length:', token?.length);

    const url = `${ENDPOINTS.JOBS.BASE}/${jobId}`;
    console.log('🌐 DELETE request to:', url);

    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
    });

    console.log('📡 Response status:', response.status);
    console.log('📡 Response ok:', response.ok);

    if (!response.ok) {
      const contentType = response.headers.get("content-type");
      console.log('📄 Response content-type:', contentType);
      
      if (contentType && contentType.includes("application/json")) {
        const errorData = await response.json();
        console.error('❌ Server error data:', errorData);
        throw new Error(errorData.error || "Delete failed.");
      } else {
        const text = await response.text();
        console.error('❌ Server error text:', text);
        throw new Error(`Server error ${response.status}`);
      }
    }

    const result = await response.json();
    console.log('✅ Delete successful:', result);
    return result;
  } catch (error) {
    console.error("❌ Delete API Error:", error.message);
    console.error("Stack:", error.stack);
    throw error;
  }
};

export const cancelJob = async (jobId, reason = "Cancelled by user") => {
  if (!jobId) throw new Error("Job ID is required.");

  try {
    const auth = getAuth();
    const user = auth.currentUser;
    const token = await user?.getIdToken();

    const response = await fetch(
      `${ENDPOINTS.JOBS.BASE}/${jobId}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason }),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to cancel job.");
    }

    return data;
  } catch (error) {
    console.error("Cancel API Error:", error.message);
    throw error;
  }
};

export const downloadJobResult = async (jobId) => {
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    const token = await user?.getIdToken();

    const response = await fetch(
      `${ENDPOINTS.JOBS.BASE}/${jobId}/download`,
      {
        method: "GET",
        headers: {
          Authorization: "Bearer " + token,
        },
      },
    );

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Download failed" }));
      throw new Error(errorData.error || "File not found or expired.");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `job-result-${jobId.slice(-4)}`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Download Error:", error.message);
    throw error;
  }
};
