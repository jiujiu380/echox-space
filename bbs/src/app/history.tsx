import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmptyState, PageHeader, Screen } from "../components/ui";
import { api } from "../lib/api";
import { useApp } from "../lib/app-context";
import { timeAgo } from "../lib/format";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";
import type { Img } from "../lib/types";

type HistoryRow = { kind: "post" | "source" | "app"; id: number; title: string; time: string; cover?: Img };

export default function HistoryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { home, sources, apps, online } = useApp();

  const demoItems = [
    { kind: "post" as const, id: home.posts[0]?.id ?? 0, title: home.posts[0]?.content ?? "", time: new Date(Date.now() - 1000 * 60 * 18).toISOString(), cover: home.posts[0]?.images[0] },
    { kind: "source" as const, id: sources[1]?.id ?? 0, title: sources[1]?.title ?? "", time: new Date(Date.now() - 1000 * 60 * 80).toISOString(), cover: sources[1]?.cover },
    { kind: "app" as const, id: apps[0]?.id ?? 0, title: apps[0]?.name ?? "", time: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), cover: apps[0]?.icon },
    { kind: "source" as const, id: sources[2]?.id ?? 0, title: sources[2]?.title ?? "", time: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(), cover: sources[2]?.cover }
  ].filter((item) => item.id);
  const [items, setItems] = useState<HistoryRow[]>(demoItems);

  useEffect(() => {
    if (!online) {
      setItems(demoItems);
      return;
    }
    api.history()
      .then((rows) => {
        setItems(rows.map((row) => ({
          kind: row.type as HistoryRow["kind"],
          id: row.itemId,
          title: row.title,
          time: row.createdAt,
          cover: undefined
        })));
      })
      .catch(() => {});
  }, [online]);

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader
        title="浏览记录"
        subtitle="最近看过的帖子、源码与应用"
        right={
          <Pressable onPress={() => { setItems([]); toast.show("浏览记录已清空", "trash-outline"); }} style={{ height: 30, paddingHorizontal: 10, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 10, color: colors.sub }}>清空</Text>
          </Pressable>
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        {items.length ? (
          <View style={{ gap: 8 }}>
            {items.map((item, index) => (
              <Pressable
                key={item.kind + "-" + item.id + "-" + index}
                onPress={() =>
                  router.push(
                    item.kind === "post"
                      ? ({ pathname: "/post/[id]", params: { id: String(item.id) } } as never)
                      : item.kind === "source"
                        ? ({ pathname: "/source/[id]", params: { id: String(item.id) } } as never)
                        : ({ pathname: "/app/[id]", params: { id: String(item.id) } } as never)
                  )
                }
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 10,
                  borderRadius: 0,
                  backgroundColor: colors.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.line,
                  opacity: pressed ? 0.9 : 1
                })}
              >
                <View style={{ width: 48, height: 48, borderRadius: item.kind === "app" ? 12 : 0, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
                  {item.cover ? (
                    <Image source={typeof item.cover === "string" ? { uri: item.cover } : item.cover} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                  ) : (
                    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                      <Ionicons name={item.kind === "post" ? "chatbubble-outline" : "cube-outline"} size={18} color={colors.faint} />
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 17, color: colors.ink }}>{item.title}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <Text style={{ fontSize: 8.5, color: colors.brand }}>{item.kind === "post" ? "帖子" : item.kind === "source" ? "源码" : "应用"}</Text>
                    <Text style={{ fontSize: 8.5, color: colors.faint }}>{timeAgo(item.time)}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={13} color={colors.faint} />
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState icon="time-outline" title="还没有浏览记录" desc="看过的内容会自动保存在这里。" />
        )}
        <Text style={{ fontSize: 9.5, color: colors.faint, textAlign: "center", marginTop: 20 }}>浏览记录仅保存在你的账号下，可在设置中关闭</Text>
      </ScrollView>
    </Screen>
  );
}
