import axios from "axios";
import { Constants } from "expo";
import { supabase } from "../supabaseClient";

const API_BASE = Constants.expoConfig?.extra?.API_BASE || "http://localhost:8000";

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

export const uploadVideo = async (fileUri: string) => {
  const formData = new FormData();
  formData.append("file", {
    uri: fileUri,
    type: "video/mp4",
    name: "match.mp4",
  } as any);
  const response = await api.post("/api/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const calibrateVideo = async (videoId: string, everyS: number = 4) => {
  const formData = new FormData();
  formData.append("every_s", String(everyS));
  const response = await api.post(`/api/calibrate/${videoId}`, formData);
  return response.data;
};

export const extractVideo = async (videoId: string, params: any) => {
  const formData = new FormData();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });
  const response = await api.post(`/api/extract/${videoId}`, formData);
  return response.data;
};

export const getJob = async (jobId: string) => {
  const response = await api.get(`/api/jobs/${jobId}`);
  return response.data;
};

export const listMatches = async () => {
  const response = await api.get("/api/matches");
  return response.data;
};

export const getMatchStats = async (matchId: string) => {
  const response = await api.get(`/api/matches/${matchId}/stats`);
  return response.data;
};

export const getMatchSummary = async (matchId: string) => {
  const response = await api.get(`/api/matches/${matchId}/summary`);
  return response.data;
};

export const renderMatch = async (matchId: string, params: any) => {
  const formData = new FormData();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });
  const response = await api.post(`/api/render/${matchId}`, formData);
  return response.data;
};

export const getVideoUrl = (filename: string) => {
  return `${API_BASE}/outputs/${filename}`;
};

export const initiatePayment = async (params: any) => {
  const response = await api.post("/api/payments/initiate", params);
  return response.data;
};

export const getPaymentStatus = async (checkoutRequestId: string) => {
  const response = await api.get(`/api/payments/status/${checkoutRequestId}`);
  return response.data;
};

export default api;
