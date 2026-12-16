import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useAuth } from "../context/AuthContext";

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
  container: { flex: 1, backgroundColor: COLORS.bg, justifyContent: "center", padding: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 20,
    padding: 24,
    width: "100%",
  },
  title: { fontSize: 28, fontWeight: "700", color: COLORS.text, marginBottom: 8 },
  subtitle: { fontSize: 16, color: COLORS.textSecondary, marginBottom: 24 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    padding: 14,
    color: COLORS.text,
    fontSize: 16,
    marginBottom: 14,
  },
  button: {
    paddingVertical: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 14,
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    marginBottom: 14,
  },
  secondaryButtonText: { color: COLORS.textSecondary, fontWeight: "600", fontSize: 15 },
  linkText: { color: COLORS.primary, fontSize: 14, fontWeight: "600" },
  errorText: { color: COLORS.danger, fontSize: 13, marginBottom: 14, textAlign: "center" },
};

export default function LoginScreen({ navigation }) {
  const { signIn, signUp, loading, error, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }
    await signIn(email, password);
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to your account</Text>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
        />

        <TouchableOpacity onPress={handleLogin} style={styles.button} disabled={loading}>
          <Text style={styles.buttonText}>
            {loading ? "Signing in…" : "Sign in"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Signup")}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>Create an account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
