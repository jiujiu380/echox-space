import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useApp } from "../lib/app-context";
import { compact, fullDate } from "../lib/format";
import type { Post } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { Avatar, LevelBadge, Metric, RolePill } from "./ui";

export function PostCard({ post }: { post: Post }) {
  const { colors } = useTheme();
  if (!post || !post.author || !post.board) {
    return null;
  }
  const router = useRouter();
  const { toggleLike } = useApp();
  const images = post.images.slice(0, 3);
  const showImages = post.images.length >= 3;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/post/[id]", params: { id: String(post.id) } })}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          opacity: pressed ? 0.92 : 1
        }
      ]}
    >
      <View style={styles.head}>
        <Avatar user={post.author} size={42} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }} numberOfLines={1}>
              {post.author.name}
            </Text>
            <LevelBadge level={post.author.level} />
            <RolePill role={post.author.role} title={post.author.title} />
          </View>
          <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 3 }}>
            {fullDate(post.createdAt)} 来自{post.ipProvince}
          </Text>
        </View>
      </View>

      <Text
        style={{ fontSize: 14.2, lineHeight: 22.5, color: colors.ink, marginTop: 12 }}
        numberOfLines={4}
        ellipsizeMode="tail"
      >
        {post.content}
      </Text>

      {showImages ? (
        <View style={{ flexDirection: "row", gap: 6, marginTop: 12 }}>
          {images.map((img, i) => (
            <View key={i} style={{ flex: 1, aspectRatio: 1, borderRadius: 11, overflow: "hidden" }}>
              <Image
                source={typeof img === "string" ? { uri: img } : img}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
              {i === 2 && post.images.length > 3 ? (
                <View style={styles.more}>
                  <Text style={{ color: "#fff", fontSize: 13, fontWeight: "700" }}>+{post.images.length - 3}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.footer}>
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3.5,
            borderRadius: 8,
            backgroundColor: colors.brandSoft
          }}
        >
          <Text style={{ fontSize: 10, color: colors.brand, fontWeight: "600" }}># {post.board.name}</Text>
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
              size={13}
              color={post.liked ? colors.danger : colors.faint}
            />
            <Text
              style={{
                fontSize: 10.5,
                color: post.liked ? colors.danger : colors.faint,
                fontVariant: ["tabular-nums"]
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
  card: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginBottom: 12
  },
  head: { flexDirection: "row", alignItems: "center" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 },
  more: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(6,14,26,0.48)",
    alignItems: "center",
    justifyContent: "center"
  }
});
