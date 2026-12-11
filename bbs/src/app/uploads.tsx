import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmptyState, PageHeader, Screen, Segmented } from "../components/ui";
import { useApp } from "../lib/app-context";
import { compact, shortDate } from "../lib/format";
import { useTheme } from "../lib/theme-context";

type TabKey = "sources" | "apps" | "posts";

export default function UploadsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user, sources, apps, home, uploads } = useApp();
  const [tab, setTab] = useState<TabKey>("sources");

  const mySources = sources.filter((s) => s.author.id === user.id);
  const myApps = apps.filter((a) => a.author?.id === user.id);
  const myPosts = home.posts.filter((p) => p.author.id === user.id);

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="我的上传" subtitle="你留在回声空间的每一份作品" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 36 }}>
        <View
          style={{
            flexDirection: "row",
            paddingVertical: 16,
            borderRadius: 0,
            backgroundColor: colors.surface,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line
          }}
        >
          {[
            { label: "我的源码", value: uploads.sources, icon: "cube-outline" as const },
            { label: "我的应用", value: uploads.apps, icon: "apps-outline" as const },
            { label: "我的帖子", value: uploads.posts, icon: "chatbubbles-outline" as const }
          ].map((item, index) => (
            <React.Fragment key={item.label}>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Ionicons name={item.icon} size={16} color={colors.brand} />
                <Text style={{ fontSize: 20, fontWeight: "700", color: colors.ink, marginTop: 6 }}>{item.value}</Text>
                <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{item.label}</Text>
              </View>
              {index < 2 ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 6 }} /> : null}
            </React.Fragment>
          ))}
        </View>

        <View style={{ marginTop: 16 }}>
          <Segmented
            options={[
              { key: "sources", label: "源码" },
              { key: "apps", label: "应用" },
              { key: "posts", label: "帖子" }
            ]}
            value={tab}
            onChange={(key) => setTab(key as TabKey)}
          />
        </View>

        <View style={{ marginTop: 14, gap: 10 }}>
          {tab === "sources" ? (
            mySources.length ? (
              mySources.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: "/source/[id]", params: { id: String(item.id) } })}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 11,
                    borderRadius: 0,
                    backgroundColor: colors.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.line,
                    opacity: pressed ? 0.9 : 1
                  })}
                >
                  <Image source={typeof item.cover === "string" ? { uri: item.cover } : item.cover} style={{ width: 52, height: 52, borderRadius: 0 }} />
                  <View style={{ flex: 1, marginLeft: 11 }}>
                    <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>{item.title}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5 }}>
                      <Text style={{ fontSize: 9.5, color: colors.faint }}>{shortDate(item.createdAt)}</Text>
                      <Text style={{ fontSize: 9.5, color: colors.faint }}>· {compact(item.downloads)} 次下载</Text>
                    </View>
                  </View>
                  <View style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 0, backgroundColor: colors.successSoft }}>
                    <Text style={{ fontSize: 8.5, color: colors.success, fontWeight: "600" }}>已发布</Text>
                  </View>
                </Pressable>
              ))
            ) : (
              <EmptyState icon="cube-outline" title="还没有上传源码" desc="在网页端或 App 内投稿后，会显示在这里。" />
            )
          ) : tab === "apps" ? (
            myApps.length ? (
              myApps.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(item.id) } })}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 12,
                    borderRadius: 0,
                    backgroundColor: colors.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: colors.line
                  }}
                >
                  <View style={{ width: 46, height: 46, borderRadius: 12, overflow: "hidden", backgroundColor: item.color, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>{item.name.slice(0, 1)}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 11 }}>
                    <Text style={{ fontSize: 13, fontWeight: "600", color: colors.ink }}>{item.name}</Text>
                    <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>{item.category} · v{item.version}</Text>
                  </View>
                  <Text style={{ fontSize: 10, color: colors.brand }}>{compact(item.downloads)} 下载</Text>
                </Pressable>
              ))
            ) : (
              <EmptyState icon="apps-outline" title="还没有上传应用" desc="应用投稿通道开放后，你的作品会显示在这里。" />
            )
          ) : myPosts.length ? (
            myPosts.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(item.id) } })}
                style={{
                  padding: 14,
                  borderRadius: 0,
                  backgroundColor: colors.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: colors.line
                }}
              >
                <Text numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 19, color: colors.ink }}>{item.content}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 9 }}>
                  <Text style={{ fontSize: 9.5, color: colors.faint }}>{shortDate(item.createdAt)}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint }}>· {item.board.name}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint }}>· {item.views} 浏览</Text>
                </View>
              </Pressable>
            ))
          ) : (
            <EmptyState icon="chatbubbles-outline" title="还没有发布帖子" desc="去广场，留下你在回声空间的第一句话。" />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
