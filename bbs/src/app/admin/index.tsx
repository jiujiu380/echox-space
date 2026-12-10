import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { CodeCaptcha, makeCaptcha } from "../../components/Captcha";
import { Btn, PageHeader, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { useApp } from "../../lib/app-context";
import { withAlpha } from "../../theme";
import { useTheme } from "../../lib/theme-context";
import { useToast } from "../../lib/toast";

const STEPS = ["管理密钥", "邮箱验证", "图形验证"];

export default function AdminGateScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { online, adminRole, adminVerify, user } = useApp();
  const [key, setKey] = useState("");
  const [email, setEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [localCode, setLocalCode] = useState(makeCaptcha());
  const [remote, setRemote] = useState<{ token: string; image: string } | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (adminRole) router.replace("/admin/panel");
  }, [adminRole, router]);

  useEffect(() => {
    if (!online) return;
    let alive = true;
    api
      .captcha("admin")
      .then((res) => {
        if (alive) setRemote(res);
      })
      .catch(() => {
        if (alive) setRemote(null);
      });
    return () => {
      alive = false;
    };
  }, [online]);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const refreshCaptcha = () => {
    setLocalCode(makeCaptcha());
    setCaptcha("");
    if (online) {
      api
        .captcha("admin")
        .then(setRemote)
        .catch(() => setRemote(null));
    }
  };

  const sendCode = async () => {
    if (!email.trim()) {
      setError("请先填写管理员邮箱");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("管理员邮箱格式不正确");
      return;
    }
    setError("");
    if (online) {
      try {
        const result = await api.sendCode(email.trim(), "admin");
        toast.show(result.debugCode ? "验证码（开发模式）：" + result.debugCode : "验证码已发送至邮箱", "mail-outline");
      } catch (e) {
        toast.show((e as Error).message || "验证码发送失败", "alert-circle-outline");
        return;
      }
    } else {
      toast.show("演示环境验证码：888888", "mail-outline");
    }
    setCountdown(60);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setCountdown((v) => {
        if (v <= 1) {
          if (timer.current) clearInterval(timer.current);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
  };

  const submit = async () => {
    if (busy) return;
    setError("");
    if (!key.trim()) return setError("请输入管理密钥");
    if (!email.trim()) return setError("请输入管理员邮箱");
    if (!emailCode.trim()) return setError("请输入邮箱验证码");
    if (!captcha.trim()) return setError("请输入图形验证码");
    if (!online && captcha.trim().toUpperCase() !== localCode) {
      setError("图形验证码不正确");
      refreshCaptcha();
      return;
    }
    setBusy(true);
    try {
      await adminVerify({
        key: key.trim(),
        emailCode: emailCode.trim(),
        captchaToken: remote?.token ?? "local",
        captcha: captcha.trim().toUpperCase()
      });
      toast.show("身份验证通过", "shield-checkmark");
      router.replace("/admin/panel");
    } catch (e) {
      setError((e as Error).message || "验证失败，请重试");
      if (!online) refreshCaptcha();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="管理中心" subtitle="仅限管理员与审核员" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 36 }}>
          <View style={{ borderRadius: 22, overflow: "hidden" }}>
            <LinearGradient
              colors={isDark ? ["#0D1A2C", "#152A44"] : ["#0B1A2E", "#123A66"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ padding: 20 }}
            >
              <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" }}>
                <Ionicons name="shield-checkmark" size={22} color="#8FC1FF" />
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF", marginTop: 14 }}>站务人员身份验证</Text>
              <Text style={{ fontSize: 11.5, lineHeight: 18, color: "rgba(220,235,255,0.6)", marginTop: 6 }}>
                需要依次完成管理密钥、邮箱验证码与图形验证码三重校验。审核员仅可进入审核队列。
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 16 }}>
                {STEPS.map((step, index) => (
                  <React.Fragment key={step}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ fontSize: 8, color: "rgba(255,255,255,0.8)", fontWeight: "700" }}>{index + 1}</Text>
                      </View>
                      <Text style={{ fontSize: 9, color: "rgba(255,255,255,0.62)" }}>{step}</Text>
                    </View>
                    {index < STEPS.length - 1 ? <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.16)", marginHorizontal: 8 }} /> : null}
                  </React.Fragment>
                ))}
              </View>
            </LinearGradient>
          </View>

          <View style={{ marginTop: 14, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 16 }}>
            <Text style={{ fontSize: 10.5, color: colors.sub, marginBottom: 6 }}>管理密钥</Text>
            <View style={{ flexDirection: "row", alignItems: "center", height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceAlt, paddingHorizontal: 12, gap: 8 }}>
              <Ionicons name="key-outline" size={15} color={colors.faint} />
              <TextInput
                value={key}
                onChangeText={setKey}
                secureTextEntry
                placeholder="请输入后台设置的管理密钥"
                placeholderTextColor={colors.faint}
                style={{ flex: 1, fontSize: 13, color: colors.ink }}
              />
            </View>

            <Text style={{ fontSize: 10.5, color: colors.sub, marginTop: 14, marginBottom: 6 }}>管理员邮箱</Text>
            <View style={{ flexDirection: "row", alignItems: "center", height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceAlt, paddingHorizontal: 12, gap: 8 }}>
              <Ionicons name="mail-outline" size={15} color={colors.faint} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="name@example.com"
                placeholderTextColor={colors.faint}
                style={{ flex: 1, fontSize: 13, color: colors.ink }}
              />
            </View>

            <Text style={{ fontSize: 10.5, color: colors.sub, marginTop: 14, marginBottom: 6 }}>邮箱验证码</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1, flexDirection: "row", alignItems: "center", height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceAlt, paddingHorizontal: 12, gap: 8 }}>
                <Ionicons name="mail-unread-outline" size={15} color={colors.faint} />
                <TextInput
                  value={emailCode}
                  onChangeText={setEmailCode}
                  keyboardType="number-pad"
                  placeholder="6 位验证码"
                  placeholderTextColor={colors.faint}
                  maxLength={6}
                  style={{ flex: 1, fontSize: 13, color: colors.ink, letterSpacing: 1 }}
                />
              </View>
              <Pressable
                onPress={sendCode}
                disabled={countdown > 0}
                style={{ width: 104, height: 46, borderRadius: 12, backgroundColor: countdown > 0 ? colors.surfaceAlt : colors.brandSoft, alignItems: "center", justifyContent: "center" }}
              >
                <Text style={{ fontSize: 10.5, color: countdown > 0 ? colors.faint : colors.brand, fontWeight: "600" }}>
                  {countdown > 0 ? countdown + "s 后重发" : "获取验证码"}
                </Text>
              </Pressable>
            </View>

            <Text style={{ fontSize: 10.5, color: colors.sub, marginTop: 14, marginBottom: 6 }}>图形验证码</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1, height: 48, flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceAlt, paddingHorizontal: 12 }}>
                <TextInput
                  value={captcha}
                  onChangeText={setCaptcha}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="输入右侧 6 位字符"
                  placeholderTextColor={colors.faint}
                  maxLength={6}
                  style={{ flex: 1, fontSize: 14, color: colors.ink, letterSpacing: 2, fontWeight: "600" }}
                />
              </View>
              <Pressable onPress={refreshCaptcha} style={{ height: 48 }}>
                {remote?.image ? (
                  <Image source={{ uri: remote.image }} style={{ width: 138, height: 48, borderRadius: 11 }} resizeMode="cover" />
                ) : (
                  <CodeCaptcha code={localCode} />
                )}
              </Pressable>
            </View>
            {!online ? (
              <Text style={{ fontSize: 9, color: colors.faint, marginTop: 8 }}>
                演示模式：密钥 ECHOX2026，验证码任意 6 位数字均可用（邮件验证码 888888）。
              </Text>
            ) : null}

            {error ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 12 }}>
                <Ionicons name="alert-circle" size={13} color={colors.danger} />
                <Text style={{ fontSize: 10.5, color: colors.danger }}>{error}</Text>
              </View>
            ) : null}

            <Btn title={busy ? "验证中…" : "验证并进入"} onPress={submit} loading={busy} full style={{ marginTop: 16 }} />
          </View>

          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 14, paddingHorizontal: 4 }}>
            <Ionicons name="lock-closed-outline" size={13} color={colors.faint} style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 9.5, lineHeight: 16, color: colors.faint }}>
              当前账号：{user.name}（{user.title || "普通用户"}）。三重验证通过后，本次会话在后台有效期内保持登录；请勿在公共设备上使用管理中心。
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
