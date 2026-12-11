import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useApp } from "../lib/app-context";
import { compact, fullDate } from "../lib/format";
import type { Post } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { mono } from "../theme";
import { Avatar, LevelBadge, Metric, RolePill } from "./ui";

export function PostCard({ post, last }: { post: Post; last?: boolean }) {
  const { colors } = useTheme();
  const router = useRouter();
  const { toggleLike } = useApp();
  if (!post || !post.author || !post.board) {
    return null;
  }
  const images = post.images.slice(0, 3);
  const showImages = post.images.length >= 3;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          borderBottomColor: colors.line,
          borderBottomWidth: last ? 0 : 1
        }
      ]}
    >
      <View style={styles.head}>
        <Avatar user={post.author} size={40} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }} numberOfLines={1}>
              {post.author.name}
            </Text>
            <LevelBadge level={post.author.level} small />
            <RolePill role={post.author.role} title={post.author.title} />
          </View>
          <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>
            {fullDate(post.createdAt)} · 来自{post.ipProvince}
          </Text>
        </View>
        <Text style={{ fontSize: 8.5, color: colors.faint, fontFamily: mono, letterSpacing: 0.6 }}>
          #{String(post.id).padStart(3, "0")}
        </Text>
      </View>

      <Text
        style={{ fontSize: 14, lineHeight: 22.5, color: colors.ink, marginTop: 13 }}
        numberOfLines={4}
        ellipsizeMode="tail"
      >
        {post.content}
      </Text>

      {showImages ? (
        <View style={{ flexDirection: "row", gap: 2, marginTop: 13 }}>
          {images.map((img, i) => (
            <View key={i} style={{ flex: 1, aspectRatio: 1, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
              <Image
                source={typeof img === "string" ? { uri: img } : img}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
              {i === 2 && post.images.length > 3 ? (
                <View style={styles.more}>
                  <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700", fontFamily: mono }}>+{post.images.length - 3}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.footer, { borderTopColor: colors.line }]}>
        <View style={{ paddingHorizontal: 6, paddingVertical: 3, borderWidth: 1, borderColor: colors.lineStrong }}>
          <Text style={{ fontSize: 9, color: colors.sub, fontWeight: "600" }}># {post.board.name}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Metric icon="eye-outline" text={compact(post.views)} />
          <Metric icon="chatbubble-outline" text={compact(post.commentCount)} />
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              toggleLike(post.id);
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
          >
            <Ionicons
              name={post.liked ? "heart" : "heart-outline"}
              size={12}
              color={post.liked ? colors.danger : colors.faint}
            />
            <Text
              style={{
                fontSize: 10,
                color: post.liked ? colors.danger : colors.faint,
                fontVariant: ["tabular-nums"],
                fontFamily: mono
              }}
            >
              {compact(post.likes)}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 16, paddingHorizontal: 16 },
  head: { flexDirection: "row", alignItems: "center" },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1
  },
  more: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(4,10,18,0.52)",
    alignItems: "center",
    justifyContent: "center"
  }
});
