import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { JobProvider, useJob } from "./src/context/JobContext";
import HomeScreen from "./src/screens/HomeScreen";
import UploadScreen from "./src/screens/UploadScreen";
import StatsScreen from "./src/screens/StatsScreen";
import RenderScreen from "./src/screens/RenderScreen";
import PaymentScreen from "./src/screens/PaymentScreen";
import LoginScreen from "./src/screens/LoginScreen";
import SignupScreen from "./src/screens/SignupScreen";

const Stack = createStackNavigator();

function MainNavigator() {
  const { signOut } = useAuth();

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          background: "#000000",
          card: "#1C1C1E",
          text: "#FFFFFF",
          border: "#2C2C2E",
          primary: "#0A84FF",
        },
      }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
        <StatusBar style="light" backgroundColor="#000000" />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: "#000000" },
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Upload" component={UploadScreen} />
          <Stack.Screen name="Stats" component={StatsScreen} />
          <Stack.Screen name="Render" component={RenderScreen} />
          <Stack.Screen name="Payment" component={PaymentScreen} />
        </Stack.Navigator>
      </SafeAreaView>
    </NavigationContainer>
  );
}

function AuthNavigator() {
  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          background: "#000000",
          card: "#1C1C1E",
          text: "#FFFFFF",
          border: "#2C2C2E",
          primary: "#0A84FF",
        },
      }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
        <StatusBar style="light" backgroundColor="#000000" />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: "#000000" },
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </Stack.Navigator>
      </SafeAreaView>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AuthProvider>
        <JobProvider>
          <AppContent />
        </JobProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000", justifyContent: "center", alignItems: "center" }}>
        <StatusBar style="light" backgroundColor="#000000" />
      </SafeAreaView>
    );
  }

  return user ? <MainNavigator /> : <AuthNavigator />;
}
