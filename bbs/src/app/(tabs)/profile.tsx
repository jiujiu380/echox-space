import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { Avatar, Card, LevelBadge, ListRow, RoundIconButton, Screen } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { joinedDays, money } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { user, vip, wallet, checkin, uploads, refresh, home } = useApp();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 560);
  const [refreshing, setRefreshing] = useState(false);
  const days = joinedDays(user.joinedAt);
  const isVip = vip.active;

  const quickActions = [
    {
      key: "wallet",
      title: "我的钱包",
      hint: (wallet.balance || user.coins).toLocaleString() + " 回声币",
      icon: "wallet-outline" as const,
      tint: "#2E8BFF",
      route: "/wallet"
    },
    {
      key: "redeem",
      title: "卡密兑换",
      hint: "兑换好礼与权益",
      icon: "gift-outline" as const,
      tint: "#E08A2E",
      route: "/redeem"
    },
    {
      key: "ranking",
      title: "用户排行",
      hint: "看看谁在发光",
      icon: "trophy-outline" as const,
      tint: "#7C5CFF",
      route: "/ranking"
    },
    {
      key: "downloads",
      title: "下载记录",
      hint: "最近下载的资源",
      icon: "cloud-download-outline" as const,
      tint: "#12A47A",
      route: "/downloads"
    }
  ];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 130 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <View style={{ paddingHorizontal: 18, paddingTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <View>
              <Text style={{ fontSize: 30, fontWeight: "700", color: colors.ink, letterSpacing: -0.8 }}>我的</Text>
              <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 5 }}>在这里，安放你的回声</Text>
            </View>
            <RoundIconButton icon="settings-outline" onPress={() => router.push("/settings")} />
          </View>

          <View style={{ borderRadius: 24, overflow: "hidden" }}>
            <LinearGradient
              colors={isDark ? ["#0C1A2D", "#12345C"] : ["#0B1A2E", "#13417A"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ padding: 18 }}
            >
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <View style={{ position: "absolute", right: -60, top: -70, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }} />
                <View style={{ position: "absolute", right: -14, top: -24, width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" }} />
                <View style={{ position: "absolute", right: 30, bottom: -60, width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: "rgba(93,165,255,0.16)" }} />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Avatar user={user} size={58} ring />
                <View style={{ flex: 1, marginLeft: 13 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                    <Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "700", letterSpacing: -0.3 }} numberOfLines={1}>
                      {user.name}
                    </Text>
                    {isVip ? (
                      <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: "rgba(232,190,121,0.2)", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(232,190,121,0.55)" }}>
                        <Text style={{ color: "#F1CD8B", fontSize: 9, fontWeight: "700" }}>VIP</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ color: "rgba(219,233,252,0.62)", fontSize: 10.5, marginTop: 4 }}>
                    UID {user.uid} · 已加入回声空间 {days} 天
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                    <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.12)" }}>
                      <Text style={{ color: "rgba(255,255,255,0.88)", fontSize: 9, fontWeight: "600" }}>Lv.{user.level}</Text>
                    </View>
                    <Text style={{ color: "rgba(255,255,255,0.52)", fontSize: 9.5 }}>{user.title || "回声旅人"}</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => router.push("/checkin")}
                  style={({ pressed }) => ({
                    width: 66,
                    paddingVertical: 10,
                    borderRadius: 16,
                    backgroundColor: "rgba(255,255,255,0.12)",
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: "rgba(255,255,255,0.24)",
                    alignItems: "center",
                    opacity: pressed ? 0.75 : 1
                  })}
                >
                  <Ionicons name={checkin.todayChecked ? "checkmark-circle" : "calendar-outline"} size={17} color={colors.brand} />
                  <Text style={{ color: "#FFFFFF", fontSize: 10.5, fontWeight: "600", marginTop: 4 }}>
                    {checkin.todayChecked ? "已签到" : "签到"}
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 8, marginTop: 1 }}>连续 {checkin.streak} 天</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </View>

          <Pressable
            onPress={() => router.push("/vip")}
            style={({ pressed }) => ({
              marginTop: 12,
              borderRadius: 16,
              paddingHorizontal: 14,
              paddingVertical: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 9,
              backgroundColor: colors.goldSoft,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: isDark ? "rgba(232,190,121,0.28)" : "#EBD8B2",
              opacity: pressed ? 0.85 : 1
            })}
          >
            <View style={{ width: 24, height: 24, borderRadius: 8, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="diamond" size={12} color="#FFFFFF" />
            </View>
            <Text style={{ flex: 1, fontSize: 11.5, color: colors.gold, fontWeight: "600" }} numberOfLines={1}>
              {isVip ? "尊敬的VIP用户，您好。" : "VIP | 年会员低至" + home.config.vipPrice + "元！"}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
              <Text style={{ fontSize: 10.5, color: colors.gold }}>{isVip ? "查看权益" : "去查看"}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.gold} />
            </View>
          </Pressable>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
            {quickActions.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => router.push(item.route as never)}
                style={({ pressed }) => ({
                  width: (W - 36 - 10) / 2,
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: colors.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.line,
                  opacity: pressed ? 0.85 : 1
                })}
              >
                <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: item.tint + "1C", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name={item.icon} size={16} color={item.tint} />
                </View>
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink, marginTop: 10 }}>{item.title}</Text>
                <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }} numberOfLines={1}>
                  {item.hint}
                </Text>
              </Pressable>
            ))}
          </View>

          <Card style={{ marginTop: 14, padding: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 15, paddingTop: 14, paddingBottom: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>我的上传</Text>
              <Pressable onPress={() => router.push("/uploads")} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                <Text style={{ fontSize: 10.5, color: colors.sub }}>全部</Text>
                <Ionicons name="chevron-forward" size={12} color={colors.faint} />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", paddingBottom: 16 }}>
              {[
                { label: "源码", value: uploads.sources },
                { label: "应用", value: uploads.apps },
                { label: "帖子", value: uploads.posts }
              ].map((item, index) => (
                <React.Fragment key={item.label}>
                  <View style={{ flex: 1, alignItems: "center" }}>
                    <Text style={{ fontSize: 20, fontWeight: "700", color: colors.ink, fontVariant: ["tabular-nums"] }}>{item.value}</Text>
                    <Text style={{ fontSize: 10, color: colors.faint, marginTop: 3 }}>我上传的{item.label}</Text>
                  </View>
                  {index < 2 ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 4 }} /> : null}
                </React.Fragment>
              ))}
            </View>
          </Card>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
            <Pressable
              onPress={() => router.push("/invite")}
              style={({ pressed }) => ({
                flex: 1,
                padding: 14,
                borderRadius: 18,
                backgroundColor: colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.line,
                opacity: pressed ? 0.85 : 1
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Ionicons name="gift-outline" size={16} color={colors.brand} />
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>邀请有奖</Text>
              </View>
              <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 6 }}>邀请好友，得回声币</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/admin" as never)}
              style={({ pressed }) => ({
                flex: 1,
                padding: 14,
                borderRadius: 18,
                backgroundColor: colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.line,
                opacity: pressed ? 0.85 : 1
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.gold} />
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>管理中心</Text>
              </View>
              <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 6 }}>管理员与审核员入口</Text>
            </Pressable>
          </View>

          <Card style={{ marginTop: 14, padding: 0 }}>
            <ListRow icon="settings-outline" title="设置" onPress={() => router.push("/settings")} />
            <ListRow icon="help-buoy-outline" title="帮助与反馈" onPress={() => router.push("/help")} />
            <ListRow icon="time-outline" title="浏览记录" onPress={() => router.push("/history")} />
            <ListRow icon="information-circle-outline" title="关于我们" onPress={() => router.push("/about")} last />
          </Card>

          <View style={{ alignItems: "center", marginTop: 22 }}>
            <Text style={{ fontSize: 9.5, color: colors.faint, letterSpacing: 2 }}>ECHO SPACE</Text>
            <Text style={{ fontSize: 9, color: colors.faint, marginTop: 5, opacity: 0.7 }}>v1.0.0 · 让每一次表达，都有回响</Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
