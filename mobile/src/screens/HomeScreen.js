import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useJob } from "../context/JobContext";

const COLORS = {
  bg: "#000000",
  card: "rgba(28, 28, 30, 0.6)",
  cardBorder: "rgba(255, 255, 255, 0.1)",
  primary: "#0A84FF",
  text: "#FFFFFF",
  textSecondary: "#8E8E93",
  accent: "#30D158",
};

const styles = {
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 22, fontWeight: "700", color: COLORS.text },
  uploadBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },
  uploadBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 15 },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyText: { color: COLORS.textSecondary, fontSize: 16 },
  listContent: { padding: 16 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  exportBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },
  exportBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 13 },
};

export default function HomeScreen({ navigation }) {
  const { matches, loading, error, loadMatches } = useJob();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMatches();
    setRefreshing(false);
  };

  if (loading && matches.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.bg }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 12, color: COLORS.textSecondary }}>Loading matches…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Matches</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Upload")}
          style={styles.uploadBtn}
        >
          <Text style={styles.uploadBtnText}>Upload</Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={{ marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: "rgba(255, 59, 48, 0.12)", borderWidth: 1, borderColor: "rgba(255, 59, 48, 0.3)", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: "#FF6961", fontSize: 13, flex: 1, marginRight: 12 }}>
            Could not reach server ({error})
          </Text>
          <TouchableOpacity onPress={() => loadMatches()} style={styles.exportBtn}>
            <Text style={styles.exportBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {matches.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No matches yet. Upload a video to get started.</Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={item => item.match_id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => navigation.navigate("Stats", { matchId: item.match_id })}
              style={styles.card}
            >
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.filename || item.match_id}</Text>
                <Text style={styles.cardSubtitle}>
                  {item.duration_s ? item.duration_s.toFixed(1) + "s" : "unknown duration"} •
                  {item.fps ? item.fps + " fps" : ""} • {item.n_frames} frames
                </Text>
                {item.usable_frames !== undefined && (
                  <Text style={styles.cardMeta}>
                    {item.usable_frames} usable frames • {item.people_tracks} player tracks
                  </Text>
                )}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={() => navigation.navigate("Render", { matchId: item.match_id })}
                  style={styles.exportBtn}
                >
                  <Text style={styles.exportBtnText}>Export</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
