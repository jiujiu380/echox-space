import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { compact, initial, timeAgo } from "../lib/format";
import type { AppItem, Source } from "../lib/types";
import { mix, withAlpha } from "../theme";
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
        marginBottom: 12,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        padding: 8,
        opacity: pressed ? 0.9 : 1
      })}
    >
      <View style={{ borderRadius: 12, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
        <View style={{ width: "100%", aspectRatio: source.coverAspect }}>
          <Image
            source={typeof source.cover === "string" ? { uri: source.cover } : source.cover}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        </View>
        <LinearGradient
          colors={["transparent", "rgba(4,12,24,0.55)"]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 52 }}
        />
        <View
          style={{
            position: "absolute",
            left: 9,
            bottom: 8,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 5,
            backgroundColor: "rgba(8,18,32,0.55)",
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: "rgba(255,255,255,0.18)"
          }}
        >
          <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 9, fontWeight: "600" }}>v{source.version}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 4, paddingTop: 9, paddingBottom: 4 }}>
        <Text numberOfLines={2} style={{ fontSize: 13.2, lineHeight: 18.5, fontWeight: "600", color: colors.ink }}>
          {source.title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
          <Avatar user={source.author} size={22} />
          <View style={{ flex: 1, marginLeft: 7 }}>
            <Text numberOfLines={1} style={{ fontSize: 10.5, color: colors.sub }}>
              {source.author.name}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 9.5, color: colors.faint, marginTop: 1 }}>
              {timeAgo(source.createdAt)} · {source.ipProvince}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Ionicons name="download-outline" size={11} color={colors.brand} />
            <Text style={{ fontSize: 9.5, color: colors.sub }}>{compact(source.downloads)} 次下载</Text>
          </View>
          <Text style={{ fontSize: 9.5, color: colors.faint }}>{source.size}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export function AppRow({ app }: { app: AppItem }) {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(app.id) } })}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        marginBottom: 10,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        opacity: pressed ? 0.9 : 1
      })}
    >
      <View style={{ width: 54, height: 54, borderRadius: 16, overflow: "hidden" }}>
        {app.icon ? (
          <Image
            source={typeof app.icon === "string" ? { uri: app.icon } : app.icon}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <LinearGradient
            colors={[app.color, mix(app.color, "#04101F", 0.35)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 23, fontWeight: "700" }}>{initial(app.name)}</Text>
          </LinearGradient>
        )}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text numberOfLines={1} style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink }}>
            {app.name}
          </Text>
          <Ionicons name="star" size={10} color={colors.gold} />
          <Text style={{ fontSize: 10, color: colors.sub }}>{app.rating.toFixed(1)}</Text>
        </View>
        <Text numberOfLines={1} style={{ fontSize: 10.5, color: colors.faint, marginTop: 3 }}>
          {app.category} · {app.version} · {app.size}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
          <Ionicons name="download-outline" size={10} color={withAlpha(colors.brand, 0.8)} />
          <Text style={{ fontSize: 10, color: colors.sub }}>{compact(app.downloads)} 次下载</Text>
        </View>
      </View>
      <View
        style={{
          paddingHorizontal: 14,
          height: 30,
          borderRadius: 15,
          backgroundColor: isDark ? colors.brandSoft : colors.brandGhost,
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Text style={{ fontSize: 11.5, fontWeight: "700", color: colors.brand }}>获取</Text>
      </View>
    </Pressable>
  );
}
