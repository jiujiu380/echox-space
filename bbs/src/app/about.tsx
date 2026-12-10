import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Constants from "expo-constants";
import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Logo, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

const VALUES = [
  { title: "真实", desc: "真实的人，真实的表达，不制造虚假的热闹。", icon: "sparkles-outline" as const },
  { title: "克制", desc: "少一点打扰，多一点留白，让内容自己说话。", icon: "leaf-outline" as const },
  { title: "长期", desc: "慢一点没关系，我们想把这件事做久一点。", icon: "infinite-outline" as const },
  { title: "同行", desc: "和一群认真的人，把喜欢的事一起做久。", icon: "people-outline" as const }
];

export default function AboutScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { home, user } = useApp();
  const version = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="关于我们" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={{ alignItems: "center", paddingTop: 10 }}>
          <Logo width={168} />
          <Text style={{ fontSize: 9.5, color: colors.faint, letterSpacing: 2.4, marginTop: 10 }}>VERSION {version}</Text>
          <Text style={{ fontSize: 13, color: colors.sub, marginTop: 14, textAlign: "center", paddingHorizontal: 40, lineHeight: 21 }}>
            {home.config.slogan}
          </Text>
        </View>

        <View style={{ paddingHorizontal: 18, marginTop: 26 }}>
          <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink, marginBottom: 10 }}>我们为什么做回声空间</Text>
          <Text style={{ fontSize: 12, lineHeight: 21, color: colors.sub }}>
            我们想要一个不那么吵的地方。没有夸张的标题，没有让人焦虑的排行榜，只有一群认真做事的人，把自己的作品、想法和生活放进来。
          </Text>
          <Text style={{ fontSize: 12, lineHeight: 21, color: colors.sub, marginTop: 10 }}>
            你在这里说的一句话、上传的一份源码、留下的一个赞，都会像回声一样，被另一个人听见。这就是「回声空间」名字的由来。
          </Text>
        </View>

        <View style={{ paddingHorizontal: 18, marginTop: 24 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {VALUES.map((item) => (
              <View
                key={item.title}
                style={{
                  width: "47.5%",
                  flexGrow: 1,
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: colors.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.line
                }}
              >
                <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name={item.icon} size={15} color={colors.brand} />
                </View>
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: colors.ink, marginTop: 9 }}>{item.title}</Text>
                <Text style={{ fontSize: 9.5, lineHeight: 15, color: colors.faint, marginTop: 4 }}>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, marginTop: 22 }}>
          <View style={{ borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
            {[
              { label: "用户协议", icon: "document-text-outline" as const },
              { label: "隐私政策", icon: "lock-closed-outline" as const },
              { label: "开源许可", icon: "code-slash-outline" as const },
              { label: "联系团队", icon: "mail-outline" as const }
            ].map((item, index) => (
              <Pressable
                key={item.label}
                onPress={() => {
                  if (item.label === "联系团队") Linking.openURL("mailto:hello@echox.space").catch(() => {});
                  else toast.show("协议内容将在官网上展示", "document-text-outline");
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 13,
                  borderBottomWidth: index === 3 ? 0 : StyleSheet.hairlineWidth,
                  borderBottomColor: colors.line
                }}
              >
                <Ionicons name={item.icon} size={16} color={colors.sub} style={{ marginRight: 10 }} />
                <Text style={{ flex: 1, fontSize: 12.5, color: colors.ink }}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={13} color={colors.faint} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ alignItems: "center", marginTop: 26 }}>
          <LinearGradient colors={["#0B1A2E", "#123C72"]} style={{ width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#fff" }}>回</Text>
          </LinearGradient>
          <Text style={{ fontSize: 10, color: colors.faint, marginTop: 10 }}>由 {user.name} 与每一位回响者共同维护</Text>
          <Text style={{ fontSize: 9, color: colors.faint, marginTop: 4, opacity: 0.65 }}>© 2026 回声空间 ECHO SPACE · All echoes reserved.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
