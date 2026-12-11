import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Avatar, Btn, Field, MicroLabel, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { joinedDays } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";
import { mono } from "../theme";

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { user, updateProfile } = useApp();
  const [nickname, setNickname] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [avatar, setAvatar] = useState<string | undefined>(typeof user.avatar === "string" ? user.avatar : undefined);
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show("需要相册权限才能更换头像", "images-outline");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
        base64: true
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.base64) {
        setAvatar("data:" + (asset.mimeType || "image/jpeg") + ";base64," + asset.base64);
      } else if (asset.uri) {
        setAvatar(asset.uri);
      }
      setAvatarChanged(true);
    } catch {
      toast.show("头像选择失败，请重试", "alert-circle-outline");
    }
  };

  const save = async () => {
    setError("");
    if (nickname.trim().length < 2) {
      setError("昵称至少 2 个字符");
      return;
    }
    if (nickname.trim().length > 16) {
      setError("昵称最多 16 个字符");
      return;
    }
    if (phone.trim() && !/^[0-9+\-\s]{6,20}$/.test(phone.trim())) {
      setError("手机号格式不正确");
      return;
    }
    setBusy(true);
    try {
      await updateProfile({
        name: nickname.trim(),
        bio: bio.trim(),
        phone: phone.trim(),
        avatar: avatarChanged ? avatar : undefined
      });
      toast.show("个人资料已更新", "checkmark");
      router.back();
    } catch (e) {
      setError((e as Error).message || "保存失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const preview = { ...user, name: nickname || user.name, avatar: avatar ?? user.avatar };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="编辑资料" subtitle="这些信息会展示在你的帖子与个人主页" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <MicroLabel>PROFILE IMAGE</MicroLabel>
          <View style={{ marginTop: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 14, flexDirection: "row", alignItems: "center" }}>
            <Avatar user={preview} size={82} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Btn title="更换头像" size="sm" variant="outline" icon="image-outline" onPress={pickAvatar} />
              <Text style={{ fontSize: 9, lineHeight: 15, color: colors.faint, marginTop: 8 }}>
                建议使用 1:1 正方形图片，支持 JPG / PNG / WebP，最大 2MB。
              </Text>
            </View>
          </View>

          <View style={{ marginTop: 22 }}>
            <MicroLabel>BASIC INFO</MicroLabel>
          </View>
          <Field
            label="昵称"
            value={nickname}
            onChangeText={setNickname}
            placeholder="你的昵称"
            maxLength={16}
            containerStyle={{ marginTop: 10 }}
            right={<Text style={{ fontSize: 9, color: colors.faint, fontFamily: mono }}>{nickname.length}/16</Text>}
          />
          <Field
            label="手机号（可选）"
            value={phone}
            onChangeText={setPhone}
            placeholder="仅用于账号联系，不会公开"
            keyboardType="phone-pad"
            maxLength={20}
            containerStyle={{ marginTop: 14 }}
          />
          <Field
            label="个人简介"
            value={bio}
            onChangeText={setBio}
            placeholder="用一句话介绍自己"
            multiline
            maxLength={200}
            containerStyle={{ marginTop: 14 }}
            right={<Text style={{ fontSize: 8.5, color: colors.faint, fontFamily: mono, alignSelf: "flex-end", marginBottom: 2 }}>{bio.length}/200</Text>}
          />

          <View style={{ marginTop: 22 }}>
            <MicroLabel>ACCOUNT DETAILS</MicroLabel>
          </View>
          <View style={{ marginTop: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
            {[
              { label: "邮箱", value: user.email || "未绑定" },
              { label: "UID", value: user.uid },
              { label: "身份", value: user.title || "回声旅人" },
              { label: "等级", value: "LV." + user.level },
              { label: "加入时间", value: user.joinedAt + "（" + joinedDays(user.joinedAt) + " 天）" }
            ].map((row, index, arr) => (
              <View
                key={row.label}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 13,
                  paddingVertical: 12,
                  borderBottomWidth: index === arr.length - 1 ? 0 : 1,
                  borderBottomColor: colors.line
                }}
              >
                <Text style={{ width: 80, fontSize: 9.5, color: colors.faint }}>{row.label}</Text>
                <Text style={{ flex: 1, fontSize: 11.5, color: colors.ink, textAlign: "right" }}>{row.value}</Text>
              </View>
            ))}
          </View>

          {user.email ? (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 12 }}>
              <Ionicons name="lock-closed-outline" size={11} color={colors.faint} style={{ marginTop: 2 }} />
              <Text style={{ flex: 1, fontSize: 9, lineHeight: 15, color: colors.faint }}>
                邮箱是登录账号，暂不支持在 App 内修改；如需更换请联系管理员。
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 14 }}>
              <Ionicons name="alert-circle" size={12} color={colors.danger} />
              <Text style={{ fontSize: 10, color: colors.danger }}>{error}</Text>
            </View>
          ) : null}

          <Btn title="保存资料" onPress={save} loading={busy} full size="lg" style={{ marginTop: 20 }} />
          <Pressable onPress={() => router.push("/settings")} style={{ alignSelf: "center", marginTop: 14, flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Ionicons name="settings-outline" size={11} color={colors.faint} />
            <Text style={{ fontSize: 9.5, color: colors.faint }}>前往设置</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
