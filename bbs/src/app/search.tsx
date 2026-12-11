import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PostCard } from "../components/PostCard";
import { EmptyState, RoundIconButton, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { compact } from "../lib/format";
import { useTheme } from "../lib/theme-context";

type Filter = "all" | "post" | "source" | "app";
const SUGGESTIONS = ["夜间模式", "Expo", "Aurora UI", "会员", "设计"];

export default function SearchScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { home, sources, apps } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const q = query.trim().toLowerCase();
  const posts = useMemo(
    () =>
      q
        ? home.posts.filter(
            (p) =>
              p.content.toLowerCase().includes(q) ||
              p.author.name.toLowerCase().includes(q) ||
              p.board.name.toLowerCase().includes(q)
          )
        : [],
    [q, home.posts]
  );
  const matchedSources = useMemo(
    () =>
      q
        ? sources.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.description.toLowerCase().includes(q) ||
              s.tags.some((t) => t.toLowerCase().includes(q))
          )
        : [],
    [q, sources]
  );
  const matchedApps = useMemo(
    () =>
      q
        ? apps.filter((a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.description.toLowerCase().includes(q))
        : [],
    [q, apps]
  );

  const total = posts.length + matchedSources.length + matchedApps.length;

  return (
    <Screen edges={["top", "bottom"]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 12 }}>
        <RoundIconButton icon="chevron-back" onPress={() => router.back()} />
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", height: 42, borderRadius: 0, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, gap: 8 }}>
          <Ionicons name="search-outline" size={16} color={colors.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="搜索帖子、源码或应用"
            placeholderTextColor={colors.faint}
            autoFocus
            style={{ flex: 1, fontSize: 12.5, color: colors.ink }}
          />
          {query ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 100 }}>
        {!q ? (
          <View style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>大家在找</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {SUGGESTIONS.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setQuery(item)}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 0, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}
                >
                  <Text style={{ fontSize: 10.5, color: colors.sub }}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink, marginTop: 26 }}>最近热门</Text>
            <View style={{ marginTop: 12, gap: 8 }}>
              {home.posts.slice(0, 3).map((post, index) => (
                <Pressable
                  key={post.id}
                  onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
                  style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: index === 0 ? colors.danger : colors.faint, width: 16 }}>{index + 1}</Text>
                  <Text numberOfLines={1} style={{ flex: 1, fontSize: 11.5, color: colors.ink }}>{post.content}</Text>
                  <Ionicons name="flame-outline" size={13} color={colors.faint} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 6, marginBottom: 14 }}>
              {[
                { key: "all", label: "全部 " + total },
                { key: "post", label: "帖子 " + posts.length },
                { key: "source", label: "源码 " + matchedSources.length },
                { key: "app", label: "应用 " + matchedApps.length }
              ].map((item) => {
                const active = filter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key as Filter)}
                    style={{ paddingHorizontal: 10, paddingVertical: 5.5, borderRadius: 0, backgroundColor: active ? colors.ink : colors.surface, borderWidth: 1, borderColor: active ? colors.ink : colors.line }}
                  >
                    <Text style={{ fontSize: 9.5, color: active ? colors.bg : colors.sub }}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {total === 0 ? (
              <EmptyState icon="search-outline" title={"没有找到「" + query + "」"} desc="换一个关键词试试，或检查有没有错别字。" />
            ) : (
              <>
                {(filter === "all" || filter === "post") && posts.length ? (
                  <View style={{ marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, color: colors.faint, marginBottom: 8 }}>帖子</Text>
                    {posts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </View>
                ) : null}

                {(filter === "all" || filter === "source") && matchedSources.length ? (
                  <View>
                    <Text style={{ fontSize: 11, color: colors.faint, marginBottom: 8, marginTop: 6 }}>源码</Text>
                    <View style={{ gap: 8 }}>
                      {matchedSources.map((source) => (
                        <Pressable
                          key={source.id}
                          onPress={() => router.push({ pathname: "/source/[id]", params: { id: String(source.id) } })}
                          style={{ flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}
                        >
                          <Image source={typeof source.cover === "string" ? { uri: source.cover } : source.cover} style={{ width: 46, height: 46, borderRadius: 0 }} />
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>{source.title}</Text>
                            <Text style={{ fontSize: 9, color: colors.faint, marginTop: 4 }}>{source.author.name} · {compact(source.downloads)} 次下载</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={13} color={colors.faint} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}

                {(filter === "all" || filter === "app") && matchedApps.length ? (
                  <View>
                    <Text style={{ fontSize: 11, color: colors.faint, marginBottom: 8, marginTop: 14 }}>应用</Text>
                    <View style={{ gap: 8 }}>
                      {matchedApps.map((app) => (
                        <Pressable
                          key={app.id}
                          onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(app.id) } })}
                          style={{ flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 0, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}
                        >
                          <View style={{ width: 46, height: 46, borderRadius: 12, overflow: "hidden", backgroundColor: app.color, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>{app.name.slice(0, 1)}</Text>
                          </View>
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>{app.name}</Text>
                            <Text style={{ fontSize: 9, color: colors.faint, marginTop: 4 }}>{app.category} · {app.version}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={13} color={colors.faint} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
