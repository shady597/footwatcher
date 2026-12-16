import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { initiatePayment, getPaymentStatus } from "../api/client";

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
  section: { marginBottom: 24 },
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
  button: {
    paddingVertical: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 16 },
  disabledButton: {
    paddingVertical: 16,
    backgroundColor: "#444444",
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  paymentStatusCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    padding: 16,
    marginTop: 16,
  },
  statusTitle: { fontSize: 16, fontWeight: "600", color: COLORS.text, marginBottom: 6 },
  statusValue: { fontSize: 14, color: COLORS.textSecondary },
  statusSuccess: { color: COLORS.success },
  statusFailed: { color: COLORS.danger },
  statusPending: { color: COLORS.primary },
};

export default function PaymentScreen({ navigation, route }) {
  const { user } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [matchId, setMatchId] = useState(route.params?.matchId || "");
  const [loading, setLoading] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [pollInterval, setPollInterval] = useState(null);

  const handlePay = async () => {
    if (!phoneNumber || !amount) {
      Alert.alert("Error", "Please enter phone number and amount");
      return;
    }
    setLoading(true);
    try {
      const result = await initiatePayment({
        match_id: matchId || undefined,
        phone_number: phoneNumber,
        amount: parseFloat(amount),
      });
      setPaymentResult(result);
      setLoading(false);

      // Poll payment status every 5 seconds for up to 2 minutes
      let attempts = 0;
      const interval = setInterval(async () => {
        attempts++;
        try {
          const status = await getPaymentStatus(result.checkout_request_id);
          if (status.status !== "pending") {
            clearInterval(interval);
            setPaymentResult({ ...paymentResult, ...status });
            if (status.status === "completed") {
              Alert.alert("Payment Successful", "Your payment was completed successfully.");
            } else if (status.status === "failed") {
              Alert.alert("Payment Failed", status.result_desc || "Payment failed");
            }
          } else if (attempts >= 24) {
            clearInterval(interval);
            Alert.alert("Payment Pending", "Payment is still being processed. Check status later.");
          }
        } catch (e) {
          // Ignore polling errors
        }
      }, 5000);
      setPollInterval(interval);
    } catch (err) {
      setLoading(false);
      Alert.alert("Payment failed", err.message || "Unknown error");
    }
  };

  const statusColor = paymentResult?.status === "completed" ? COLORS.success :
    paymentResult?.status === "failed" ? COLORS.danger : COLORS.primary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>M-Pesa Payment</Text>
        <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: 12 }}>
          Pay for match replay processing via Safaricom M-Pesa
        </Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            placeholder="07XXXXXXXX"
            keyboardType="phone-pad"
            maxLength={10}
          />

          <Text style={styles.fieldLabel}>Amount (KES)</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            placeholder="500"
            keyboardType="numeric"
          />

          <Text style={styles.fieldLabel}>Match ID (optional)</Text>
          <TextInput
            style={styles.input}
            value={matchId}
            onChangeText={setMatchId}
            placeholder="Leave blank for general payment"
          />

          {loading ? (
            <View style={{ padding: 16, alignItems: "center" }}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={{ marginTop: 10, color: COLORS.textSecondary }}>Processing payment…</Text>
            </View>
          ) : (
            <TouchableOpacity onPress={handlePay} style={styles.button}>
              <Text style={styles.buttonText}>Pay with M-Pesa</Text>
            </TouchableOpacity>
          )}
        </View>

        {paymentResult && (
          <View style={styles.paymentStatusCard}>
            <Text style={styles.statusTitle}>Payment Status</Text>
            <Text style={[styles.statusValue, { color: statusColor }]}>
              {paymentResult.status?.toUpperCase()}
            </Text>
            <Text style={styles.statusValue}>Amount: KES {paymentResult.amount}</Text>
            <Text style={styles.statusValue}>Phone: {paymentResult.phone_number}</Text>
            {paymentResult.checkout_request_id && (
              <Text style={styles.statusValue}>Checkout ID: {paymentResult.checkout_request_id}</Text>
            )}
            {paymentResult.mpesa_receipt_number && (
              <Text style={[styles.statusValue, { color: COLORS.success }]}>
                M-Pesa Receipt: {paymentResult.mpesa_receipt_number}
              </Text>
            )}
            {paymentResult.result_desc && (
              <Text style={styles.statusValue}>{paymentResult.result_desc}</Text>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
