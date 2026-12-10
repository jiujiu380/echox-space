import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { timeAgo } from "../../lib/format";
import { withAlpha } from "../../theme";
import { useTheme } from "../../lib/theme-context";

export default function MessagesScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { messages, notifications } = useApp();
  const totalUnread = messages.reduce((sum, item) => sum + item.unread, 0);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <View>
              <Text style={{ fontSize: 30, fontWeight: "700", color: colors.ink, letterSpacing: -0.8 }}>消息</Text>
              <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 6 }}>所有与你有关的回响，都在这里</Text>
            </View>
            {totalUnread > 0 ? (
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 10,
                  backgroundColor: colors.brandSoft
                }}
              >
                <Text style={{ fontSize: 11, color: colors.brand, fontWeight: "600" }}>{totalUnread} 条未读</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 10 }}>
          {messages.map((item) => {
            const latest = notifications.find((n) => n.kind === item.kind);
            return (
              <Pressable
                key={item.kind}
                onPress={() => router.push({ pathname: "/messages/[kind]", params: { kind: item.kind } })}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.line,
                    opacity: pressed ? 0.9 : 1
                  }
                ]}
              >
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 15,
                    backgroundColor: withAlpha(item.tint, isDark ? 0.2 : 0.11),
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={21} color={item.tint} />
                  {item.unread > 0 ? (
                    <View
                      style={{
                        position: "absolute",
                        top: -3,
                        right: -3,
                        minWidth: 16,
                        height: 16,
                        paddingHorizontal: 4,
                        borderRadius: 8,
                        backgroundColor: colors.danger,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1.5,
                        borderColor: colors.surface
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 8.5, fontWeight: "700" }}>{item.unread}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink }}>{item.title}</Text>
                    <Text style={{ fontSize: 9.5, color: colors.faint }}>{timeAgo(latest?.createdAt ?? item.updatedAt)}</Text>
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 11.5, color: colors.sub, marginTop: 4 }}>
                    {latest?.title ? latest.title + " · " : ""}
                    {latest?.body ?? item.preview}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={15} color={colors.faint} style={{ marginLeft: 8 }} />
              </Pressable>
            );
          })}
        </View>

        <View style={{ alignItems: "center", marginTop: 26 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons name="shield-checkmark-outline" size={12} color={colors.faint} />
            <Text style={{ fontSize: 10, color: colors.faint }}>消息仅你自己可见</Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth
  }
});
