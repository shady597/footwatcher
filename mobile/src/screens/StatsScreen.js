import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useJob } from "../context/JobContext";
import { getMatchStats, getMatchSummary } from "../api/client";
import Svg, { Circle, Text as SvgText } from "react-native-svg";

const COLORS = {
  bg: "#000000",
  card: "rgba(28, 28, 30, 0.6)",
  cardBorder: "rgba(255, 255, 255, 0.1)",
  primary: "#0A84FF",
  text: "#FFFFFF",
  textSecondary: "#8E8E93",
  home: "#FF3B30",
  away: "#0A84FF",
  success: "#30D158",
};

const styles = {
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: COLORS.text },
  backText: { color: COLORS.primary, fontSize: 16 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  matchTitle: { fontWeight: "600", marginBottom: 4, color: COLORS.text, fontSize: 16 },
  matchMeta: { fontSize: 13, color: COLORS.textSecondary },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginBottom: 8, marginTop: 16 },
  possessionContainer: {
    flexDirection: "row",
    height: 40,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  possessionSegment: { justifyContent: "center", alignItems: "center" },
  possessionText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 12 },
  possessionLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  possessionLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "600" },
  passContainer: { flexDirection: "row", justifyContent: "space-around", marginTop: 4 },
  passBox: { alignItems: "center" },
  passValue: { fontSize: 24, fontWeight: "bold" },
  tracksTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginTop: 16, marginBottom: 8 },
  trackRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  trackLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  trackId: { fontWeight: "600", color: COLORS.text },
  trackRole: { fontSize: 12, fontWeight: "500" },
  trackMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  trackMetaText: { fontSize: 12, color: COLORS.textSecondary },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40, color: COLORS.textSecondary },
};

export default function StatsScreen({ navigation, route }) {
  const matchId = route.params?.matchId;
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsData, summaryData] = await Promise.all([
          getMatchStats(matchId),
          getMatchSummary(matchId),
        ]);
        setStats(statsData);
        setSummary(summaryData);
      } catch (err) {
        Alert.alert("Error", err.message || "Failed to load stats");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [matchId]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.bg }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const possession = stats?.possession_share || { home: 0, away: 0 };
  const total = possession.home + possession.away || 1;
  const homePct = (possession.home / total) * 100;
  const awayPct = (possession.away / total) * 100;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Match Stats</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 8 }}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={{ padding: 16 }}>
        {summary && (
          <View style={styles.card}>
            <Text style={styles.matchTitle}>{summary.filename || matchId}</Text>
            <Text style={styles.matchMeta}>
              {summary.duration_s ? summary.duration_s.toFixed(1) + "s" : "unknown"} •
              {summary.fps ? summary.fps + " fps" : ""} • {summary.n_frames} frames
            </Text>
            {summary.usable_frames !== undefined && (
              <Text style={styles.matchMeta}>
                {summary.usable_frames} usable frames • {summary.people_tracks} player tracks
              </Text>
            )}
          </View>
        )}

        <Text style={styles.sectionTitle}>Possession</Text>
        <View style={styles.possessionContainer}>
          <View style={[styles.possessionSegment, { width: `${homePct}%`, backgroundColor: COLORS.home }]}>
            <Text style={styles.possessionText}>{homePct.toFixed(1)}%</Text>
          </View>
          <View style={[styles.possessionSegment, { width: `${awayPct}%`, backgroundColor: COLORS.away }]}>
            <Text style={styles.possessionText}>{awayPct.toFixed(1)}%</Text>
          </View>
        </View>
        <View style={styles.possessionLabels}>
          <Text style={[styles.possessionLabel, { color: COLORS.home }]}>Home</Text>
          <Text style={[styles.possessionLabel, { color: COLORS.away }]}>Away</Text>
        </View>

        <Text style={styles.sectionTitle}>Pass Count</Text>
        <View style={styles.passContainer}>
          <View style={styles.passBox}>
            <Text style={[styles.passValue, { color: COLORS.home }]}>{stats?.pass_count?.home ?? 0}</Text>
            <Text style={{ color: COLORS.home, fontSize: 12 }}>Home</Text>
          </View>
          <View style={styles.passBox}>
            <Text style={[styles.passValue, { color: COLORS.away }]}>{stats?.pass_count?.away ?? 0}</Text>
            <Text style={{ color: COLORS.away, fontSize: 12 }}>Away</Text>
          </View>
        </View>

        <Text style={styles.tracksTitle}>Player Tracks</Text>
        <FlatList
          data={Object.entries(stats?.tracks || {})}
          keyExtractor={([id]) => id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: [id, track] }) => (
            <View style={styles.trackRow}>
              <View style={styles.trackLeft}>
                <Text style={styles.trackId}>Track {id}</Text>
                <Text
                  style={[
                    styles.trackRole,
                    { color: track.role === "home" ? COLORS.home : track.role === "away" ? COLORS.away : COLORS.textSecondary },
                  ]}
                >
                  {track.role}
                </Text>
              </View>
              <View style={styles.trackMeta}>
                <Text style={styles.trackMetaText}>Distance: {(track.distance_m ?? 0).toFixed(1)} m</Text>
                <Text style={styles.trackMetaText}>Top speed: {(track.top_speed_mps ?? 0).toFixed(2)} m/s</Text>
                <Text style={styles.trackMetaText}>Observed: {track.observed_frames}</Text>
              </View>
            </View>
          )}
        />
      </View>
    </View>
  );
}
