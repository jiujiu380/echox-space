import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import type { Edge } from "react-native-safe-area-context";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "../lib/app-context";
import { initial } from "../lib/format";
import type { User } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { mono } from "../theme";

export function Ambient() {
  return null;
}

export function Screen({
  children,
  edges = ["top"],
  ambient = true,
  style
}: {
  children: React.ReactNode;
  edges?: Edge[];
  ambient?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {ambient ? <Ambient /> : null}
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {children}
      </SafeAreaView>
    </View>
  );
}

export function Logo({ width = 150, style }: { width?: number; style?: StyleProp<import("react-native").ImageStyle> }) {
  const { isDark } = useTheme();
  const src = isDark ? require("../../assets/logo-dark.png") : require("../../assets/logo-light.png");
  return <Image source={src} style={[{ width, height: width * 0.2275 }, style]} resizeMode="contain" />;
}

export function MicroLabel({ children, tone }: { children: React.ReactNode; tone?: string }) {
  const { colors } = useTheme();
  return (
    <Text
      style={{
        fontSize: 9,
        letterSpacing: 1.8,
        fontWeight: "600",
        color: tone ?? colors.faint,
        fontFamily: mono
      }}
    >
      {children}
    </Text>
  );
}

export function TopBar() {
  const { colors } = useTheme();
  const router = useRouter();
  const { messages, user } = useApp();
  const unread = messages.reduce((sum, m) => sum + m.unread, 0);

  return (
    <View
      style={{
        height: 56,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.line
      }}
    >
      <PressableLogo onPress={() => router.navigate("/")} />
      <View style={{ flex: 1 }} />
      <Pressable
        onPress={() => router.push("/search")}
        style={({ pressed }) => ({
          height: 32,
          width: 96,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.bg,
          paddingHorizontal: 8,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          opacity: pressed ? 0.7 : 1
        })}
      >
        <Ionicons name="search" size={13} color={colors.faint} />
        <Text style={{ fontSize: 10.5, color: colors.faint }}>搜索</Text>
      </Pressable>
      <Pressable
        onPress={() => router.navigate("/messages")}
        style={({ pressed }) => ({
          width: 32,
          height: 32,
          marginLeft: 6,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.7 : 1
        })}
      >
        <Ionicons name="chatbubble-outline" size={16} color={colors.ink} />
        {unread > 0 ? (
          <View
            style={{
              position: "absolute",
              top: -5,
              right: -5,
              minWidth: 14,
              height: 14,
              paddingHorizontal: 3,
              backgroundColor: colors.danger,
              borderWidth: 1,
              borderColor: colors.surface,
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Text style={{ color: "#fff", fontSize: 8, fontWeight: "700", fontFamily: mono }}>{unread > 9 ? "9+" : unread}</Text>
          </View>
        ) : null}
      </Pressable>
      <Pressable
        onPress={() => router.navigate("/profile")}
        style={({ pressed }) => ({
          height: 32,
          marginLeft: 6,
          paddingHorizontal: 6,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          opacity: pressed ? 0.7 : 1
        })}
      >
        <Avatar user={user} size={18} />
        <Text style={{ fontSize: 10, color: colors.ink, fontWeight: "700" }}>我的</Text>
      </Pressable>
    </View>
  );
}

function PressableLogo({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        opacity: pressed ? 0.7 : 1
      })}
    >
      <Logo width={84} />
    </Pressable>
  );
}

const AVATAR_GRADIENTS: [string, string][] = [
  ["#2E8BFF", "#0B5BD3"],
  ["#7C5CFF", "#4B2ED1"],
  ["#12A47A", "#087F5B"],
  ["#E08A2E", "#B8651A"],
  ["#E5484D", "#B02A2E"],
  ["#0EA5E9", "#0369A1"],
  ["#8B5CF6", "#6D28D9"],
  ["#F472B6", "#BE185D"]
];

function hashIndex(seed: string, len: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % len;
}

export function Avatar({ user, size = 42, ring = false }: { user: User; size?: number; ring?: boolean }) {
  const { colors } = useTheme();
  const tail = parseInt(user.uid.slice(-2), 10);
  const pair = AVATAR_GRADIENTS[Number.isNaN(tail) ? hashIndex(user.name + user.uid, AVATAR_GRADIENTS.length) : tail % AVATAR_GRADIENTS.length];
  const border = user.role === "admin" ? colors.gold : ring ? colors.brand : colors.line;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        padding: ring || user.role === "admin" ? 2 : 0,
        backgroundColor: border
      }}
    >
      <View style={{ flex: 1, overflow: "hidden", backgroundColor: colors.surfaceAlt, borderRadius: size / 2 }}>
        {user.avatar ? (
          <Image
            source={typeof user.avatar === "string" ? { uri: user.avatar } : user.avatar}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: pair[0], alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontSize: size * 0.36, fontWeight: "700" }}>{initial(user.name)}</Text>
          </View>
        )}
      </View>
      {user.role === "admin" ? (
        <View
          style={{
            position: "absolute",
            right: -3,
            bottom: -3,
            width: size * 0.34,
            height: size * 0.34,
            borderRadius: size * 0.17,
            backgroundColor: colors.gold,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: colors.surface
          }}
        >
          <Ionicons name="shield-checkmark" size={size * 0.18} color="#FFF" />
        </View>
      ) : null}
    </View>
  );
}

