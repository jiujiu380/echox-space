import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmptyState, PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { shortDate } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export default function DownloadsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { downloads, sources, apps } = useApp();

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="下载记录" subtitle="源码与应用市场的下载都会记录在这里" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        {downloads.length ? (
          <View style={{ gap: 10 }}>
            {downloads.map((record) => {
              const exists = record.type === "source" ? sources.some((s) => s.id === record.itemId) : apps.some((a) => a.id === record.itemId);
              const removed = record.removed !== undefined ? record.removed : !exists;
              return (
                <Pressable
                  key={record.id}
                  onPress={() => {
                    if (removed) {
                      toast.show("原资源已被下架或删除", "alert-circle-outline");
                      return;
                    }
                    const target = record.type === "source" ? sources.find((s) => s.id === record.itemId) : apps.find((a) => a.id === record.itemId);
                    if (record.downloadUrl || target?.downloadUrl) {
                      Linking.openURL(record.downloadUrl || target!.downloadUrl!).catch(() => toast.show("下载地址打开失败", "alert-circle-outline"));
                      return;
                    }
                    router.push(
                      record.type === "source"
                        ? ({ pathname: "/source/[id]", params: { id: String(record.itemId) } } as never)
                        : ({ pathname: "/app/[id]", params: { id: String(record.itemId) } } as never)
                    );
                  }}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 12,
                    borderRadius: 0,
                    backgroundColor: colors.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.line,
                    opacity: pressed ? 0.9 : 1
                  })}
                >
                  <View style={{ width: 46, height: 46, borderRadius: record.type === "app" ? 12 : 0, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
                    {record.cover ? (
                      <Image source={typeof record.cover === "string" ? { uri: record.cover } : record.cover} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                    ) : (
                      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="cube-outline" size={19} color={colors.faint} />
                      </View>
                    )}
                  </View>
                  <View style={{ flex: 1, marginLeft: 11 }}>
                    <Text style={{ fontSize: 13, fontWeight: "600", color: removed ? colors.faint : colors.ink }} numberOfLines={1}>
                      {record.title}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 5 }}>
                      <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderRadius: 0, backgroundColor: record.type === "source" ? colors.brandSoft : colors.successSoft }}>
                        <Text style={{ fontSize: 8, color: record.type === "source" ? colors.brand : colors.success, fontWeight: "600" }}>
                          {record.type === "source" ? "源码" : "应用"}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 9.5, color: colors.faint }}>{shortDate(record.createdAt)}</Text>
                      {removed ? <Text style={{ fontSize: 9, color: colors.danger }}>已被下架或删除</Text> : null}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color={colors.faint} />
                </Pressable>
              );
            })}
          </View>
        ) : (
          <EmptyState icon="cloud-download-outline" title="还没有下载记录" desc="在源码空间或应用市场下载后，会出现在这里。" />
        )}
      </ScrollView>
    </Screen>
  );
}
