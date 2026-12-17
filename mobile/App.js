import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import {
  DarkTheme,
  NavigationContainer,
  useNavigationContainerRef,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { JobProvider } from "./src/context/JobContext";
import HomeScreen from "./src/screens/HomeScreen";
import UploadScreen from "./src/screens/UploadScreen";
import StatsScreen from "./src/screens/StatsScreen";
import RenderScreen from "./src/screens/RenderScreen";
import PaymentScreen from "./src/screens/PaymentScreen";
import LoginScreen from "./src/screens/LoginScreen";
import SignupScreen from "./src/screens/SignupScreen";

const Stack = createStackNavigator();

const NAV_THEME = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    background: "#000000",
    card: "#1C1C1E",
    text: "#FFFFFF",
    border: "#2C2C2E",
    primary: "#0A84FF",
  },
};

function MainNavigator() {
  const { signOut } = useAuth();
  const navigationRef = useNavigationContainerRef();
  const [activeRoute, setActiveRoute] = useState("Home");

  const syncRoute = () => {
    const route = navigationRef.getCurrentRoute();
    if (route?.name) {
      setActiveRoute(route.name);
    }
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={syncRoute}
      onStateChange={syncRoute}
      theme={NAV_THEME}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
        <StatusBar style="light" backgroundColor="#000000" />
        <View style={{ flex: 1 }}>
          <Stack.Navigator
            screenOptions={{
              headerShown: true,
              headerStyle: {
                backgroundColor: "#1C1C1E",
                borderBottomColor: "#2C2C2E",
                borderBottomWidth: 1,
                elevation: 0,
                shadowOpacity: 0,
              },
              headerTintColor: "#FFFFFF",
              headerTitleStyle: { fontWeight: "700" },
              cardStyle: { backgroundColor: "#000000" },
            }}
          >
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ title: "Matches", headerLeft: () => null }}
            />
            <Stack.Screen
              name="Upload"
              component={UploadScreen}
              options={{ title: "Upload Video" }}
            />
            <Stack.Screen
              name="Stats"
              component={StatsScreen}
              options={{ title: "Match Stats" }}
            />
            <Stack.Screen
              name="Render"
              component={RenderScreen}
              options={{ title: "Render Replay" }}
            />
            <Stack.Screen
              name="Payment"
              component={PaymentScreen}
              options={{ title: "Payment" }}
            />
          </Stack.Navigator>
        </View>

        <View
          style={{
            flexDirection: "row",
            backgroundColor: "#1C1C1E",
            borderTopWidth: 1,
            borderTopColor: "#2C2C2E",
            paddingVertical: 10,
            paddingHorizontal: 16,
            justifyContent: "space-around",
            alignItems: "center",
          }}
        >
          <TouchableOpacity
            onPress={() => navigationRef.navigate("Home")}
            style={{ paddingVertical: 6, paddingHorizontal: 16 }}
          >
            <Text
              style={{
                color: activeRoute === "Home" ? "#0A84FF" : "#8E8E93",
                fontWeight: activeRoute === "Home" ? "700" : "500",
                fontSize: 14,
              }}
            >
              Matches
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigationRef.navigate("Upload")}
            style={{ paddingVertical: 6, paddingHorizontal: 16 }}
          >
            <Text
              style={{
                color: activeRoute === "Upload" ? "#0A84FF" : "#8E8E93",
                fontWeight: activeRoute === "Upload" ? "700" : "500",
                fontSize: 14,
              }}
            >
              Upload
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={signOut}
            style={{ paddingVertical: 6, paddingHorizontal: 16 }}
          >
            <Text style={{ color: "#FF453A", fontWeight: "500", fontSize: 14 }}>
              Sign Out
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </NavigationContainer>
  );
}

function AuthNavigator() {
  return (
    <NavigationContainer theme={NAV_THEME}>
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
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: "#000000",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <StatusBar style="light" backgroundColor="#000000" />
      </SafeAreaView>
    );
  }

  return user ? <MainNavigator /> : <AuthNavigator />;
}
