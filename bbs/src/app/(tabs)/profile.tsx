import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Avatar, MicroLabel, Screen, TopBar } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { joinedDays } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";
import { mono } from "../../theme";

function InfoRow({
  label,
  value,
  last,
  onPress,
  hint
}: {
  label: string;
  value: string;
  last?: boolean;
  onPress?: () => void;
  hint?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.line,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface
      })}
    >
      <View style={{ width: 76 }}>
        <Text style={{ fontSize: 9.5, color: colors.faint }}>{label}</Text>
        {hint ? <Text style={{ fontSize: 8, color: colors.faint, marginTop: 2, opacity: 0.8 }}>{hint}</Text> : null}
      </View>
      <Text style={{ flex: 1, fontSize: 12, color: colors.ink, textAlign: "right" }} numberOfLines={2}>
        {value}
      </Text>
      {onPress ? <Ionicons name="chevron-forward" size={12} color={colors.faint} style={{ marginLeft: 7 }} /> : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user, vip, wallet, checkin, uploads, refresh, home } = useApp();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 560);
  const [refreshing, setRefreshing] = useState(false);
  const days = joinedDays(user.joinedAt);
  const isVip = vip.active;

  const quickActions = [
    { key: "wallet", title: "我的钱包", hint: (wallet.balance || user.coins).toLocaleString() + " 回声币", icon: "wallet-outline" as const, route: "/wallet" },
    { key: "redeem", title: "卡密兑换", hint: "兑换好礼与权益", icon: "gift-outline" as const, route: "/redeem" },
    { key: "ranking", title: "用户排行", hint: "看看谁在发光", icon: "trophy-outline" as const, route: "/ranking" },
    { key: "downloads", title: "下载记录", hint: "最近下载的资源", icon: "cloud-download-outline" as const, route: "/downloads" }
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
      <TopBar />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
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
        <View style={{ paddingHorizontal: 16, paddingTop: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <View>
              <MicroLabel>ACCOUNT / {user.uid}</MicroLabel>
              <Text style={{ fontSize: 34, fontWeight: "700", color: colors.ink, letterSpacing: -1.2, marginTop: 6 }}>我的</Text>
            </View>
            <Pressable
              onPress={() => router.push("/checkin")}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                height: 34,
                paddingHorizontal: 10,
                borderWidth: 1,
                borderColor: colors.lineStrong,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.7 : 1
              })}
            >
              <Ionicons name={checkin.todayChecked ? "checkmark" : "calendar-outline"} size={14} color={colors.brand} />
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.ink }}>{checkin.todayChecked ? "已签到" : "签到"}</Text>
              <Text style={{ fontSize: 8.5, color: colors.faint, fontFamily: mono }}>{checkin.streak}D</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <View style={{ backgroundColor: "#0A1624", borderWidth: 1, borderColor: "#0A1624", overflow: "hidden" }}>
            <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.brand }} />
            <View style={{ position: "absolute", right: -6, top: 2 }}>
              <Text style={{ fontSize: 54, fontWeight: "700", color: "rgba(255,255,255,0.045)", fontFamily: mono }}>{user.uid}</Text>
            </View>
            <View style={{ padding: 16, paddingLeft: 19 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <Avatar user={user} size={62} ring />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF", letterSpacing: -0.4 }} numberOfLines={1}>
                      {user.name}
                    </Text>
                    {isVip ? (
                      <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderWidth: 1, borderColor: "#D9B57B" }}>
                        <Text style={{ fontSize: 8, color: "#D9B57B", fontWeight: "700", letterSpacing: 0.6 }}>VIP</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={{ fontSize: 9.5, color: "rgba(255,255,255,0.52)", marginTop: 4 }}>
                    {user.title || "回声旅人"} · LV.{user.level} · 加入 {days} 天
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 10.5, lineHeight: 17, color: "rgba(255,255,255,0.62)", marginTop: 7 }}>
                    {user.bio || "还没有写下个人简介。"}
                  </Text>
                </View>
                <Pressable
                  onPress={() => router.push("/edit-profile")}
                  style={({ pressed }) => ({
                    height: 30,
                    paddingHorizontal: 9,
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.28)",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.7 : 1
                  })}
                >
                  <Text style={{ fontSize: 9.5, color: "#FFFFFF", fontWeight: "600" }}>编辑资料</Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: "row", marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.12)" }}>
                {[
                  { label: "UID", value: user.uid },
                  { label: "加入", value: days + " 天" },
                  { label: "回声币", value: wallet.balance.toLocaleString() }
                ].map((item, index) => (
                  <View key={item.label} style={{ flex: 1, borderLeftWidth: index === 0 ? 0 : 1, borderLeftColor: "rgba(255,255,255,0.12)", paddingLeft: index === 0 ? 0 : 12 }}>
                    <Text style={{ fontSize: 8, letterSpacing: 1.3, color: "rgba(255,255,255,0.36)" }}>{item.label}</Text>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#FFFFFF", marginTop: 4, fontFamily: mono }}>{item.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <View style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.ink }}>个人资料</Text>
                <Text style={{ fontSize: 8, letterSpacing: 1.2, color: colors.faint, fontFamily: mono }}>PROFILE DATA</Text>
              </View>
              <Pressable onPress={() => router.push("/edit-profile")} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                <Text style={{ fontSize: 9.5, color: colors.brand, fontWeight: "600" }}>修改</Text>
                <Ionicons name="arrow-forward" size={10} color={colors.brand} />
              </Pressable>
            </View>
            <InfoRow label="昵称" value={user.name} onPress={() => router.push("/edit-profile")} />
            <InfoRow label="邮箱" value={user.email || "未绑定"} />
            <InfoRow label="手机号" value={user.phone || "未填写"} onPress={() => router.push("/edit-profile")} />
            <InfoRow label="身份" value={user.title || "回声旅人"} />
            <InfoRow label="等级" value={"LV." + user.level} />
            <InfoRow label="加入时间" value={user.joinedAt + "（" + days + " 天）"} />
            <InfoRow label="UID" value={user.uid} last />
          </View>
        </View>

        <Pressable
          onPress={() => router.push("/vip")}
          style={({ pressed }) => ({
            marginHorizontal: 16,
            marginTop: 12,
            borderWidth: 1,
            borderColor: isVip ? colors.gold : colors.line,
            backgroundColor: colors.surface,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            gap: 9,
            opacity: pressed ? 0.82 : 1
          })}
        >
          <View style={{ width: 22, height: 22, backgroundColor: isVip ? colors.gold : colors.brand, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="diamond" size={11} color="#FFFFFF" />
          </View>
          <Text style={{ flex: 1, fontSize: 11, color: colors.gold, fontWeight: "700" }} numberOfLines={1}>
            {isVip ? "尊敬的VIP用户，您好。" : "VIP | 年会员低至" + home.config.vipPrice + "元！"}
          </Text>
          <Text style={{ fontSize: 9.5, color: colors.gold }}>{isVip ? "查看权益" : "去查看"}</Text>
          <Ionicons name="chevron-forward" size={11} color={colors.gold} />
        </Pressable>

        <View style={{ paddingHorizontal: 16, marginTop: 14, flexDirection: "row", flexWrap: "wrap", gap: 1 }}>
          {quickActions.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => router.push(item.route as never)}
              style={({ pressed }) => ({
                width: (W - 33) / 2,
                backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                borderWidth: 1,
                borderColor: colors.line,
                padding: 13
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Ionicons name={item.icon} size={16} color={colors.brand} />
                <Ionicons name="arrow-up-outline" size={13} color={colors.faint} style={{ transform: [{ rotate: "45deg" }] }} />
              </View>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.ink, marginTop: 12 }}>{item.title}</Text>
              <Text style={{ fontSize: 9, color: colors.faint, marginTop: 3 }} numberOfLines={1}>{item.hint}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <View style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingTop: 12, paddingBottom: 9 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors.ink }}>我的上传</Text>
              <Pressable onPress={() => router.push("/uploads")} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                <Text style={{ fontSize: 9.5, color: colors.sub }}>全部</Text>
                <Ionicons name="chevron-forward" size={11} color={colors.faint} />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", paddingBottom: 14 }}>
              {[
                { label: "源码", value: uploads.sources },
                { label: "应用", value: uploads.apps },
                { label: "帖子", value: uploads.posts }
              ].map((item, index) => (
                <React.Fragment key={item.label}>
                  <View style={{ flex: 1, alignItems: "center" }}>
                    <Text style={{ fontSize: 20, fontWeight: "700", color: colors.ink, fontFamily: mono }}>{item.value}</Text>
                    <Text style={{ fontSize: 9, color: colors.faint, marginTop: 3 }}>我上传的{item.label}</Text>
                  </View>
                  {index < 2 ? <View style={{ width: 1, backgroundColor: colors.line, marginVertical: 4 }} /> : null}
                </React.Fragment>
              ))}
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 14, flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => router.push("/invite")}
            style={({ pressed }) => ({ flex: 1, padding: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.surfaceAlt : colors.surface })}
          >
            <Ionicons name="gift-outline" size={15} color={colors.brand} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink, marginTop: 9 }}>邀请有奖</Text>
            <Text style={{ fontSize: 9, color: colors.faint, marginTop: 3 }}>邀请好友，得回声币</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/admin" as never)}
            style={({ pressed }) => ({ flex: 1, padding: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.surfaceAlt : colors.surface })}
          >
            <Ionicons name="shield-checkmark-outline" size={15} color={colors.gold} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.ink, marginTop: 9 }}>管理中心</Text>
            <Text style={{ fontSize: 9, color: colors.faint, marginTop: 3 }}>管理员与审核员入口</Text>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <View style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
            {[
              { label: "设置", icon: "settings-outline" as const, route: "/settings" },
              { label: "帮助与反馈", icon: "help-buoy-outline" as const, route: "/help" },
              { label: "浏览记录", icon: "time-outline" as const, route: "/history" },
              { label: "关于我们", icon: "information-circle-outline" as const, route: "/about" }
            ].map((item, index, arr) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route as never)}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  borderBottomWidth: index === arr.length - 1 ? 0 : 1,
                  borderBottomColor: colors.line,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface
                })}
              >
                <Ionicons name={item.icon} size={15} color={colors.sub} />
                <Text style={{ flex: 1, fontSize: 12, color: colors.ink, marginLeft: 10 }}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={13} color={colors.faint} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ alignItems: "center", marginTop: 22 }}>
          <Text style={{ fontSize: 8, letterSpacing: 2, color: colors.faint }}>ECHO SPACE · V1.2.0</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

