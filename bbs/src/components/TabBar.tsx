import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";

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
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { messages } = useApp();
  const unread = messages.reduce((sum, m) => sum + m.unread, 0);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 2 }]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.line,
            shadowColor: colors.ink
          }
        ]}
      >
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
            router.navigate(route.name === "index" ? "/" : ("/" + route.name) as never);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={({ pressed }) => [
                styles.item,
                focused && { backgroundColor: colors.brandSoft },
                pressed && { opacity: 0.75 }
              ]}
            >
              <View>
                <Ionicons name={focused ? meta.active : meta.icon} size={22} color={focused ? colors.brand : colors.tabInactive} />
                {route.name === "messages" && unread > 0 ? (
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: colors.danger, borderColor: colors.surface }
                    ]}
                  >
                    <Text style={styles.dotText}>{unread > 9 ? "9+" : unread}</Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={{
                  fontSize: 10,
                  marginTop: 2,
                  fontWeight: focused ? "700" : "500",
                  color: focused ? colors.brand : colors.tabInactive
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
  wrap: { position: "absolute", left: 16, right: 16, zIndex: 50 },
  bar: {
    height: Platform.OS === "ios" ? 70 : 66,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16
  },
  item: {
    flex: 1,
    height: 52,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center"
  },
  dot: {
    position: "absolute",
    top: -5,
    right: -9,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center"
  },
  dotText: { color: "#fff", fontSize: 8, fontWeight: "700" }
});
