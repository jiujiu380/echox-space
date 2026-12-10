import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Avatar, Btn, Logo, RoundIconButton, Screen } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

type Mode = "login" | "register";

export default function LoginScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { signIn, signedIn, user, online, server } = useApp();
  const [mode, setMode] = useState<Mode>("login");
  const [account, setAccount] = useState(signedIn ? "" : "");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/profile" as never);
  };

  const submit = async () => {
    if (busy) return;
    setError("");
    if (!account.trim()) return setError(mode === "login" ? "请输入邮箱或用户名" : "请输入邮箱");
    if (!password.trim()) return setError("请输入密码");
    if (mode === "register" && !nickname.trim()) return setError("请输入昵称");
    if (password.trim().length < 6) return setError("密码至少 6 位");
    setBusy(true);
    try {
      if (mode === "register" && online) {
        await api.register({ account: account.trim(), password, nickname: nickname.trim() });
      }
      await signIn(account.trim(), password);
      toast.show(mode === "login" ? "欢迎回来" : "欢迎加入回声空间", "sparkles");
      close();
    } catch (e) {
      setError((e as Error).message || "操作失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 4 }}>
        <Logo width={92} />
        <RoundIconButton icon="close" onPress={close} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: 36 }}>
          <Text style={{ fontSize: 30, lineHeight: 39, fontWeight: "700", color: colors.ink, letterSpacing: -0.8 }}>
            {mode === "login" ? "欢迎回到\n回声空间" : "成为新的\n回响者"}
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 9, lineHeight: 18 }}>
            {mode === "login" ? "登录后，继续你未说完的话。" : "注册一个账号，把你的作品留在这里。"}
          </Text>

          <View style={{ flexDirection: "row", gap: 22, marginTop: 26, marginBottom: 18 }}>
            {(["login", "register"] as Mode[]).map((item) => (
              <Pressable key={item} onPress={() => { setMode(item); setError(""); }} style={{ paddingBottom: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: mode === item ? "700" : "500", color: mode === item ? colors.ink : colors.faint }}>
                  {item === "login" ? "登录" : "注册"}
                </Text>
                {mode === item ? <View style={{ height: 2, borderRadius: 1, backgroundColor: colors.brand, marginTop: 5 }} /> : null}
              </Pressable>
            ))}
          </View>

          {mode === "register" ? (
            <View style={{ marginBottom: 10 }}>
              <Text style={{ fontSize: 10.5, color: colors.sub, marginBottom: 6, marginLeft: 2 }}>昵称</Text>
              <View style={{ flexDirection: "row", alignItems: "center", height: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, gap: 9 }}>
                <Ionicons name="person-outline" size={16} color={colors.faint} />
                <TextInput
                  value={nickname}
                  onChangeText={setNickname}
                  placeholder="你希望大家怎么称呼你"
                  placeholderTextColor={colors.faint}
                  maxLength={16}
                  style={{ flex: 1, fontSize: 13.5, color: colors.ink }}
                />
              </View>
            </View>
          ) : null}

          <Text style={{ fontSize: 10.5, color: colors.sub, marginBottom: 6, marginLeft: 2 }}>{mode === "login" ? "邮箱 / 用户名" : "邮箱"}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", height: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, gap: 9 }}>
            <Ionicons name="mail-outline" size={16} color={colors.faint} />
            <TextInput
              value={account}
              onChangeText={setAccount}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="name@example.com"
              placeholderTextColor={colors.faint}
              style={{ flex: 1, fontSize: 13.5, color: colors.ink }}
            />
          </View>

          <Text style={{ fontSize: 10.5, color: colors.sub, marginTop: 14, marginBottom: 6, marginLeft: 2 }}>密码</Text>
          <View style={{ flexDirection: "row", alignItems: "center", height: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, gap: 9 }}>
            <Ionicons name="lock-closed-outline" size={16} color={colors.faint} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholder="至少 6 位"
              placeholderTextColor={colors.faint}
              style={{ flex: 1, fontSize: 13.5, color: colors.ink }}
            />
            <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
              <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={16} color={colors.faint} />
            </Pressable>
          </View>

          {mode === "login" ? (
            <Pressable onPress={() => toast.show("请通过管理员重置密码", "lock-open-outline")} style={{ alignSelf: "flex-end", marginTop: 10 }}>
              <Text style={{ fontSize: 10.5, color: colors.sub }}>忘记密码？</Text>
            </Pressable>
          ) : null}

          {error ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 12 }}>
              <Ionicons name="alert-circle" size={13} color={colors.danger} />
              <Text style={{ fontSize: 10.5, color: colors.danger }}>{error}</Text>
            </View>
          ) : null}

          <Btn title={busy ? "请稍候…" : mode === "login" ? "登录" : "注册并登录"} onPress={submit} loading={busy} full size="lg" style={{ marginTop: 20 }} />

          <View style={{ flexDirection: "row", justifyContent: "center", gap: 4, marginTop: 16 }}>
            <Text style={{ fontSize: 9.5, color: colors.faint }}>继续即表示同意</Text>
            <Text style={{ fontSize: 9.5, color: colors.brand }}>《用户协议》</Text>
            <Text style={{ fontSize: 9.5, color: colors.faint }}>与</Text>
            <Text style={{ fontSize: 9.5, color: colors.brand }}>《隐私政策》</Text>
          </View>

          {!online ? (
            <View style={{ marginTop: 26, padding: 14, borderRadius: 16, backgroundColor: colors.surfaceAlt, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="flask-outline" size={13} color={colors.brand} />
                <Text style={{ fontSize: 10.5, color: colors.ink, fontWeight: "600" }}>本地演示模式</Text>
              </View>
              <Text style={{ fontSize: 9.5, lineHeight: 16, color: colors.faint, marginTop: 5 }}>
                当前未连接服务器（{server || "未配置地址"}），任意邮箱与 6 位以上密码均可登录演示账号。配置 gly 后台地址后即可使用真实账号。
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 26, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Avatar user={user} size={22} />
              <Text style={{ fontSize: 9.5, color: colors.faint }}>当前已登录 {user.name} · 切换账号</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
