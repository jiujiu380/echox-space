import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import React from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { Avatar, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { timeAgo } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export default function InviteScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { invite } = useApp();

  const copy = async (value: string, label: string) => {
    await Clipboard.setStringAsync(value);
    toast.show(label + "已复制", "copy-outline");
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="邀请有奖" subtitle="和喜欢的人，待在同一个回声里" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <View style={{ borderRadius: 24, overflow: "hidden" }}>
          <LinearGradient
            colors={["#0B1A2E", "#11417A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20 }}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={{ position: "absolute", right: -50, top: -50, width: 210, height: 210, borderRadius: 105, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }} />
              <View style={{ position: "absolute", right: 10, top: 0, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" }} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="gift" size={15} color="#8FC1FF" />
              <Text style={{ fontSize: 10, letterSpacing: 2, color: "rgba(226,239,255,0.7)", fontWeight: "700" }}>INVITE & EARN</Text>
            </View>
            <Text style={{ fontSize: 24, fontWeight: "700", color: "#FFFFFF", marginTop: 12, letterSpacing: -0.4 }}>一起回响，彼此照亮</Text>
            <Text style={{ fontSize: 11.5, color: "rgba(226,239,255,0.62)", marginTop: 6 }}>每邀请一位好友，你和对方都能获得回声币</Text>
            <View style={{ flexDirection: "row", gap: 30, marginTop: 18 }}>
              <View>
                <Text style={{ fontSize: 24, fontWeight: "700", color: "#FFFFFF" }}>{invite.total}</Text>
                <Text style={{ fontSize: 9.5, color: "rgba(226,239,255,0.56)", marginTop: 2 }}>已邀请好友</Text>
              </View>
              <View>
                <Text style={{ fontSize: 24, fontWeight: "700", color: "#FFFFFF" }}>{invite.coins}</Text>
                <Text style={{ fontSize: 9.5, color: "rgba(226,239,255,0.56)", marginTop: 2 }}>累计获得回声币</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={{ marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
          <Text style={{ fontSize: 10.5, color: colors.faint }}>我的邀请码</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 7 }}>
            <Text style={{ flex: 1, fontSize: 25, fontWeight: "700", color: colors.ink, letterSpacing: 3 }}>{invite.code}</Text>
            <Pressable
              onPress={() => copy(invite.code, "邀请码")}
              style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }}
            >
              <Ionicons name="copy-outline" size={16} color={colors.brand} />
            </Pressable>
          </View>

          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 14 }} />

          <Text style={{ fontSize: 10.5, color: colors.faint }}>分享链接</Text>
          <Pressable onPress={() => copy(invite.link, "分享链接")} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 7 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 11, color: colors.sub }}>{invite.link}</Text>
            <Ionicons name="copy-outline" size={13} color={colors.faint} />
          </Pressable>

          <Pressable
            onPress={() => Share.share({ message: "我在回声空间，一个让表达有回响的地方。用我的邀请码 " + invite.code + " 加入：" + invite.link }).catch(() => {})}
            style={{ height: 44, borderRadius: 13, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 7, marginTop: 16 }}
          >
            <Ionicons name="share-social-outline" size={16} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "600" }}>分享给好友</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: 16, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 }}>
            <Ionicons name="reader-outline" size={14} color={colors.brand} />
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.ink }}>邀请说明</Text>
          </View>
          {invite.rules.map((rule, index) => (
            <View key={index} style={{ flexDirection: "row", gap: 8, marginBottom: index === invite.rules.length - 1 ? 0 : 7 }}>
              <Text style={{ fontSize: 9.5, color: colors.brand, fontWeight: "700", marginTop: 2 }}>0{index + 1}</Text>
              <Text style={{ flex: 1, fontSize: 10.5, lineHeight: 17, color: colors.sub }}>{rule}</Text>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.ink }}>我邀请的人</Text>
            <Text style={{ fontSize: 10, color: colors.faint }}>共 {invite.invited.length} 位</Text>
          </View>
          <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
            {invite.invited.map((item, index) => (
              <View
                key={item.user.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  borderBottomWidth: index === invite.invited.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  borderBottomColor: colors.line
                }}
              >
                <Avatar user={item.user} size={34} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>{item.user.name}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>
                    UID {item.user.uid} · {timeAgo(item.joinedAt)}加入
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.success }}>+{item.reward}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
