import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider, useApp } from "../lib/app-context";
import { ThemeProvider, useTheme } from "../lib/theme-context";
import { ToastProvider } from "../lib/toast";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppProvider>
          <ToastProvider>
            <ThemedRoot />
          </ToastProvider>
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AuthGate() {
  const { server, ready, signedIn } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!ready || !server || signedIn) return;
    if (pathname === "/login" || pathname === "/settings" || pathname === "/about") return;
    router.replace("/login");
  }, [ready, server, signedIn, pathname, router]);
  return null;
}

function ThemedRoot() {
  const { colors, scheme } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: Platform.OS === "web" ? (scheme === "dark" ? "#000" : "#E6E9F0") : colors.bg, alignItems: "center" }}>
      <View style={{ flex: 1, width: "100%", maxWidth: Platform.OS === "web" ? 560 : undefined, backgroundColor: colors.bg, overflow: "hidden" }}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <AuthGate />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: "slide_from_right"
          }}
        >
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen name="source/[id]" />
          <Stack.Screen name="app/[id]" />
          <Stack.Screen name="messages/[kind]" />
          <Stack.Screen name="admin/index" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="admin/panel" options={{ animation: "fade" }} />
          <Stack.Screen name="vip" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="checkin" options={{ animation: "slide_from_bottom" }} />
        </Stack>
      </View>
    </View>
  );
}
