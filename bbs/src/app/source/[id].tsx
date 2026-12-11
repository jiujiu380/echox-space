import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View
} from "react-native";
import { Avatar, Btn, EmptyState, PageHeader, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { useApp } from "../../lib/app-context";
import { compact, fullDate } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";
import { useToast } from "../../lib/toast";
import { mono } from "../../theme";
import type { Source } from "../../lib/types";

export default function SourceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const { sources, recordDownload, online } = useApp();
  const baseSource = sources.find((item) => String(item.id) === String(id));
  const [remoteSource, setRemoteSource] = useState<Source | null>(null);
  const source = remoteSource ?? baseSource;

  useEffect(() => {
    if (!online || !id) return;
    let alive = true;
    api
      .sourceDetail(Number(id))
      .then((res) => {
        if (!alive) return;
        setRemoteSource(res.source);
        api.addHistory("source", res.source.id, res.source.title).catch(() => {});
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, online]);

  if (!source) {
    return (
      <Screen edges={["top", "bottom"]}>
        <PageHeader title="源码详情" />
        <EmptyState icon="cube-outline" title="这份源码已下架" desc="原资源可能被作者删除或正在审核。" />
      </Screen>
    );
  }

  const download = async () => {
    recordDownload({ type: "source", itemId: source.id, title: source.title, cover: source.cover });
    if (online) {
      try {
        const res = await api.download(source.id, "source");
        toast.show("下载已开始", "download-outline");
        if (res.url) await Linking.openURL(res.url);
        return;
      } catch (e) {
        toast.show((e as Error).message || "下载失败", "alert-circle-outline");
        return;
      }
    }
    toast.show("下载已开始，请在通知栏查看进度", "download-outline");
    if (source.downloadUrl) {
      try {
        const ok = await Linking.canOpenURL(source.downloadUrl);
        if (ok) await Linking.openURL(source.downloadUrl);
      } catch {
        // local demo
      }
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader
        title="源码详情"
        right={
          <Pressable
            onPress={() => Share.share({ message: source.title + " —— 回声空间源码空间" }).catch(() => {})}
            style={{
              width: 38,
              height: 38,
              borderRadius: 0,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.surface,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line
            }}
          >
            <Ionicons name="share-social-outline" size={17} color={colors.ink} />
          </Pressable>
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        <View style={{ paddingHorizontal: 18 }}>
          <View
            style={{
              borderRadius: 0,
              overflow: "hidden",
              backgroundColor: colors.surface,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
              alignItems: "center",
              paddingVertical: 26
            }}
          >
            <LinearGradient colors={[colors.brandSoft, colors.surface]} style={StyleSheet.absoluteFill} />
            <View style={{ position: "absolute", left: 14, top: 14, paddingHorizontal: 8, paddingVertical: 3.5, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <Text style={{ fontSize: 9.5, color: colors.brand, fontWeight: "600" }}>源码空间</Text>
            </View>
            <View style={{ position: "absolute", right: 14, top: 14, paddingHorizontal: 8, paddingVertical: 3.5, borderRadius: 0, backgroundColor: colors.ink }}>
              <Text style={{ fontSize: 9.5, color: colors.bg, fontWeight: "600", letterSpacing: 0.4 }}>v{source.version}</Text>
            </View>
            <View
              style={{
                width: 230,
                aspectRatio: Math.max(0.6, Math.min(1.4, source.coverAspect)),
                borderRadius: 0,
                overflow: "hidden",
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.line,
                marginTop: 8
              }}
            >
              <Image
                source={typeof source.cover === "string" ? { uri: source.cover } : source.cover}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            </View>
            <View style={{ width: 230, marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 8, letterSpacing: 1.4, color: colors.faint, fontFamily: mono }}>NO.{String(source.id).padStart(3, "0")}</Text>
              <Text style={{ fontSize: 8, letterSpacing: 1.2, color: colors.faint, fontFamily: mono }}>COVER / PREVIEW</Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
            {source.tags.map((tag) => (
              <View key={tag} style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 0, backgroundColor: colors.brandSoft }}>
                <Text style={{ fontSize: 10, color: colors.brand, fontWeight: "600" }}>#{tag}</Text>
              </View>
            ))}
          </View>

          <Text style={{ fontSize: 23, lineHeight: 31, fontWeight: "700", color: colors.ink, marginTop: 12, letterSpacing: -0.4 }}>
            {source.title}
          </Text>

          <View
            style={{
              flexDirection: "row",
              marginTop: 16,
              paddingVertical: 14,
              borderRadius: 0,
              backgroundColor: colors.surface,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line
            }}
          >
            {[
              { label: "下载量", value: compact(source.downloads) },
              { label: "版本", value: "v" + source.version },
              { label: "大小", value: source.size }
            ].map((item, index) => (
              <React.Fragment key={item.label}>
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 15, fontWeight: "700", color: colors.ink }}>{item.value}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{item.label}</Text>
                </View>
                {index < 2 ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.line }} /> : null}
              </React.Fragment>
            ))}
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 14,
              padding: 12,
              borderRadius: 0,
              backgroundColor: colors.surface,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line
            }}
          >
            <Avatar user={source.author} size={38} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>{source.author.name}</Text>
              <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>
                {fullDate(source.createdAt)} · 来自{source.ipProvince}
              </Text>
            </View>
            <Pressable
              onPress={() => toast.show("关注功能即将开放", "person-add-outline")}
              style={{ paddingHorizontal: 12, height: 30, borderRadius: 0, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ fontSize: 11, color: colors.sub }}>关注</Text>
            </Pressable>
          </View>

          <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink, marginTop: 24 }}>项目简介</Text>
          <Text style={{ fontSize: 13.5, lineHeight: 23, color: colors.sub, marginTop: 9 }}>{source.description}</Text>

          <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink, marginTop: 24, marginBottom: 12 }}>预览</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {source.screenshots.map((img, index) => (
              <View key={index} style={{ width: 228, height: 150, borderRadius: 0, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
                <Image source={typeof img === "string" ? { uri: img } : img} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              </View>
            ))}
          </ScrollView>

          <View style={{ marginTop: 24, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
            {[
              { label: "资源类型", value: "源码 / 开源项目" },
              { label: "运行环境", value: source.tags.slice(0, 2).join(" · ") },
              { label: "更新时间", value: fullDate(source.createdAt) }
            ].map((row, index) => (
              <View
                key={row.label}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  paddingVertical: 12,
                  borderBottomWidth: index < 2 ? StyleSheet.hairlineWidth : 0,
                  borderBottomColor: colors.line
                }}
              >
                <Text style={{ fontSize: 11.5, color: colors.faint }}>{row.label}</Text>
                <Text style={{ fontSize: 11.5, color: colors.ink }}>{row.value}</Text>
              </View>
            ))}
          </View>

          <Text style={{ fontSize: 9.5, lineHeight: 16, color: colors.faint, marginTop: 16 }}>
            资源由社区创作者上传，回声空间仅提供展示与下载渠道。请在使用前阅读项目自带的开源协议。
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
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10.5, color: colors.faint }}>已下载 {compact(source.downloads)} 次</Text>
          <Text style={{ fontSize: 10.5, color: colors.brand, marginTop: 2, fontWeight: "600" }}>免费下载 · {source.size}</Text>
        </View>
        <Btn title="下载源码" icon="download-outline" onPress={download} style={{ minWidth: 140 }} />
      </View>
    </Screen>
  );
}
