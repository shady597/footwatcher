import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  TextInput,
  Switch,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useJob } from "../context/JobContext";
import { uploadVideo, calibrateVideo, extractVideo } from "../api/client";

const COLORS = {
  bg: "#000000",
  card: "rgba(28, 28, 30, 0.6)",
  cardBorder: "rgba(255, 255, 255, 0.1)",
  primary: "#0A84FF",
  text: "#FFFFFF",
  textSecondary: "#8E8E93",
  inputBg: "rgba(255, 255, 255, 0.05)",
  inputBorder: "rgba(255, 255, 255, 0.15)",
  success: "#30D158",
  danger: "#FF3B30",
};

const styles = {
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: COLORS.text, marginBottom: 12 },
  pickContainer: {
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 20,
    alignItems: "center",
    backgroundColor: "rgba(10, 132, 255, 0.08)",
    borderStyle: "dashed",
  },
  pickText: { color: COLORS.primary, fontWeight: "600", fontSize: 16 },
  selectedContainer: {
    alignItems: "center",
    marginTop: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    padding: 14,
    width: "100%",
  },
  selectedText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  uploadBtn: {
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: "center",
    width: "100%",
  },
  uploadBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
  jobCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    padding: 16,
    marginTop: 16,
  },
  jobTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginBottom: 6 },
  jobId: { fontSize: 13, fontFamily: "monospace", color: COLORS.textSecondary, marginBottom: 4 },
  jobStatus: { fontSize: 13, fontWeight: "600" },
  jobError: { color: COLORS.danger, fontSize: 12, marginTop: 6 },
  settingsTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginBottom: 10 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 10,
    padding: 12,
    color: COLORS.text,
    fontSize: 14,
  },
  row: { flexDirection: "row", alignItems: "center" },
  extractBtn: {
    paddingVertical: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  extractBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
};

export default function UploadScreen({ navigation }) {
  const { createJob, pollJob, currentJobId } = useJob();
  const [videoAsset, setVideoAsset] = useState(null);
  const [uploadedVideoId, setUploadedVideoId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [extractParams, setExtractParams] = useState({
    calibration_id: "",
    start_s: "0",
    end_s: "",
    device: "auto",
    model_size: "nano",
    resolution: "768",
    detector: "rfdetr",
    home_attacks: "",
  });

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsMultipleSelection: false,
      quality: 1,
    });
    if (!result.canceled && result.assets?.[0]) {
      setVideoAsset(result.assets[0]);
      setUploadedVideoId(null);
      setUploadError(null);
    }
  };

  const handleUpload = async () => {
    if (!videoAsset) {
      Alert.alert("Error", "Please select a video first");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    try {
      const result = await uploadVideo(videoAsset, (pct) => setUploadProgress(pct));
      setUploadedVideoId(result.job_id);
      setJobStatus(result);
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.message || "Upload failed";
      setUploadError(msg);
      Alert.alert("Upload failed", msg);
    } finally {
      setUploading(false);
    }
  };

  const handleCalibrate = async (videoId) => {
    const job = await createJob("calibrate", () => calibrateVideo(videoId, 4));
    if (job) {
      setJobStatus(job);
    }
  };

  const handleExtract = async (videoId) => {
    const params = {
      calibration_id: extractParams.calibration_id || undefined,
      start_s: parseFloat(extractParams.start_s) || 0,
      end_s: extractParams.end_s ? parseFloat(extractParams.end_s) : undefined,
      device: extractParams.device,
      model_size: extractParams.model_size,
      resolution: parseInt(extractParams.resolution) || 768,
      detector: extractParams.detector,
      home_attacks: extractParams.home_attacks || undefined,
    };
    const job = await createJob("extract", () => extractVideo(videoId, params));
    if (job) {
      setJobStatus(job);
    }
  };

  useEffect(() => {
    if (currentJobId) {
      const interval = setInterval(async () => {
        const job = await pollJob(currentJobId);
        if (job && (job.status === "completed" || job.status === "failed")) {
          clearInterval(interval);
          if (job.status === "completed") {
            Alert.alert("Success", job.result?.message || "Job completed");
          } else {
            Alert.alert("Failed", job.error || "Job failed");
          }
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [currentJobId, pollJob]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upload Match Video</Text>

        <TouchableOpacity onPress={pickVideo} style={styles.pickContainer}>
          <Text style={styles.pickText}>
            {videoAsset ? "Change Video" : "Select Video from Gallery"}
          </Text>
        </TouchableOpacity>

        {videoAsset && (
          <View style={styles.selectedContainer}>
            <Text style={styles.selectedText}>
              {videoAsset.fileName || videoAsset.file?.name || "Video selected"}
            </Text>
            <TouchableOpacity
              onPress={handleUpload}
              disabled={uploading}
              style={[styles.uploadBtn, uploading && { opacity: 0.6 }]}
            >
              {uploading ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <ActivityIndicator color="#FFFFFF" />
                  <Text style={styles.uploadBtnText}>
                    {uploadProgress > 0 ? `Uploading ${uploadProgress}%` : "Uploading..."}
                  </Text>
                </View>
              ) : (
                <Text style={styles.uploadBtnText}>Upload</Text>
              )}
            </TouchableOpacity>
            {uploadError && <Text style={styles.jobError}>{uploadError}</Text>}
          </View>
        )}
      </View>

      {jobStatus && (
        <View style={styles.jobCard}>
          <Text style={styles.jobTitle}>Job Status</Text>
          <Text style={styles.jobId}>{jobStatus.job_id}</Text>
          <Text style={[styles.jobStatus, { color: jobStatus.status === "completed" ? COLORS.success : jobStatus.status === "failed" ? COLORS.danger : COLORS.textSecondary }]}>
            {jobStatus.status}
          </Text>
          {jobStatus.error && <Text style={styles.jobError}>{jobStatus.error}</Text>}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.settingsTitle}>Extraction Settings</Text>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Calibration ID (optional)</Text>
          <TextInput
            style={styles.input}
            value={extractParams.calibration_id}
            onChangeText={text => setExtractParams({ ...extractParams, calibration_id: text })}
            placeholder="Enter calibration ID"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Start (seconds)</Text>
          <TextInput
            style={[styles.input, { width: 100 }]}
            value={extractParams.start_s}
            onChangeText={text => setExtractParams({ ...extractParams, start_s: text })}
            keyboardType="numeric"
            placeholder="0"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>End (seconds, optional)</Text>
          <TextInput
            style={[styles.input, { width: 100 }]}
            value={extractParams.end_s}
            onChangeText={text => setExtractParams({ ...extractParams, end_s: text })}
            keyboardType="numeric"
            placeholder="optional"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Device</Text>
          <TextInput
            style={styles.input}
            value={extractParams.device}
            onChangeText={text => setExtractParams({ ...extractParams, device: text })}
            placeholder="auto"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Model Size</Text>
          <TextInput
            style={styles.input}
            value={extractParams.model_size}
            onChangeText={text => setExtractParams({ ...extractParams, model_size: text })}
            placeholder="nano"
          />
        </View>

        <TouchableOpacity
          onPress={() => {
            if (uploadedVideoId) {
              handleExtract(uploadedVideoId);
            } else {
              Alert.alert("Error", "Please upload a video first");
            }
          }}
          style={styles.extractBtn}
        >
          <Text style={styles.extractBtnText}>Start Extraction</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
