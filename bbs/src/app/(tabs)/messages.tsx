import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { MicroLabel, Screen, TopBar } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { timeAgo } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";
import { mono } from "../../theme";

export default function MessagesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { messages, notifications } = useApp();
  const totalUnread = messages.reduce((sum, item) => sum + item.unread, 0);

  return (
    <Screen>
      <TopBar />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <View>
              <MicroLabel>INBOX / 消息</MicroLabel>
              <Text style={{ fontSize: 34, fontWeight: "700", color: colors.ink, letterSpacing: -1.2, marginTop: 6 }}>消息</Text>
              <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 6 }}>所有与你有关的回响，都在这里</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 30, fontWeight: "700", color: colors.ink, fontFamily: mono, letterSpacing: -1 }}>
                {String(totalUnread).padStart(2, "0")}
              </Text>
              <Text style={{ fontSize: 8, letterSpacing: 1.4, color: colors.faint, marginTop: 2 }}>UNREAD</Text>
            </View>
          </View>
        </View>

        <View style={{ marginHorizontal: 16, borderWidth: 1, borderColor: colors.line }}>
          {messages.map((item, index) => {
            const latest = notifications.find((n) => n.kind === item.kind);
            return (
              <Pressable
                key={item.kind}
                onPress={() => router.push({ pathname: "/messages/[kind]", params: { kind: item.kind } })}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 14,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  borderBottomWidth: index === messages.length - 1 ? 0 : 1,
                  borderBottomColor: colors.line
                })}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderWidth: 1,
                    borderColor: colors.line,
                    backgroundColor: colors.surfaceAlt,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={19} color={item.tint} />
                  {item.unread > 0 ? (
                    <View
                      style={{
                        position: "absolute",
                        top: -1,
                        right: -1,
                        minWidth: 15,
                        height: 15,
                        paddingHorizontal: 3,
                        backgroundColor: colors.danger,
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 8, fontWeight: "700", fontFamily: mono }}>{item.unread}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>{item.title}</Text>
                      <Text style={{ fontSize: 8, letterSpacing: 1, color: colors.faint, fontFamily: mono }}>
                        {String(index + 1).padStart(2, "0")}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 9, color: colors.faint, fontFamily: mono }}>{timeAgo(latest?.createdAt ?? item.updatedAt)}</Text>
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 10.5, color: colors.sub, marginTop: 5 }}>
                    {latest?.title ? latest.title + " · " : ""}
                    {latest?.body ?? item.preview}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.faint} style={{ marginLeft: 8 }} />
              </Pressable>
            );
          })}
        </View>

        <View style={{ alignItems: "center", marginTop: 22, flexDirection: "row", justifyContent: "center", gap: 5 }}>
          <Ionicons name="lock-closed-outline" size={11} color={colors.faint} />
          <Text style={{ fontSize: 9, color: colors.faint, letterSpacing: 0.4 }}>消息仅你自己可见</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
