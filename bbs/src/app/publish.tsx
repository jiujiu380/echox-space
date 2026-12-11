import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Btn, Chip, Field, MicroLabel, PageHeader, Screen, Segmented } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

type TabKey = "post" | "source" | "app";
type Picked = { uri: string; base64?: string; mimeType?: string };

const APP_CATEGORIES = ["工具", "效率", "摄影", "音乐", "教育", "生活"];

export default function PublishScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { online, boards } = useApp();
  const [tab, setTab] = useState<TabKey>("post");
  const [busy, setBusy] = useState(false);

  const [content, setContent] = useState("");
  const [boardId, setBoardId] = useState<number>(boards[0]?.id ?? 0);
  const [postImages, setPostImages] = useState<string[]>([]);

  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceDesc, setSourceDesc] = useState("");
  const [sourceVersion, setSourceVersion] = useState("1.0.0");
  const [sourceSize, setSourceSize] = useState("");
  const [sourceTags, setSourceTags] = useState("");
  const [sourceCover, setSourceCover] = useState<string>("");
  const [sourceShots, setSourceShots] = useState<string[]>([]);
  const [sourceUrl, setSourceUrl] = useState("");

  const [appName, setAppName] = useState("");
  const [appCategory, setAppCategory] = useState("工具");
  const [appVersion, setAppVersion] = useState("1.0.0");
  const [appSize, setAppSize] = useState("");
  const [appDesc, setAppDesc] = useState("");
  const [appIcon, setAppIcon] = useState<string>("");
  const [appShots, setAppShots] = useState<string[]>([]);
  const [appUrl, setAppUrl] = useState("");

  const toDataUri = (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset.base64) return asset.uri;
    return "data:" + (asset.mimeType || "image/jpeg") + ";base64," + asset.base64;
  };

  const pickImages = async (limit: number): Promise<string[]> => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show("需要相册权限才能选择图片", "images-outline");
      return [];
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: limit > 1,
      selectionLimit: limit,
      quality: 0.45,
      base64: true
    });
    if (result.canceled) return [];
    return result.assets.slice(0, limit).map(toDataUri);
  };

  const pickOne = async (): Promise<string> => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show("需要相册权限才能选择图片", "images-outline");
      return "";
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.45,
      base64: true
    });
    if (result.canceled || !result.assets[0]) return "";
    return toDataUri(result.assets[0]);
  };

  const submit = async () => {
    if (!online) {
      toast.show("发布需要先连接 gly 后台", "cloud-offline-outline");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      if (tab === "post") {
        if (!content.trim()) throw new Error("请写下帖子内容");
        if (!boardId) throw new Error("请选择板块");
        await api.createPost({ content: content.trim(), boardId, images: postImages });
        toast.show("帖子已提交审核", "checkmark-circle-outline");
      } else if (tab === "source") {
        if (!sourceTitle.trim()) throw new Error("请填写源码标题");
        if (!sourceCover) throw new Error("请上传源码封面");
        await api.createSource({
          title: sourceTitle.trim(),
          description: sourceDesc.trim(),
          version: sourceVersion.trim() || "1.0.0",
          size: sourceSize.trim(),
          tags: sourceTags.trim(),
          cover: sourceCover,
          screenshots: sourceShots,
          downloadUrl: sourceUrl.trim()
        });
        toast.show("源码已提交审核", "checkmark-circle-outline");
      } else {
        if (!appName.trim()) throw new Error("请填写应用名称");
        if (!appIcon) throw new Error("请上传应用图标");
        await api.createApp({
          name: appName.trim(),
          category: appCategory,
          version: appVersion.trim() || "1.0.0",
          size: appSize.trim(),
          description: appDesc.trim(),
          icon: appIcon,
          screenshots: appShots,
          downloadUrl: appUrl.trim()
        });
        toast.show("应用已提交审核", "checkmark-circle-outline");
      }
      router.back();
    } catch (e) {
      toast.show((e as Error).message || "提交失败，请稍后重试", "alert-circle-outline");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="发布内容" subtitle="提交后进入审核，通过后展示在 App" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Segmented
            options={[
              { key: "post", label: "帖子" },
              { key: "source", label: "源码" },
              { key: "app", label: "应用" }
            ]}
            value={tab}
            onChange={(key) => setTab(key as TabKey)}
          />

          {!online ? (
            <View style={{ marginTop: 12, padding: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, flexDirection: "row", gap: 8 }}>
              <Ionicons name="cloud-offline-outline" size={15} color={colors.warning} />
              <Text style={{ flex: 1, fontSize: 10, lineHeight: 16, color: colors.sub }}>
                当前是本地演示数据，发布需要先到「我的 → 设置 → 服务器」连接 gly 后台。
              </Text>
            </View>
          ) : null}

          {tab === "post" ? (
            <View style={{ marginTop: 18 }}>
              <MicroLabel>BOARD / 选择板块</MicroLabel>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {boards.map((board) => (
                  <Chip key={board.id} label={board.name} active={boardId === board.id} onPress={() => setBoardId(board.id)} />
                ))}
              </View>
              {!boards.length ? (
                <Text style={{ fontSize: 10, color: colors.danger, marginTop: 8 }}>后台还没有可用板块，请先在 gly 后台创建板块。</Text>
              ) : null}
              <Field
                label="正文"
                value={content}
                onChangeText={setContent}
                placeholder="写下此刻想说的话…"
                multiline
                maxLength={5000}
                containerStyle={{ marginTop: 16 }}
                right={<Text style={{ fontSize: 8.5, color: colors.faint }}>{content.length}/5000</Text>}
              />
              <View style={{ marginTop: 16 }}>
                <MicroLabel>IMAGES / 最多 6 张</MicroLabel>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
                  {postImages.map((img, index) => (
                    <View key={index} style={{ width: 82, height: 82 }}>
                      <Image source={{ uri: img }} style={{ width: "100%", height: "100%" }} />
                      <Pressable onPress={() => setPostImages(postImages.filter((_, i) => i !== index))} style={{ position: "absolute", top: 0, right: 0, width: 20, height: 20, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="close" size={12} color="#fff" />
                      </Pressable>
                    </View>
                  ))}
                  {postImages.length < 6 ? (
                    <Pressable onPress={async () => setPostImages([...postImages, ...(await pickImages(6 - postImages.length))])} style={{ width: 82, height: 82, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
                      <Ionicons name="add" size={20} color={colors.faint} />
                      <Text style={{ fontSize: 8, color: colors.faint, marginTop: 3 }}>添加图片</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ) : tab === "source" ? (
            <>
            <View style={{ marginTop: 16, padding: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
              <MicroLabel>PUBLISH TO</MicroLabel>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.ink, marginTop: 4 }}>源码空间</Text>
              <Text style={{ fontSize: 9, color: colors.faint, marginTop: 2 }}>源码统一发布到源码空间，分类通过标签区分。</Text>
            </View>
            <View style={{ marginTop: 18 }}>
              <Field label="源码标题" value={sourceTitle} onChangeText={setSourceTitle} placeholder="例如 EchoBoard · 轻量论坛系统" />
              <Field label="项目简介" value={sourceDesc} onChangeText={setSourceDesc} placeholder="介绍它的用途与特点" multiline containerStyle={{ marginTop: 14 }} />
              <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                <Field label="版本" value={sourceVersion} onChangeText={setSourceVersion} containerStyle={{ flex: 1 }} />
                <Field label="大小" value={sourceSize} onChangeText={setSourceSize} placeholder="8.6 MB" containerStyle={{ flex: 1 }} />
              </View>
              <Field label="分类标签（逗号分隔）" value={sourceTags} onChangeText={setSourceTags} placeholder="PHP, MySQL, 开源" containerStyle={{ marginTop: 14 }} />
              <Field label="下载地址" value={sourceUrl} onChangeText={setSourceUrl} placeholder="https://…" autoCapitalize="none" containerStyle={{ marginTop: 14 }} />
              <View style={{ marginTop: 16 }}>
                <MicroLabel>COVER / 封面</MicroLabel>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 9 }}>
                  {sourceCover ? <Image source={{ uri: sourceCover }} style={{ width: 86, height: 108 }} /> : null}
                  <Btn title={sourceCover ? "更换封面" : "选择封面"} size="sm" variant="outline" icon="image-outline" onPress={async () => setSourceCover(await pickOne())} />
                </View>
              </View>
              <View style={{ marginTop: 16 }}>
                <MicroLabel>SCREENSHOTS / 预览图，最多 6 张</MicroLabel>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
                  {sourceShots.map((img, index) => (
                    <View key={index} style={{ width: 82, height: 82 }}>
                      <Image source={{ uri: img }} style={{ width: "100%", height: "100%" }} />
                      <Pressable onPress={() => setSourceShots(sourceShots.filter((_, i) => i !== index))} style={{ position: "absolute", top: 0, right: 0, width: 20, height: 20, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="close" size={12} color="#fff" />
                      </Pressable>
                    </View>
                  ))}
                  {sourceShots.length < 6 ? (
                    <Pressable onPress={async () => setSourceShots([...sourceShots, ...(await pickImages(6 - sourceShots.length))])} style={{ width: 82, height: 82, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
                      <Ionicons name="add" size={20} color={colors.faint} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
            </>
          ) : (
            <>
            <View style={{ marginTop: 16, padding: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
              <MicroLabel>PUBLISH TO</MicroLabel>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.ink, marginTop: 4 }}>应用市场</Text>
              <Text style={{ fontSize: 9, color: colors.faint, marginTop: 2 }}>应用统一发布到应用市场，通过下方分类归档。</Text>
            </View>
            <View style={{ marginTop: 18 }}>
              <Field label="应用名称" value={appName} onChangeText={setAppName} placeholder="例如 回声电台" />
              <View style={{ marginTop: 14 }}>
                <MicroLabel>CATEGORY / 选择分类</MicroLabel>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
                  {APP_CATEGORIES.map((item) => (
                    <Chip key={item} label={item} active={appCategory === item} onPress={() => setAppCategory(item)} />
                  ))}
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                <Field label="版本" value={appVersion} onChangeText={setAppVersion} containerStyle={{ flex: 1 }} />
                <Field label="大小" value={appSize} onChangeText={setAppSize} placeholder="12.8 MB" containerStyle={{ flex: 1 }} />
              </View>
              <Field label="应用介绍" value={appDesc} onChangeText={setAppDesc} multiline containerStyle={{ marginTop: 14 }} />
              <Field label="下载地址" value={appUrl} onChangeText={setAppUrl} placeholder="https://…" autoCapitalize="none" containerStyle={{ marginTop: 14 }} />
              <View style={{ marginTop: 16 }}>
                <MicroLabel>ICON / 应用图标</MicroLabel>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 9 }}>
                  {appIcon ? <Image source={{ uri: appIcon }} style={{ width: 74, height: 74, borderRadius: 18 }} /> : null}
                  <Btn title={appIcon ? "更换图标" : "选择图标"} size="sm" variant="outline" icon="image-outline" onPress={async () => setAppIcon(await pickOne())} />
                </View>
              </View>
              <View style={{ marginTop: 16 }}>
                <MicroLabel>SCREENSHOTS / 应用截图，最多 6 张</MicroLabel>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
                  {appShots.map((img, index) => (
                    <View key={index} style={{ width: 70, height: 120 }}>
                      <Image source={{ uri: img }} style={{ width: "100%", height: "100%" }} />
                      <Pressable onPress={() => setAppShots(appShots.filter((_, i) => i !== index))} style={{ position: "absolute", top: 0, right: 0, width: 20, height: 20, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="close" size={12} color="#fff" />
                      </Pressable>
                    </View>
                  ))}
                  {appShots.length < 6 ? (
                    <Pressable onPress={async () => setAppShots([...appShots, ...(await pickImages(6 - appShots.length))])} style={{ width: 70, height: 120, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
                      <Ionicons name="add" size={20} color={colors.faint} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
            </>
          )}

          <Btn title="提交审核" onPress={submit} loading={busy} full size="lg" style={{ marginTop: 22 }} />
          <Text style={{ fontSize: 8.5, lineHeight: 15, color: colors.faint, textAlign: "center", marginTop: 10 }}>
            发布内容会进入后台审核队列，通过后才会在 App 中展示。
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
