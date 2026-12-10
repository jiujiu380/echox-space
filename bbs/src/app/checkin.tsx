import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { compact } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export default function CheckinScreen() {
  const { colors, isDark } = useTheme();
  const toast = useToast();
  const { checkin, checkinNow } = useApp();
  const [busy, setBusy] = useState(false);

  const doCheckin = async () => {
    if (checkin.todayChecked || busy) return;
    setBusy(true);
    try {
      const reward = await checkinNow();
      toast.show("签到成功，+" + reward + " 回声币", "checkmark-circle");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="每日签到" subtitle="每天来这里，留下一声回响" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 36 }}>
        <View style={{ borderRadius: 24, overflow: "hidden" }}>
          <LinearGradient
            colors={isDark ? ["#0C1B30", "#123C6B"] : ["#0B1A2E", "#13417A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20 }}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={{ position: "absolute", right: -40, top: -50, width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" }} />
              <View style={{ position: "absolute", right: 6, top: -10, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" }} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Ionicons name="flame" size={13} color="#F2C06B" />
              <Text style={{ fontSize: 10.5, color: "rgba(255,255,255,0.66)", letterSpacing: 1 }}>连续签到</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 7, marginTop: 6 }}>
              <Text style={{ fontSize: 56, lineHeight: 62, fontWeight: "700", color: "#FFFFFF", letterSpacing: -2 }}>{checkin.streak}</Text>
              <Text style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", marginBottom: 12 }}>天</Text>
            </View>
            <Text style={{ fontSize: 11.5, color: "rgba(224,237,255,0.66)", marginTop: 2 }}>
              {checkin.todayChecked ? "今天已经留下回声，明天见。" : "再坚持 1 天，就能解锁 7 日连续奖励。"}
            </Text>
          </LinearGradient>
        </View>

        <View
          style={{
            marginTop: 14,
            borderRadius: 20,
            backgroundColor: colors.surface,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line,
            padding: 16
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>本周回声</Text>
            <Text style={{ fontSize: 10, color: colors.faint }}>12.04 — 12.10</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {checkin.days.map((day, index) => {
              const isToday = index === checkin.days.length - 1;
              return (
                <View key={day.date} style={{ alignItems: "center", flex: 1 }}>
                  <Text style={{ fontSize: 9.5, color: isToday ? colors.brand : colors.faint, fontWeight: isToday ? "700" : "400" }}>
                    {day.label}
                  </Text>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      marginTop: 7,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: day.done ? colors.brandSoft : isToday ? colors.brand : colors.surfaceAlt,
                      borderWidth: isToday && !day.done ? 1 : 0,
                      borderColor: colors.brand
                    }}
                  >
                    <Ionicons
                      name={day.done ? "checkmark" : "ellipse-outline"}
                      size={day.done ? 15 : 7}
                      color={day.done ? colors.brand : isToday ? "#FFFFFF" : colors.faint}
                    />
                  </View>
                  <Text style={{ fontSize: 8.5, color: colors.faint, marginTop: 5 }}>+{day.reward}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <Pressable
          onPress={doCheckin}
          disabled={checkin.todayChecked || busy}
          style={({ pressed }) => ({
            marginTop: 16,
            height: 52,
            borderRadius: 18,
            overflow: "hidden",
            opacity: checkin.todayChecked ? 0.55 : pressed ? 0.88 : 1
          })}
        >
          <LinearGradient
            colors={checkin.todayChecked ? [colors.surfaceAlt, colors.surfaceAlt] : ["#3D97FF", "#0F62D6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}
          >
            <Ionicons
              name={checkin.todayChecked ? "checkmark-circle-outline" : "sparkles"}
              size={17}
              color={checkin.todayChecked ? colors.sub : "#FFFFFF"}
            />
            <Text style={{ fontSize: 14, fontWeight: "700", color: checkin.todayChecked ? colors.sub : "#FFFFFF" }}>
              {checkin.todayChecked ? "今日已签到" : busy ? "签到中…" : "签到领 " + checkin.todayReward + " 回声币"}
            </Text>
          </LinearGradient>
        </Pressable>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <View style={{ flex: 1, padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>{checkin.monthCount} 天</Text>
            <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>本月已签到</Text>
          </View>
          <View style={{ flex: 1, padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>{compact(checkin.totalCoins)}</Text>
            <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>累计回声币</Text>
          </View>
        </View>

        <View style={{ marginTop: 16, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink, marginBottom: 10 }}>签到说明</Text>
          {checkin.rules.map((rule, index) => (
            <View key={rule} style={{ flexDirection: "row", gap: 8, marginBottom: index === checkin.rules.length - 1 ? 0 : 8 }}>
              <Text style={{ fontSize: 10, color: colors.brand, fontWeight: "700", marginTop: 2 }}>0{index + 1}</Text>
              <Text style={{ flex: 1, fontSize: 11, lineHeight: 18, color: colors.sub }}>{rule}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
