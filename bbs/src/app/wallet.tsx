import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { PageHeader, Screen } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { shortDate } from "../lib/format";
import { withAlpha } from "../theme";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

const ACTIONS = [
  { key: "withdraw", title: "提现", hint: "至微信 / 支付宝", icon: "arrow-up-circle-outline" as const, tint: "#2E8BFF" },
  { key: "buy", title: "购买", hint: "充值回声币", icon: "add-circle-outline" as const, tint: "#12A47A" },
  { key: "lottery", title: "抽奖", hint: "试试手气", icon: "sparkles-outline" as const, tint: "#E08A2E" }
];

export default function WalletScreen() {
  const { colors, isDark } = useTheme();
  const toast = useToast();
  const { wallet, user, online } = useApp();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [channel, setChannel] = useState("微信");

  const submit = async () => {
    const value = Number(amount);
    if (!value || value <= 0) {
      toast.show("请输入正确的提现金额", "alert-circle-outline");
      return;
    }
    if (value > wallet.withdrawable) {
      toast.show("提现金额超过可提现额度", "alert-circle-outline");
      return;
    }
    if (online) {
      try {
        await api.withdraw(value, channel);
      } catch (e) {
        toast.show((e as Error).message || "提现申请失败", "alert-circle-outline");
        return;
      }
    }
    setOpen(false);
    setAmount("");
    toast.show("提现申请已提交，预计 1-3 个工作日到账", "checkmark-circle-outline");
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="我的钱包" subtitle="回声币 · 让每一次参与都有回响" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <View style={{ borderRadius: 24, overflow: "hidden" }}>
          <LinearGradient
            colors={isDark ? ["#0C1A2D", "#12345C"] : ["#0B1A2E", "#13417A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20 }}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={{ position: "absolute", right: -40, top: -50, width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }} />
              <View style={{ position: "absolute", right: 20, top: -8, width: 110, height: 110, borderRadius: 55, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" }} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
                <Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>E</Text>
              </View>
              <Text style={{ fontSize: 11, color: "rgba(226,239,255,0.7)" }}>{user.name} 的回声币</Text>
            </View>
            <Text style={{ fontSize: 40, fontWeight: "700", color: "#FFFFFF", marginTop: 12, letterSpacing: -1 }}>
              {wallet.balance.toLocaleString()}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginTop: 8 }}>
              <Text style={{ fontSize: 10.5, color: "rgba(226,239,255,0.56)" }}>可提现 {wallet.withdrawable.toLocaleString()} 回声币</Text>
              <Text style={{ fontSize: 10.5, color: "rgba(226,239,255,0.56)" }}>1 回声币 = 0.01 元</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          {ACTIONS.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => {
                if (action.key === "withdraw") setOpen(true);
                else if (action.key === "buy") toast.show("充值通道由站点管理员配置", "card-outline");
                else toast.show("抽奖活动即将开放", "sparkles-outline");
              }}
              style={({ pressed }) => ({
                flex: 1,
                paddingVertical: 14,
                borderRadius: 18,
                backgroundColor: colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.line,
                alignItems: "center",
                opacity: pressed ? 0.85 : 1
              })}
            >
              <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: withAlpha(action.tint, isDark ? 0.2 : 0.11), alignItems: "center", justifyContent: "center" }}>
                <Ionicons name={action.icon} size={17} color={action.tint} />
              </View>
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink, marginTop: 8 }}>{action.title}</Text>
              <Text style={{ fontSize: 8.5, color: colors.faint, marginTop: 3 }}>{action.hint}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.ink }}>收支明细</Text>
            <Text style={{ fontSize: 10, color: colors.faint }}>最近 30 天</Text>
          </View>
          <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
            {wallet.logs.map((log, index) => {
              const positive = log.amount > 0;
              const tint = positive ? colors.success : log.type === "lottery" ? colors.gold : colors.danger;
              const icon =
                log.type === "withdraw"
                  ? "arrow-up-circle-outline"
                  : log.type === "lottery"
                    ? "sparkles-outline"
                    : positive
                      ? "add-circle-outline"
                      : "remove-circle-outline";
              return (
                <View
                  key={log.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 13,
                    borderBottomWidth: index === wallet.logs.length - 1 ? 0 : StyleSheet.hairlineWidth,
                    borderBottomColor: colors.line
                  }}
                >
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: withAlpha(tint, 0.1), alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={icon} size={16} color={tint} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ fontSize: 12.5, color: colors.ink }}>{log.title}</Text>
                    <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{shortDate(log.createdAt)}</Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: positive ? colors.success : colors.ink, fontVariant: ["tabular-nums"] }}>
                    {positive ? "+" : ""}
                    {log.amount}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text style={{ fontSize: 9.5, lineHeight: 16, color: colors.faint, marginTop: 16 }}>
          回声币为回声空间站内积分，不可兑换为法定货币，提现规则由站点管理员配置。
        </Text>
      </ScrollView>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <Pressable style={{ flex: 1, backgroundColor: "rgba(4,10,18,0.55)" }} onPress={() => setOpen(false)} />
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              padding: 20,
              paddingBottom: 28
            }}
          >
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: "center", marginBottom: 18 }} />
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>提现回声币</Text>
            <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 5 }}>可提现 {wallet.withdrawable.toLocaleString()} 回声币</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="number-pad"
              placeholder="输入提现数量"
              placeholderTextColor={colors.faint}
              style={{
                height: 52,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surfaceAlt,
                paddingHorizontal: 14,
                fontSize: 20,
                fontWeight: "600",
                color: colors.ink,
                marginTop: 16
              }}
            />
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              {["微信", "支付宝"].map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setChannel(item)}
                  style={{
                    flex: 1,
                    height: 38,
                    borderRadius: 11,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: channel === item ? colors.brandSoft : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: channel === item ? colors.brand : colors.line
                  }}
                >
                  <Text style={{ fontSize: 11.5, color: channel === item ? colors.brand : colors.sub, fontWeight: "600" }}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={submit}
              style={{ height: 48, borderRadius: 15, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", marginTop: 18 }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "700" }}>确认提现</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}
