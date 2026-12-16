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
import { Video } from "expo-video";
import { useJob } from "../context/JobContext";
import { renderMatch, getVideoUrl } from "../api/client";

const COLORS = {
  bg: "#000000",
  card: "rgba(28, 28, 30, 0.6)",
  cardBorder: "rgba(255, 255, 255, 0.1)",
  primary: "#0A84FF",
  text: "#FFFFFF",
  textSecondary: "#8E8E93",
  inputBg: "rgba(255, 255, 255, 0.05)",
  inputBorder: "rgba(255, 255, 255, 0.15)",
  danger: "#FF3B30",
};

const styles = {
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: COLORS.text, marginBottom: 10 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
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
  row: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  switch: { transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] },
  switchText: { marginLeft: 10, fontSize: 14, color: COLORS.text },
  labelRow: { flexDirection: "row", marginBottom: 10 },
  labelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  labelBtnText: { fontWeight: "600", fontSize: 13 },
  renderBtn: {
    paddingVertical: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 20,
  },
  renderBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
  jobCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
  },
  jobTitle: { fontSize: 14, fontWeight: "600", color: COLORS.text, marginBottom: 4 },
  jobId: { fontSize: 12, fontFamily: "monospace", color: COLORS.textSecondary, marginBottom: 4 },
  jobStatus: { fontSize: 12, fontWeight: "600" },
  jobError: { color: COLORS.danger, fontSize: 12, marginTop: 6 },
  videoContainer: { marginTop: 20, borderRadius: 12, overflow: "hidden", backgroundColor: "#000" },
  videoTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginBottom: 6 },
};

export default function RenderScreen({ navigation, route }) {
  const matchId = route.params?.matchId;
  const [renderParams, setRenderParams] = useState({
    output_name: "replay.mp4",
    size: "1920x1080",
    side_by_side: false,
    start_s: "0",
    end_s: "",
    trails: false,
    shape: false,
    heatmap: "",
    no_hud: false,
    labels: "id",
    control: false,
    lines: false,
  });
  const [jobStatus, setJobStatus] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRender = async () => {
    setLoading(true);
    try {
      const params = {
        output_name: renderParams.output_name,
        size: renderParams.size,
        side_by_side: renderParams.side_by_side,
        video_path: undefined,
        start_s: parseFloat(renderParams.start_s) || 0,
        end_s: renderParams.end_s ? parseFloat(renderParams.end_s) : undefined,
        trails: renderParams.trails,
        shape: renderParams.shape,
        heatmap: renderParams.heatmap || undefined,
        no_hud: renderParams.no_hud,
        labels: renderParams.labels,
        control: renderParams.control,
        lines: renderParams.lines,
      };
      const job = await renderMatch(matchId, params);
      setJobStatus(job);
      setLoading(false);
    } catch (err) {
      Alert.alert("Error", err.message || "Render failed");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (jobStatus && jobStatus.status === "completed") {
      const filename = jobStatus.result?.output_path?.split("/").pop();
      if (filename) {
        setVideoUrl(getVideoUrl(filename));
      }
    }
  }, [jobStatus]);

  const toggleBool = key => setRenderParams({ ...renderParams, [key]: !renderParams[key] });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Export Replay</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>{matchId}</Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Output filename</Text>
          <TextInput
            style={styles.input}
            value={renderParams.output_name}
            onChangeText={text => setRenderParams({ ...renderParams, output_name: text })}
            placeholder="replay.mp4"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Size (WIDTHxHEIGHT)</Text>
          <TextInput
            style={styles.input}
            value={renderParams.size}
            onChangeText={text => setRenderParams({ ...renderParams, size: text })}
            placeholder="1920x1080"
          />
        </View>

        <View style={styles.row}>
          <Switch value={renderParams.side_by_side} onValueChange={() => toggleBool("side_by_side")} style={styles.switch} />
          <Text style={styles.switchText}>Side-by-side (footage + pitch)</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Start (seconds)</Text>
          <TextInput
            style={[styles.input, { width: 100 }]}
            value={renderParams.start_s}
            onChangeText={text => setRenderParams({ ...renderParams, start_s: text })}
            keyboardType="numeric"
            placeholder="0"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>End (seconds, optional)</Text>
          <TextInput
            style={[styles.input, { width: 100 }]}
            value={renderParams.end_s}
            onChangeText={text => setRenderParams({ ...renderParams, end_s: text })}
            keyboardType="numeric"
            placeholder="optional"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Overlays</Text>

        <View style={styles.row}>
          <Switch value={renderParams.trails} onValueChange={() => toggleBool("trails")} style={styles.switch} />
          <Text style={styles.switchText}>Trails</Text>
        </View>
        <View style={styles.row}>
          <Switch value={renderParams.shape} onValueChange={() => toggleBool("shape")} style={styles.switch} />
          <Text style={styles.switchText}>Team Shape</Text>
        </View>
        <View style={styles.row}>
          <Switch value={renderParams.control} onValueChange={() => toggleBool("control")} style={styles.switch} />
          <Text style={styles.switchText}>Space Control</Text>
        </View>
        <View style={styles.row}>
          <Switch value={renderParams.lines} onValueChange={() => toggleBool("lines")} style={styles.switch} />
          <Text style={styles.switchText}>Defensive Lines</Text>
        </View>
        <View style={styles.row}>
          <Switch value={renderParams.no_hud} onValueChange={() => toggleBool("no_hud")} style={styles.switch} />
          <Text style={styles.switchText}>No HUD</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Labels</Text>
          <View style={styles.labelRow}>
            {["id", "speed", "off"].map(label => (
              <TouchableOpacity
                key={label}
                onPress={() => setRenderParams({ ...renderParams, labels: label })}
                style={[
                  styles.labelBtn,
                  {
                    backgroundColor: renderParams.labels === label ? COLORS.primary : "rgba(255,255,255,0.05)",
                    borderColor: renderParams.labels === label ? COLORS.primary : COLORS.inputBorder,
                  },
                ]}
              >
                <Text style={[styles.labelBtnText, { color: renderParams.labels === label ? "#FFFFFF" : COLORS.text }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {loading && (
        <View style={{ padding: 24, alignItems: "center", backgroundColor: COLORS.bg }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 10, color: COLORS.textSecondary }}>Rendering…</Text>
        </View>
      )}

      <TouchableOpacity
        onPress={handleRender}
        disabled={loading}
        style={[
          styles.renderBtn,
          loading && { opacity: 0.5 },
        ]}
      >
        <Text style={styles.renderBtnText}>{loading ? "Rendering…" : "Export Replay"}</Text>
      </TouchableOpacity>

      {jobStatus && (
        <View style={styles.jobCard}>
          <Text style={styles.jobTitle}>Job: {jobStatus.job_id}</Text>
          <Text style={[styles.jobStatus, { color: jobStatus.status === "completed" ? "#30D158" : jobStatus.status === "failed" ? COLORS.danger : COLORS.textSecondary }]}>
            Status: {jobStatus.status}
          </Text>
          {jobStatus.error && <Text style={styles.jobError}>{jobStatus.error}</Text>}
        </View>
      )}

      {videoUrl && (
        <View>
          <Text style={styles.videoTitle}>Exported Replay</Text>
          <View style={styles.videoContainer}>
            <Video
              source={{ uri: videoUrl }}
              style={{ width: "100%", height: 220, borderRadius: 8 }}
              autoPlay
              controls
              resizeMode="contain"
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
}