export function LevelBadge({ level, small = false }: { level: number; small?: boolean }) {
  const { colors } = useTheme();
  const tint = level >= 8 ? colors.gold : level >= 6 ? colors.brand : colors.sub;
  return (
    <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderWidth: 1, borderColor: tint }}>
      <Text style={{ color: tint, fontSize: small ? 8.5 : 9.5, fontWeight: "700", letterSpacing: 0.3, fontFamily: mono }}>
        LV.{level}
      </Text>
    </View>
  );
}

export function RolePill({ role, title }: { role: User["role"]; title?: string }) {
  const { colors } = useTheme();
  if (role === "user") return null;
  const map: Record<string, { label: string; color: string }> = {
    admin: { label: title || "管理员", color: colors.gold },
    reviewer: { label: title || "审核员", color: colors.brand },
    vip: { label: title || "VIP", color: colors.gold }
  };
  const item = map[role] ?? map.vip;
  return (
    <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderWidth: 1, borderColor: item.color }}>
      <Text style={{ color: item.color, fontSize: 9, fontWeight: "700" }}>{item.label}</Text>
    </View>
  );
}

type BtnVariant = "primary" | "soft" | "ghost" | "dark" | "gold" | "outline";
type BtnSize = "sm" | "md" | "lg";

export function Btn({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  disabled,
  loading,
  full,
  style
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  size?: BtnSize;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const height = size === "sm" ? 32 : size === "lg" ? 50 : 42;
  const padding = size === "sm" ? 12 : size === "lg" ? 22 : 18;
  const fontSize = size === "sm" ? 11.5 : size === "lg" ? 14.5 : 13;
  const textColor = variant === "primary" || variant === "dark" || variant === "gold" ? "#FFFFFF" : colors.ink;
  const solid =
    variant === "primary" ? colors.brand : variant === "dark" ? colors.navy : variant === "gold" ? colors.gold : "transparent";
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height,
          paddingHorizontal: padding,
          borderWidth: 1,
          borderColor:
            variant === "primary" || variant === "dark" || variant === "gold"
              ? solid
              : variant === "outline"
                ? colors.lineStrong
                : colors.line,
          backgroundColor: solid === "transparent" ? (variant === "soft" ? colors.brandSoft : colors.surface) : solid,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.4 : pressed ? 0.82 : 1,
          alignSelf: full ? "stretch" : "flex-start"
        },
        style
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}>
        {loading ? <ActivityIndicator size="small" color={textColor} /> : null}
        {!loading && icon ? <Ionicons name={icon} size={size === "sm" ? 13 : 16} color={textColor} /> : null}
        <Text style={{ color: textColor, fontSize, fontWeight: "700", letterSpacing: 0.2 }}>{title}</Text>
      </View>
    </Pressable>
  );
}

