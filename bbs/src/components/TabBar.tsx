import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";
import { mono } from "../theme";

const META: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; active: keyof typeof Ionicons.glyphMap }> = {
  index: { label: "首页", icon: "home-outline", active: "home" },
  resources: { label: "资源", icon: "layers-outline", active: "layers" },
  messages: { label: "消息", icon: "chatbubbles-outline", active: "chatbubbles" },
  profile: { label: "我的", icon: "person-outline", active: "person" }
};

type TabRoute = { key: string; name: string; params?: object };
type TabBarProps = {
  state: { index: number; routes: TabRoute[] };
  navigation?: {
    emit: (event: { type: "tabPress"; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
  navigateToTab?: (key: string) => void;
};

export function AppTabBar({ state, navigation, navigateToTab }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { messages } = useApp();
  const router = useRouter();
  const unread = messages.reduce((sum, m) => sum + m.unread, 0);

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          paddingBottom: Math.max(insets.bottom, 6)
        }
      ]}
    >
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const meta = META[route.name] ?? META.index;
          const focused = state.index === index;
          const onPress = () => {
            if (focused) return;
            if (navigation) {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!event.defaultPrevented) navigation.navigate(route.name, route.params);
              return;
            }
            if (navigateToTab) {
              navigateToTab(route.key);
              return;
            }
            router.navigate(route.name === "index" ? "/" : (("/" + route.name) as never));
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.6 : 1 }]}
            >
              {focused ? <View style={[styles.activeLine, { backgroundColor: colors.brand }]} /> : null}
              <View style={{ position: "relative" }}>
                <Ionicons name={focused ? meta.active : meta.icon} size={20} color={focused ? colors.brand : colors.tabInactive} />
                {route.name === "messages" && unread > 0 ? (
                  <View style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.surface }]}>
                    <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={{
                  fontSize: 9,
                  letterSpacing: 0.6,
                  marginTop: 4,
                  fontWeight: "700",
                  color: focused ? colors.ink : colors.tabInactive
                }}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingTop: 4,
    zIndex: 50
  },
  row: { flexDirection: "row", height: 54, alignItems: "center" },
  item: { flex: 1, height: 54, alignItems: "center", justifyContent: "center" },
  activeLine: { position: "absolute", top: -4, width: 34, height: 2 },
  badge: {
    position: "absolute",
    top: -6,
    right: -10,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 3,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  badgeText: { color: "#fff", fontSize: 8, fontWeight: "700", fontFamily: mono }
});
