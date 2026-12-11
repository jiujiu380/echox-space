import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { compact, initial, timeAgo } from "../lib/format";
import type { AppItem, Source } from "../lib/types";
import { mono } from "../theme";
import { useTheme } from "../lib/theme-context";
import { Avatar } from "./ui";

export function SourceCard({ source, width }: { source: Source; width: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/source/[id]", params: { id: String(source.id) } })}
      style={({ pressed }) => ({
        width,
        marginBottom: 0,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderWidth: 1,
        borderColor: colors.line
      })}
    >
      <View style={{ width: "100%", aspectRatio: source.coverAspect, backgroundColor: colors.surfaceAlt, overflow: "hidden" }}>
        <Image
          source={typeof source.cover === "string" ? { uri: source.cover } : source.cover}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
        <View
          style={{
            position: "absolute",
            left: 8,
            bottom: 8,
            paddingHorizontal: 5,
            paddingVertical: 2,
            backgroundColor: "rgba(6,12,20,0.72)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.24)"
          }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 8, fontWeight: "600", fontFamily: mono }}>V{source.version}</Text>
        </View>
      </View>

      <View style={{ padding: 9 }}>
        <Text numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 18, fontWeight: "700", color: colors.ink }}>
          {source.title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 9 }}>
          <Avatar user={source.author} size={20} />
          <View style={{ flex: 1, marginLeft: 6 }}>
            <Text numberOfLines={1} style={{ fontSize: 9.5, color: colors.sub }}>
              {source.author.name}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 8.5, color: colors.faint, marginTop: 1 }}>
              {timeAgo(source.createdAt)} · {source.ipProvince}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 9, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.line }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Ionicons name="download-outline" size={10} color={colors.brand} />
            <Text style={{ fontSize: 8.5, color: colors.sub }}>{compact(source.downloads)}</Text>
          </View>
          <Text style={{ fontSize: 8.5, color: colors.faint, fontFamily: mono }}>{source.size}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export function AppRow({ app }: { app: AppItem }) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(app.id) } })}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        marginBottom: 8,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderWidth: 1,
        borderColor: colors.line
      })}
    >
      <View style={{ width: 50, height: 50, overflow: "hidden", borderWidth: 1, borderColor: colors.line, borderRadius: 14 }}>
        {app.icon ? (
          <Image
            source={typeof app.icon === "string" ? { uri: app.icon } : app.icon}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: app.color, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#FFFFFF", fontSize: 21, fontWeight: "700" }}>{initial(app.name)}</Text>
          </View>
        )}
      </View>
      <View style={{ flex: 1, marginLeft: 11 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>
            {app.name}
          </Text>
          <Ionicons name="star" size={9} color={colors.gold} />
          <Text style={{ fontSize: 9, color: colors.sub, fontFamily: mono }}>{app.rating.toFixed(1)}</Text>
        </View>
        <Text numberOfLines={1} style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>
          {app.category} · V{app.version} · {app.size}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 5 }}>
          <Ionicons name="download-outline" size={9} color={colors.faint} />
          <Text style={{ fontSize: 9, color: colors.sub, fontFamily: mono }}>{compact(app.downloads)} 次下载</Text>
        </View>
      </View>
      <View
        style={{
          paddingHorizontal: 12,
          height: 30,
          borderWidth: 1,
          borderColor: colors.brand,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Text style={{ fontSize: 10.5, fontWeight: "700", color: colors.brand }}>获取</Text>
      </View>
    </Pressable>
  );
}
