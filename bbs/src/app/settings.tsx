import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Btn, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import type { ThemeMode } from "../theme";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

const THEMES: { key: ThemeMode; label: string; hint: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "system", label: "跟随系统", hint: "随手机的深浅色自动切换", icon: "phone-portrait-outline" },
  { key: "light", label: "日间模式", hint: "白底深字，留白更轻", icon: "sunny-outline" },
  { key: "dark", label: "夜间模式", hint: "深空墨蓝，适合夜晚", icon: "moon-outline" }
];

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { server, setServer, online, signedIn, signOut, user, refresh, lastError } = useApp();
  const [value, setValue] = useState(server);
  const [saving, setSaving] = useState(false);

  const saveServer = async () => {
    setSaving(true);
    const ok = await setServer(value);
    setSaving(false);
    toast.show(ok ? "已连接服务器" : value.trim() ? "连接失败，请检查地址与接口" : "已切换到本地演示数据", ok ? "cloud-done-outline" : "cloud-offline-outline");
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="设置" subtitle="让回声空间更像你" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <Text style={{ fontSize: 10.5, color: colors.faint, marginBottom: 8, marginLeft: 4 }}>外观</Text>
        <View style={{ borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
          {THEMES.map((item, index) => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setMode(item.key)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 13,
                  borderBottomWidth: index === THEMES.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  borderBottomColor: colors.line
                }}
              >
                <View style={{ width: 32, height: 32, borderRadius: 0, backgroundColor: active ? colors.brandSoft : colors.surfaceAlt, alignItems: "center", justifyContent: "center", marginRight: 11 }}>
                  <Ionicons name={item.icon} size={16} color={active ? colors.brand : colors.sub} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, color: colors.ink, fontWeight: active ? "600" : "400" }}>{item.label}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>{item.hint}</Text>
                </View>
                {active ? <Ionicons name="checkmark-circle" size={18} color={colors.brand} /> : <View style={{ width: 18, height: 18, borderRadius: 0, borderWidth: 1, borderColor: colors.line }} />}
              </Pressable>
            );
          })}
        </View>

        <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 20, marginBottom: 8, marginLeft: 4 }}>账号</Text>
        <View style={{ borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 13 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, color: colors.ink }}>{signedIn ? user.name : "未登录"}</Text>
              <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>UID {signedIn ? user.uid : "—"} · {user.title || "回声旅人"}</Text>
            </View>
            <Pressable onPress={() => router.push("/login")} style={{ paddingHorizontal: 12, height: 30, borderRadius: 0, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 10.5, color: colors.brand, fontWeight: "600" }}>{signedIn ? "切换账号" : "登录"}</Text>
            </Pressable>
          </View>
          {signedIn ? (
            <Pressable
              onPress={() => {
                signOut();
                toast.show("已退出当前账号", "log-out-outline");
              }}
              style={{ paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }}
            >
              <Text style={{ fontSize: 12.5, color: colors.danger }}>退出登录</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 20, marginBottom: 8, marginLeft: 4 }}>服务器</Text>
        <View style={{ borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <View style={{ width: 5, height: 5, borderRadius: 0, backgroundColor: online ? colors.success : colors.warning }} />
            <Text style={{ fontSize: 9.5, color: colors.faint }}>{online ? "已连接 · " + server : server ? "未连接 · " + (lastError || "检查地址后重试") : "本地演示数据（未连接服务器）"}</Text>
          </View>
          <TextInput
            value={value}
            onChangeText={setValue}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://your-domain.com/gly"
            placeholderTextColor={colors.faint}
            style={{
              height: 44,
              borderRadius: 0,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surfaceAlt,
              paddingHorizontal: 12,
              fontSize: 11.5,
              color: colors.ink
            }}
          />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <Btn title={saving ? "连接中…" : "保存并连接"} size="sm" onPress={saveServer} loading={saving} style={{ flex: 1 }} />
            <Pressable
              onPress={() => {
                void refresh();
                toast.show("正在刷新数据", "refresh-outline");
              }}
              style={{ width: 42, height: 34, borderRadius: 0, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}
            >
              <Ionicons name="refresh" size={16} color={colors.sub} />
            </Pressable>
          </View>
          <Text style={{ fontSize: 9, lineHeight: 15, color: colors.faint, marginTop: 9 }}>
            填写 gly 后台地址，支持 http/https；带不带 /api 都可以，App 会自动补全。留空则使用内置演示数据。
          </Text>
        </View>

        <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 20, marginBottom: 8, marginLeft: 4 }}>其他</Text>
        <View style={{ borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
          {[
            { label: "帮助与反馈", icon: "help-buoy-outline" as const, onPress: () => router.push("/help") },
            { label: "关于我们", icon: "information-circle-outline" as const, onPress: () => router.push("/about") },
            {
              label: "检查更新",
              icon: "cloud-upload-outline" as const,
              onPress: () => toast.show("已是最新版本 v" + (Constants.expoConfig?.version ?? "1.0.0"), "checkmark-circle-outline")
            },
            { label: "清除缓存", icon: "trash-outline" as const, onPress: () => toast.show("缓存已清理", "sparkles-outline") }
          ].map((item, index) => (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 13,
                borderBottomWidth: index === 3 ? 0 : StyleSheet.hairlineWidth,
                borderBottomColor: colors.line
              }}
            >
              <Ionicons name={item.icon} size={16} color={colors.sub} style={{ marginRight: 11 }} />
              <Text style={{ flex: 1, fontSize: 12.5, color: colors.ink }}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.faint} />
            </Pressable>
          ))}
        </View>

        <Text style={{ fontSize: 9.5, color: colors.faint, textAlign: "center", marginTop: 24, letterSpacing: 0.5 }}>
          回声空间 v{Constants.expoConfig?.version ?? "1.0.0"} · ECHO SPACE
        </Text>
      </ScrollView>
    </Screen>
  );
}
