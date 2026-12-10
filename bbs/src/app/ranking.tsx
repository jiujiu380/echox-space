import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, PageHeader, Screen, Segmented } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { ranking as demoRanking } from "../lib/demo";
import type { RankEntry, RankType } from "../lib/types";
import { useTheme } from "../lib/theme-context";

const TYPES: { key: RankType; label: string }[] = [
  { key: "source", label: "源码上传" },
  { key: "post", label: "帖子" },
  { key: "level", label: "等级" },
  { key: "coin", label: "回声币" }
];

export default function RankingScreen() {
  const { colors, isDark } = useTheme();
  const { online } = useApp();
  const [type, setType] = useState<RankType>("source");
  const [entries, setEntries] = useState<RankEntry[]>(() => demoRanking("source"));

  useEffect(() => {
    setEntries(demoRanking(type));
    if (online) {
      api.ranking(type).then((data) => setEntries(data)).catch(() => {});
    }
  }, [type, online]);

  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  const order = [top[1], top[0], top[2]].filter(Boolean) as RankEntry[];

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="用户排行" subtitle="每一个名字，都来自真实的参与" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 36 }}>
        <Segmented options={TYPES} value={type} onChange={(key) => setType(key as RankType)} />

        <View style={{ alignItems: "center", marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success }} />
            <Text style={{ fontSize: 9.5, color: colors.faint }}>排行实时更新 · 每日 00:00 结算</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 6, marginTop: 18 }}>
          {order.map((entry) => {
            const first = entry.rank === 1;
            const size = first ? 58 : entry.rank === 2 ? 46 : 42;
            return (
              <View key={entry.rank} style={{ width: 100, alignItems: "center" }}>
                {first ? (
                  <Ionicons name="trophy" size={18} color={colors.gold} style={{ marginBottom: 4 }} />
                ) : (
                  <View style={{ height: 22 }} />
                )}
                <View style={{ padding: 2, borderRadius: 999, borderWidth: 2, borderColor: first ? colors.gold : entry.rank === 2 ? colors.faint : "#C98B5A" }}>
                  <Avatar user={entry.user} size={size} />
                </View>
                <Text numberOfLines={1} style={{ fontSize: first ? 13 : 12, fontWeight: "700", color: colors.ink, marginTop: 7, maxWidth: 94 }}>
                  {entry.user.name}
                </Text>
                <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>{entry.value} {entry.unit}</Text>
                <LinearGradient
                  colors={first ? ["#F4D9A4", "#D9A85A"] : entry.rank === 2 ? ["#E4EAF3", "#BECBDA"] : ["#F0D3BB", "#CE9A70"]}
                  style={{
                    width: "100%",
                    height: first ? 54 : entry.rank === 2 ? 40 : 32,
                    borderTopLeftRadius: 12,
                    borderTopRightRadius: 12,
                    marginTop: 9,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Text style={{ fontSize: first ? 18 : 14, fontWeight: "700", color: "rgba(31,24,12,0.55)" }}>{entry.rank}</Text>
                </LinearGradient>
              </View>
            );
          })}
        </View>

        <View style={{ marginTop: 18, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
          {rest.map((entry, index) => (
            <View
              key={entry.rank}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                borderBottomWidth: index === rest.length - 1 ? 0 : StyleSheet.hairlineWidth,
                borderBottomColor: colors.line
              }}
            >
              <Text style={{ width: 24, fontSize: 12, fontWeight: "700", color: colors.faint, fontVariant: ["tabular-nums"] }}>{entry.rank}</Text>
              <Avatar user={entry.user} size={34} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>{entry.user.name}</Text>
                <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>UID {entry.user.uid}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.ink, fontVariant: ["tabular-nums"] }}>{entry.value}</Text>
                <Text style={{ fontSize: 8.5, color: colors.faint, marginTop: 2 }}>{entry.unit}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={{ fontSize: 9.5, lineHeight: 16, color: colors.faint, marginTop: 16, textAlign: "center" }}>
          排行依据公开数据统计，包含已通过审核的内容{isDark ? "" : ""}。
        </Text>
      </ScrollView>
    </Screen>
  );
}
