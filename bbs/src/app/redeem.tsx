import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Btn, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { shortDate } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export default function RedeemScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { home, redeem, redeemRecords } = useApp();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ reward: string; proof: string } | null>(null);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess(null);
    const result = await redeem(code);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    const record = redeemRecords.find((r) => r.code === code.trim().toUpperCase());
    setSuccess({ reward: result.reward ?? "兑换奖励", proof: result.proof ?? record?.proof ?? "" });
    setCode("");
    toast.show("兑换成功", "checkmark-circle");
  };

  const copy = async (value: string) => {
    await Clipboard.setStringAsync(value);
    toast.show("已复制到剪贴板", "copy-outline");
  };

  const service = home.config.customerService;

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="卡密兑换" subtitle="输入兑换码，把礼物带回家" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <View style={{ borderRadius: 22, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="gift" size={20} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>兑换回声礼物</Text>
              <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 3 }}>兑换码由管理员发放，请勿泄露给他人</Text>
            </View>
          </View>

          <TextInput
            value={code}
            onChangeText={(v) => {
              setCode(v.toUpperCase());
              setError("");
            }}
            placeholder="ECHOXKM12345678"
            placeholderTextColor={colors.faint}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={20}
            style={{
              marginTop: 16,
              height: 52,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: error ? colors.danger : colors.line,
              backgroundColor: colors.surfaceAlt,
              paddingHorizontal: 14,
              fontSize: 15,
              letterSpacing: 1.2,
              color: colors.ink,
              fontWeight: "600"
            }}
          />
          {error ? <Text style={{ fontSize: 10.5, color: colors.danger, marginTop: 8 }}>{error}</Text> : null}
          <Btn title={busy ? "兑换中…" : "立即兑换"} onPress={submit} loading={busy} full style={{ marginTop: 14 }} />

          {success ? (
            <View style={{ marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: colors.successSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.success }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.success }}>兑换成功</Text>
              </View>
              <Text style={{ fontSize: 12, color: colors.ink, marginTop: 8 }}>{success.reward}</Text>
              {success.proof ? (
                <Pressable onPress={() => copy(success.proof)} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <Text style={{ fontSize: 10.5, color: colors.sub }}>兑换凭证</Text>
                  <Text style={{ fontSize: 10.5, color: colors.ink, fontWeight: "600", letterSpacing: 0.6 }}>{success.proof}</Text>
                  <Ionicons name="copy-outline" size={12} color={colors.brand} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={{ marginTop: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 }}>
            <Ionicons name="information-circle-outline" size={14} color={colors.brand} />
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.ink }}>温馨提示</Text>
          </View>
          {home.config.redeemTips.map((tip, index) => (
            <View key={index} style={{ flexDirection: "row", gap: 7, marginBottom: index === home.config.redeemTips.length - 1 ? 0 : 7 }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.brand, marginTop: 6 }} />
              <Text style={{ flex: 1, fontSize: 10.5, lineHeight: 17, color: colors.sub }}>{tip}</Text>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: colors.ink }}>兑换记录</Text>
            <Text style={{ fontSize: 10, color: colors.faint }}>共 {redeemRecords.length} 条</Text>
          </View>
          {redeemRecords.length ? (
            <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
              {redeemRecords.map((record, index) => (
                <View
                  key={record.id}
                  style={{
                    paddingVertical: 13,
                    borderBottomWidth: index === redeemRecords.length - 1 ? 0 : StyleSheet.hairlineWidth,
                    borderBottomColor: colors.line
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>{record.reward}</Text>
                    <Text style={{ fontSize: 9.5, color: colors.faint }}>{shortDate(record.createdAt)}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                    <Text style={{ fontSize: 9.5, color: colors.faint }}>{record.user}</Text>
                    <Text style={{ fontSize: 9.5, color: colors.faint }}>·</Text>
                    <Pressable onPress={() => copy(record.proof)} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Text style={{ fontSize: 9.5, color: colors.brand, letterSpacing: 0.4 }}>{record.proof}</Text>
                      <Ionicons name="copy-outline" size={10} color={colors.brand} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ padding: 20, borderRadius: 18, backgroundColor: colors.surface, alignItems: "center" }}>
              <Text style={{ fontSize: 11, color: colors.faint }}>还没有兑换记录</Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={() => {
            if (home.config.serviceLink) Linking.openURL(home.config.serviceLink).catch(() => {});
            else toast.show("客服联系方式由管理员配置", "headset-outline");
          }}
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 16,
            backgroundColor: colors.brandSoft,
            flexDirection: "row",
            alignItems: "center",
            gap: 10
          }}
        >
          <Ionicons name="headset-outline" size={18} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: colors.brand }}>兑换遇到问题？</Text>
            <Text style={{ fontSize: 9.5, color: colors.sub, marginTop: 3 }}>联系客服 {service}，并附上兑换凭证</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={colors.brand} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
