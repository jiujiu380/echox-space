import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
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
import { Btn, EmptyState, PageHeader, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { useApp } from "../../lib/app-context";
import { compact, initial } from "../../lib/format";
import { mix } from "../../theme";
import { useTheme } from "../../lib/theme-context";
import { useToast } from "../../lib/toast";
import type { AppItem } from "../../lib/types";

function Stars({ rating }: { rating: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={rating >= n ? "star" : rating >= n - 0.5 ? "star-half" : "star-outline"}
          size={11}
          color={colors.gold}
        />
      ))}
    </View>
  );
}

export default function AppDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const { apps, recordDownload, online } = useApp();
  const baseApp = apps.find((item) => String(item.id) === String(id));
  const [remoteApp, setRemoteApp] = useState<AppItem | null>(null);
  const app = remoteApp ?? baseApp;

  useEffect(() => {
    if (!online || !id) return;
    let alive = true;
    api
      .appDetail(Number(id))
      .then((res) => {
        if (!alive) return;
        setRemoteApp(res.app);
        api.addHistory("app", res.app.id, res.app.name).catch(() => {});
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, online]);

  if (!app) {
    return (
      <Screen edges={["top", "bottom"]}>
        <PageHeader title="应用详情" />
        <EmptyState icon="apps-outline" title="这个应用已下架" desc="原应用可能被作者删除或正在审核。" />
      </Screen>
    );
  }

  const download = async () => {
    recordDownload({ type: "app", itemId: app.id, title: app.name, cover: app.icon });
    if (online) {
      try {
        const res = await api.download(app.id, "app");
        toast.show("正在获取「" + app.name + "」", "download-outline");
        if (res.url) await Linking.openURL(res.url);
        return;
      } catch (e) {
        toast.show((e as Error).message || "获取失败", "alert-circle-outline");
        return;
      }
    }
    toast.show("正在获取「" + app.name + "」", "download-outline");
    if (app.downloadUrl) {
      try {
        const ok = await Linking.canOpenURL(app.downloadUrl);
        if (ok) await Linking.openURL(app.downloadUrl);
      } catch {
        // demo
      }
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader
        title="应用详情"
        right={
          <Pressable
            onPress={() => Share.share({ message: app.name + " —— 回声空间应用市场" }).catch(() => {})}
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 108 }}>
        <View style={{ paddingHorizontal: 18, alignItems: "center", paddingTop: 10 }}>
          <View style={{ width: 106, height: 106, borderRadius: 0, overflow: "hidden", shadowColor: app.color, shadowOpacity: 0.3, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 10 }}>
            {app.icon ? (
              <Image source={typeof app.icon === "string" ? { uri: app.icon } : app.icon} style={{ width: "100%", height: "100%" }} />
            ) : (
              <LinearGradient colors={[app.color, mix(app.color, "#04101F", 0.35)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#FFFFFF", fontSize: 44, fontWeight: "700" }}>{initial(app.name)}</Text>
              </LinearGradient>
            )}
          </View>
          <Text style={{ fontSize: 23, fontWeight: "700", color: colors.ink, marginTop: 16, letterSpacing: -0.4 }}>{app.name}</Text>
          <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 5 }}>{app.category}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 9 }}>
            <Stars rating={app.rating} />
            <Text style={{ fontSize: 11, color: colors.sub }}>{app.rating.toFixed(1)}</Text>
            <Text style={{ fontSize: 10, color: colors.faint }}>·</Text>
            <Text style={{ fontSize: 10.5, color: colors.faint }}>{app.version}</Text>
          </View>

          <View style={{ flexDirection: "row", width: "100%", marginTop: 22, paddingVertical: 14, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
            {[
              { label: "评分", value: app.rating.toFixed(1), icon: "star" as const },
              { label: "下载", value: compact(app.downloads), icon: "download-outline" as const },
              { label: "大小", value: app.size, icon: "cube-outline" as const },
              { label: "分类", value: app.category.split(" ")[0], icon: "pricetag-outline" as const }
            ].map((item, index) => (
              <React.Fragment key={item.label}>
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }} numberOfLines={1}>{item.value}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{item.label}</Text>
                </View>
                {index < 3 ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.line }} /> : null}
              </React.Fragment>
            ))}
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, marginTop: 24 }}>
          <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink }}>应用截图</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 12 }}>
            {app.screenshots.map((img, index) => (
              <View key={index} style={{ width: 158, height: 280, borderRadius: 0, overflow: "hidden", backgroundColor: colors.surfaceAlt, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
                <Image source={typeof img === "string" ? { uri: img } : img} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              </View>
            ))}
          </ScrollView>

          <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink, marginTop: 24 }}>应用介绍</Text>
          <Text style={{ fontSize: 13.5, lineHeight: 23, color: colors.sub, marginTop: 9 }}>{app.description}</Text>

          <View style={{ marginTop: 20, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 14 }}>
            {[
              { label: "开发者", value: "回声空间应用市场" },
              { label: "兼容性", value: "Android 8.0 及以上" },
              { label: "更新时间", value: "2026 年 12 月" }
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

          <Text style={{ fontSize: 9.5, lineHeight: 16, color: colors.faint, marginTop: 16, marginBottom: 20 }}>
            应用经人工复核后上架。安装前请确认来源可信，回声空间不承担第三方应用造成的数据或设备损失。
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
          <Text style={{ fontSize: 10.5, color: colors.faint }}>{compact(app.downloads)} 次下载</Text>
          <Text style={{ fontSize: 10.5, color: colors.success, marginTop: 2, fontWeight: "600" }}>免费 · 已通过安全检查</Text>
        </View>
        <Btn title="获取应用" icon="download-outline" onPress={download} style={{ minWidth: 140 }} />
      </View>
    </Screen>
  );
}