export function RoundIconButton({
  icon,
  onPress,
  size = 36,
  color
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  size?: number;
  color?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        opacity: pressed ? 0.65 : 1
      })}
    >
      <Ionicons name={icon} size={size * 0.46} color={color ?? colors.ink} />
    </Pressable>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
  onBack,
  transparent
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  transparent?: boolean;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 10,
        minHeight: 58,
        backgroundColor: transparent ? "transparent" : colors.surface,
        borderBottomWidth: transparent ? 0 : 1,
        borderBottomColor: colors.line
      }}
    >
      <RoundIconButton
        icon="arrow-back"
        onPress={() => {
          if (onBack) return onBack();
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
      />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={{ fontSize: 17, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function SectionTitle({
  title,
  label,
  caption,
  action,
  onAction,
  style
}: {
  title: string;
  label?: string;
  caption?: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          paddingTop: 20,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.line
        },
        style
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          {label ? <MicroLabel>{label}</MicroLabel> : null}
          <Text style={{ fontSize: 21, fontWeight: "700", color: colors.ink, letterSpacing: -0.4, marginTop: label ? 4 : 0 }}>{title}</Text>
          {caption ? <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 4 }}>{caption}</Text> : null}
        </View>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 3, paddingBottom: 2 }}>
            <Text style={{ fontSize: 10.5, color: colors.sub, fontWeight: "600" }}>{action}</Text>
            <Ionicons name="arrow-forward" size={12} color={colors.sub} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function Field({
  label,
  icon,
  right,
  multiline,
  containerStyle,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={containerStyle}>
      {label ? (
        <Text style={{ fontSize: 9, color: colors.sub, marginBottom: 7, letterSpacing: 1.2, fontWeight: "600" }}>{label}</Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: multiline ? "flex-start" : "center",
          gap: 9,
          minHeight: multiline ? 104 : 46,
          paddingHorizontal: 12,
          paddingVertical: multiline ? 12 : 0,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: focus ? colors.brand : colors.line
        }}
      >
        {icon ? <Ionicons name={icon} size={15} color={focus ? colors.brand : colors.faint} style={{ marginTop: multiline ? 2 : 0 }} /> : null}
        <TextInput
          {...props}
          multiline={multiline}
          onFocus={(e) => {
            setFocus(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            props.onBlur?.(e);
          }}
          placeholderTextColor={colors.faint}
          style={[
            {
              flex: 1,
              fontSize: 13,
              color: colors.ink,
              paddingVertical: 0,
              textAlignVertical: multiline ? "top" : "center",
              minHeight: multiline ? 78 : undefined
            },
            props.style
          ]}
        />
        {right}
      </View>
    </View>
  );
}

export function Segmented({
  options,
  value,
  onChange
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
      {options.map((opt, index) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={({ pressed }) => ({
              flex: 1,
              height: 40,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.ink : colors.surface,
              borderLeftWidth: index === 0 ? 0 : 1,
              borderLeftColor: colors.line,
              opacity: pressed ? 0.85 : 1
            })}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: active ? colors.bg : colors.sub, letterSpacing: 0.2 }}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: active ? colors.ink : colors.surface,
        borderWidth: 1,
        borderColor: active ? colors.ink : colors.line
      }}
    >
      {icon ? <Ionicons name={icon} size={11} color={active ? colors.bg : colors.sub} /> : null}
      <Text style={{ fontSize: 10, color: active ? colors.bg : colors.sub, fontWeight: active ? "700" : "500" }}>{label}</Text>
    </Pressable>
  );
}

export function Metric({
  icon,
  text,
  color,
  size = 12
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  color?: string;
  size?: number;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
      <Ionicons name={icon} size={size} color={color ?? colors.faint} />
      <Text style={{ fontSize: 10, color: color ?? colors.faint, fontVariant: ["tabular-nums"], fontFamily: mono }}>{text}</Text>
    </View>
  );
}

export function EmptyState({
  icon = "planet-outline",
  title,
  desc,
  action
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 52, paddingHorizontal: 28 }}>
      <View
        style={{
          width: 54,
          height: 54,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 14
        }}
      >
        <Ionicons name={icon} size={23} color={colors.brand} />
      </View>
      <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>{title}</Text>
      {desc ? (
        <Text style={{ fontSize: 11, color: colors.faint, marginTop: 6, textAlign: "center", lineHeight: 18 }}>{desc}</Text>
      ) : null}
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </View>
  );
}

export function ListRow({
  icon,
  tint,
  title,
  hint,
  value,
  onPress,
  right,
  last
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  tint?: string;
  title: string;
  hint?: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 13,
        paddingHorizontal: 14,
        opacity: pressed ? 0.65 : 1,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: colors.line
      })}
    >
      {icon ? (
        <View
          style={{
            width: 30,
            height: 30,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.surfaceAlt,
            alignItems: "center",
            justifyContent: "center",
            marginRight: 11
          }}
        >
          <Ionicons name={icon} size={15} color={tint ?? colors.brand} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 12.5, color: colors.ink, fontWeight: "600" }}>{title}</Text>
        {hint ? <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>{hint}</Text> : null}
      </View>
      {value ? <Text style={{ fontSize: 10.5, color: colors.faint, marginRight: 6 }}>{value}</Text> : null}
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={14} color={colors.faint} /> : null)}
    </Pressable>
  );
}

export function Card({
  children,
  style,
  padded = true
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
          padding: padded ? 16 : 0
        },
        style
      ]}
    >
      {children}
    </View>
  );
}

export function Spinner({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ paddingVertical: 40, alignItems: "center", gap: 10 }}>
      <ActivityIndicator color={colors.brand} />
      {label ? <Text style={{ fontSize: 10.5, color: colors.faint }}>{label}</Text> : null}
    </View>
  );
}
