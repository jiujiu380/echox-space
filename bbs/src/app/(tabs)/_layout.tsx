import { Tabs } from "expo-router";
import React from "react";
import { AppTabBar } from "../../components/TabBar";
import { useTheme } from "../../lib/theme-context";

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: { display: "none" }
      }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: "首页" }} />
      <Tabs.Screen name="resources" options={{ title: "资源" }} />
      <Tabs.Screen name="messages" options={{ title: "消息" }} />
      <Tabs.Screen name="profile" options={{ title: "我的" }} />
    </Tabs>
  );
}
