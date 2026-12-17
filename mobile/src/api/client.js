import axios from "axios";
import { Platform } from "react-native";
import { supabase } from "../supabaseClient";

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE ||
  "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (e) {
    // No session, proceed without token
  }
  return config;
});

export const uploadVideo = async (fileOrAsset, onProgress) => {
  const formData = new FormData();
  const isString = typeof fileOrAsset === "string";
  const uri = isString ? fileOrAsset : fileOrAsset?.uri;
  const filename =
    (!isString && (fileOrAsset?.fileName || fileOrAsset?.name || fileOrAsset?.file?.name)) ||
    "match.mp4";
  const mimeType =
    (!isString && (fileOrAsset?.mimeType || fileOrAsset?.type || fileOrAsset?.file?.type)) ||
    "video/mp4";

  const config = {
    timeout: 0,
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(pct);
      }
    },
  };

  if (Platform.OS === "web") {
    if (!isString && fileOrAsset?.file instanceof Blob) {
      formData.append("file", fileOrAsset.file, filename);
    } else if (fileOrAsset instanceof Blob) {
      formData.append("file", fileOrAsset, filename);
    } else {
      const resp = await fetch(uri);
      const blob = await resp.blob();
      formData.append("file", blob, filename);
    }
    const response = await api.post("/api/upload", formData, config);
    return response.data;
  }

  formData.append("file", {
    uri,
    type: mimeType,
    name: filename,
  });
  const response = await api.post("/api/upload", formData, {
    ...config,
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const calibrateVideo = async (videoId, everyS = 4) => {
  const formData = new FormData();
  formData.append("every_s", String(everyS));
  const response = await api.post(`/api/calibrate/${videoId}`, formData);
  return response.data;
};

export const extractVideo = async (videoId, params) => {
  const formData = new FormData();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });
  const response = await api.post(`/api/extract/${videoId}`, formData);
  return response.data;
};

export const getJob = async (jobId) => {
  const response = await api.get(`/api/jobs/${jobId}`);
  return response.data;
};

export const listMatches = async () => {
  const response = await api.get("/api/matches");
  return response.data;
};

export const getMatchStats = async (matchId) => {
  const response = await api.get(`/api/matches/${matchId}/stats`);
  return response.data;
};

export const getMatchSummary = async (matchId) => {
  const response = await api.get(`/api/matches/${matchId}/summary`);
  return response.data;
};

export const renderMatch = async (matchId, params) => {
  const formData = new FormData();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });
  const response = await api.post(`/api/render/${matchId}`, formData);
  return response.data;
};

export const getVideoUrl = (filename) => {
  return `${API_BASE}/outputs/${filename}`;
};

export const initiatePayment = async (params) => {
  const response = await api.post("/api/payments/initiate", params);
  return response.data;
};

export const getPaymentStatus = async (checkoutRequestId) => {
  const response = await api.get(`/api/payments/status/${checkoutRequestId}`);
  return response.data;
};

export default api;
