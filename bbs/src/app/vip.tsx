import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Btn, PageHeader, Screen } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { money } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export default function VipScreen() {
  const { colors, isDark } = useTheme();
  const toast = useToast();
  const { vip, online } = useApp();
  const [selected, setSelected] = useState(vip.plans.find((p) => p.popular)?.id ?? vip.plans[0]?.id ?? 1);
  const plan = vip.plans.find((p) => p.id === selected) ?? vip.plans[0];
  const active = vip.active;

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="会员权益" subtitle={active ? "VIP 有效期至 " + (vip.until ?? "") : "解锁更完整的回声空间"} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 120 }}>
        <View style={{ borderRadius: 24, overflow: "hidden" }}>
          <LinearGradient
            colors={isDark ? ["#1B1408", "#3B2A11"] : ["#171204", "#4B3511"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20, minHeight: 150 }}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={{ position: "absolute", right: -30, top: -60, width: 210, height: 210, borderRadius: 105, borderWidth: 1, borderColor: "rgba(232,190,121,0.2)" }} />
              <View style={{ position: "absolute", right: 24, top: -18, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: "rgba(232,190,121,0.14)" }} />
              <Text style={{ position: "absolute", right: 12, bottom: -22, fontSize: 92, fontWeight: "800", color: "rgba(232,190,121,0.07)", letterSpacing: -4 }}>VIP</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
              <Ionicons name="diamond" size={14} color="#E8BE79" />
              <Text style={{ fontSize: 10, letterSpacing: 2.4, color: "#E8BE79", fontWeight: "700" }}>ECHO PRIME</Text>
            </View>
            <Text style={{ fontSize: 24, fontWeight: "700", color: "#FFF7E8", marginTop: 14, letterSpacing: -0.4 }}>
              {active ? "尊敬的VIP用户，您好" : "让每一次表达，被更好地看见"}
            </Text>
            <Text style={{ fontSize: 11.5, color: "rgba(250,235,208,0.62)", marginTop: 7 }}>
              {active ? "有效期至 " + (vip.until ?? "") + " · 感谢你的支持" : "专属配色、回声币加成、投稿优先与更多权益"}
            </Text>
          </LinearGradient>
        </View>

        <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
          {vip.plans.map((item) => {
            const on = item.id === selected;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelected(item.id)}
                style={({ pressed }) => ({
                  flex: 1,
                  paddingVertical: 14,
                  paddingHorizontal: 8,
                  borderRadius: 18,
                  backgroundColor: on ? colors.goldSoft : colors.surface,
                  borderWidth: on ? 1.5 : StyleSheet.hairlineWidth,
                  borderColor: on ? colors.gold : colors.line,
                  alignItems: "center",
                  opacity: pressed ? 0.85 : 1
                })}
              >
                {item.popular ? (
                  <View style={{ position: "absolute", top: -9, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: colors.gold }}>
                    <Text style={{ fontSize: 8, color: "#FFFFFF", fontWeight: "700" }}>最受欢迎</Text>
                  </View>
                ) : null}
                <Text style={{ fontSize: 11.5, color: on ? colors.gold : colors.sub, fontWeight: "600" }}>{item.name}</Text>
                <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: 8, gap: 1 }}>
                  <Text style={{ fontSize: 12, color: on ? colors.gold : colors.ink, marginBottom: 4 }}>¥</Text>
                  <Text style={{ fontSize: 23, fontWeight: "700", color: on ? colors.gold : colors.ink, letterSpacing: -0.6 }}>
                    {Number.isInteger(item.price) ? item.price : item.price.toFixed(1)}
                  </Text>
                </View>
                {item.origin ? (
                  <Text style={{ fontSize: 8.5, color: colors.faint, textDecorationLine: "line-through", marginTop: 2 }}>¥{item.origin}</Text>
                ) : (
                  <Text style={{ fontSize: 8.5, color: colors.faint, marginTop: 2 }}>{item.days} 天</Text>
                )}
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    marginTop: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: on ? colors.gold : "transparent",
                    borderWidth: on ? 0 : 1,
                    borderColor: colors.lineStrong
                  }}
                >
                  {on ? <Ionicons name="checkmark" size={10} color="#FFFFFF" /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: colors.gold }} />
            <Text style={{ fontSize: 15.5, fontWeight: "700", color: colors.ink }}>会员权益对比</Text>
          </View>
          <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, overflow: "hidden" }}>
            <View style={{ flexDirection: "row", paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.surfaceAlt }}>
              <Text style={{ flex: 1, fontSize: 10, color: colors.faint }}>权益</Text>
              <Text style={{ width: 54, fontSize: 10, color: colors.faint, textAlign: "center" }}>免费</Text>
              <Text style={{ width: 54, fontSize: 10, color: colors.gold, textAlign: "center", fontWeight: "700" }}>VIP</Text>
            </View>
            {vip.benefits.map((item, index) => (
              <View
                key={item.title}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                  borderTopColor: colors.line
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 12, color: colors.ink, fontWeight: "500" }}>{item.title}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{item.desc}</Text>
                </View>
                <Text style={{ width: 54, fontSize: 10.5, color: colors.sub, textAlign: "center" }}>{item.free}</Text>
                <Text style={{ width: 54, fontSize: 10.5, color: colors.gold, textAlign: "center", fontWeight: "600" }}>{item.vip}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: colors.goldSoft, borderWidth: StyleSheet.hairlineWidth, borderColor: isDark ? "rgba(232,190,121,0.2)" : "#EBD8B2" }}>
          <Text style={{ fontSize: 10.5, lineHeight: 17, color: colors.gold }}>
            会员属于虚拟服务，开通后不支持退款。价格与权益由站点管理员配置，实际以支付页面为准。
          </Text>
        </View>
      </ScrollView>

      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: 8,
          backgroundColor: colors.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.line,
          flexDirection: "row",
          alignItems: "center",
          gap: 14
        }}
      >
        <View>
          <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
            <Text style={{ fontSize: 12, color: colors.gold, marginBottom: 3 }}>¥</Text>
            <Text style={{ fontSize: 24, fontWeight: "700", color: colors.gold }}>{plan ? money(plan.price).replace("¥", "") : "0"}</Text>
          </View>
          <Text style={{ fontSize: 9, color: colors.faint }}>{plan ? plan.name : ""} · 自动续费可关闭</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Btn
          title={active ? "立即续费" : "开通会员"}
          variant="gold"
          size="md"
          onPress={async () => {
            if (!plan) return;
            if (online) {
              try {
                await api.vipOrder(plan.id);
                toast.show("订单已提交，管理员确认支付后生效", "diamond-outline");
              } catch (e) {
                toast.show((e as Error).message || "提交失败", "alert-circle-outline");
              }
              return;
            }
            toast.show("已提交开通申请，请在网页端完成支付", "diamond-outline");
          }}
          style={{ minWidth: 132 }}
        />
      </View>
    </Screen>
  );
}
