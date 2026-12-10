import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, EmptyState, PageHeader, Screen } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { timeAgo } from "../../lib/format";
import type { MessageKind } from "../../lib/types";
import { withAlpha } from "../../theme";
import { useTheme } from "../../lib/theme-context";

const META: Record<string, { title: string; hint: string; icon: keyof typeof Ionicons.glyphMap; tint: string }> = {
  notice: { title: "公告", hint: "站点动态与版本更新", icon: "megaphone", tint: "#2E8BFF" },
  interact: { title: "互动", hint: "点赞、评论与提及", icon: "heart", tint: "#E5484D" },
  system: { title: "系统", hint: "账号与安全通知", icon: "settings", tint: "#12A47A" },
  audit: { title: "审核", hint: "投稿与内容的审核结果", icon: "shield-checkmark", tint: "#E08A2E" },
  dm: { title: "私信", hint: "与其他回响者的对话", icon: "chatbubble-ellipses", tint: "#7C5CFF" }
};

export default function MessageKindScreen() {
  const { kind: raw } = useLocalSearchParams<{ kind: string }>();
  const kind = (raw && META[raw] ? raw : "notice") as MessageKind;
  const meta = META[kind];
  const { colors, isDark } = useTheme();
  const { notifications, markRead } = useApp();
  const list = notifications.filter((item) => item.kind === kind);

  useEffect(() => {
    markRead(kind);
  }, [kind, markRead]);

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title={meta.title} subtitle={meta.hint} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            padding: 14,
            borderRadius: 18,
            backgroundColor: withAlpha(meta.tint, isDark ? 0.14 : 0.08),
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: withAlpha(meta.tint, 0.18),
            marginBottom: 14
          }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: withAlpha(meta.tint, 0.16), alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={meta.icon} size={19} color={meta.tint} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>{meta.title}消息</Text>
            <Text style={{ fontSize: 10.5, color: colors.sub, marginTop: 3 }}>共 {list.length} 条 · 所有内容仅你自己可见</Text>
          </View>
        </View>

        {list.length ? (
          <View style={{ gap: 10 }}>
            {list.map((item) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.9 : 1 }
                ]}
              >
                {item.from ? (
                  <Avatar user={item.from} size={38} />
                ) : (
                  <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: withAlpha(meta.tint, 0.12), alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={meta.icon} size={18} color={meta.tint} />
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: 11 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink, flex: 1 }} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.read ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brand, marginLeft: 8 }} /> : null}
                    <Text style={{ fontSize: 9, color: colors.faint, marginLeft: 8 }}>{timeAgo(item.createdAt)}</Text>
                  </View>
                  <Text style={{ fontSize: 11.5, lineHeight: 18, color: colors.sub, marginTop: 5 }} numberOfLines={3}>
                    {item.body}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState icon="notifications-off-outline" title="这里还很安静" desc={"有新的" + meta.title + "消息时，会第一时间出现在这里。"} />
        )}

        <View style={{ alignItems: "center", marginTop: 24 }}>
          <Text style={{ fontSize: 9.5, color: colors.faint }}>已展示最近 30 天的消息</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth
  }
});
