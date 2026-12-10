import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ImageStyle,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import type { Edge } from "react-native-safe-area-context";
import { SafeAreaView } from "react-native-safe-area-context";
import { mix, radius, shadowStyle, withAlpha } from "../theme";
import type { User } from "../lib/types";
import { initial } from "../lib/format";
import { useTheme } from "../lib/theme-context";

export function Ambient() {
  const { colors, isDark } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={isDark ? ["rgba(46,139,255,0.16)", "rgba(6,10,17,0)"] : [colors.bgTop, "rgba(243,246,251,0)"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 320 }}
      />
      <View
        style={{
          position: "absolute",
          top: -90,
          right: -60,
          width: 250,
          height: 250,
          borderRadius: 125,
          borderWidth: 1,
          borderColor: withAlpha(colors.brand, isDark ? 0.18 : 0.12)
        }}
      />
      <View
        style={{
          position: "absolute",
          top: -30,
          right: 10,
          width: 150,
          height: 150,
          borderRadius: 75,
          borderWidth: 1,
          borderColor: withAlpha(colors.brand, isDark ? 0.1 : 0.07)
        }}
      />
    </View>
  );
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

export function Logo({ width = 150, style }: { width?: number; style?: StyleProp<ImageStyle> }) {
  const { isDark } = useTheme();
  const src = isDark ? require("../../assets/logo-dark.png") : require("../../assets/logo-light.png");
  return <Image source={src} style={[{ width, height: width * 0.2275 }, style]} resizeMode="contain" />;
}

const AVATAR_GRADIENTS: [string, string][] = [
  ["#2E8BFF", "#0F62D6"],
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
  const border = user.role === "admin" ? colors.gold : ring ? colors.brand : "transparent";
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
      <View style={{ flex: 1, borderRadius: size / 2, overflow: "hidden" }}>
        {user.avatar ? (
          <Image
            source={typeof user.avatar === "string" ? { uri: user.avatar } : user.avatar}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <LinearGradient colors={pair} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontSize: size * 0.38, fontWeight: "700" }}>{initial(user.name)}</Text>
          </LinearGradient>
        )}
      </View>
      {user.role === "admin" ? (
        <View
          style={{
            position: "absolute",
            right: -2,
            bottom: -2,
            width: size * 0.36,
            height: size * 0.36,
            borderRadius: size * 0.18,
            backgroundColor: colors.gold,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: colors.surface
          }}
        >
          <Ionicons name="shield-checkmark" size={size * 0.2} color="#FFF" />
        </View>
      ) : null}
    </View>
  );
}

export function LevelBadge({ level, small = false }: { level: number; small?: boolean }) {
  const { colors, isDark } = useTheme();
  const tint = level >= 8 ? colors.gold : level >= 6 ? colors.brand : colors.sub;
  const bg = level >= 8 ? colors.goldSoft : level >= 6 ? colors.brandSoft : colors.surfaceAlt;
  return (
    <View style={{ paddingHorizontal: small ? 5 : 6, paddingVertical: 2, borderRadius: 5, backgroundColor: bg }}>
      <Text style={{ color: tint, fontSize: small ? 9 : 10, fontWeight: "700", letterSpacing: 0.2 }}>Lv.{level}</Text>
    </View>
  );
}

export function RolePill({ role, title }: { role: User["role"]; title?: string }) {
  const { colors } = useTheme();
  if (role === "user") return null;
  const map: Record<string, { label: string; color: string; bg: string }> = {
    admin: { label: title || "管理员", color: colors.gold, bg: colors.goldSoft },
    reviewer: { label: title || "审核员", color: colors.brand, bg: colors.brandSoft },
    vip: { label: title || "VIP", color: colors.gold, bg: colors.goldSoft }
  };
  const item = map[role] ?? map.vip;
  return (
    <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: item.bg }}>
      <Text style={{ color: item.color, fontSize: 9.5, fontWeight: "700" }}>{item.label}</Text>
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
  const { colors, isDark } = useTheme();
  const height = size === "sm" ? 34 : size === "lg" ? 52 : 44;
  const padding = size === "sm" ? 14 : size === "lg" ? 24 : 20;
  const fontSize = size === "sm" ? 12.5 : size === "lg" ? 15.5 : 14;
  const textColor =
    variant === "primary" || variant === "dark" || variant === "gold"
      ? "#FFFFFF"
      : variant === "outline"
        ? colors.ink
        : colors.brand;
  const content = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}>
      {loading ? <ActivityIndicator size="small" color={textColor} /> : null}
      {!loading && icon ? <Ionicons name={icon} size={size === "sm" ? 14 : 17} color={textColor} /> : null}
      <Text style={{ color: textColor, fontSize, fontWeight: "600", letterSpacing: 0.2 }}>{title}</Text>
    </View>
  );
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height,
          paddingHorizontal: padding,
          borderRadius: radius.pill,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : pressed ? 0.86 : 1,
          alignSelf: full ? "stretch" : "flex-start",
          overflow: "hidden"
        },
        variant === "soft" && { backgroundColor: colors.brandSoft },
        variant === "ghost" && { backgroundColor: "transparent" },
        variant === "outline" && { borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
        variant === "primary" && { backgroundColor: colors.brand },
        style
      ]}
    >
      {variant === "primary" ? (
        <LinearGradient
          colors={isDark ? [colors.brand, "#2E6FD6"] : ["#3D97FF", "#0F62D6"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {variant === "dark" ? (
        <LinearGradient colors={["#0B1A2E", "#164C8F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      {variant === "gold" ? (
        <LinearGradient colors={["#D9A85A", "#B07A2A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      {content}
    </Pressable>
  );
}

export function RoundIconButton({
  icon,
  onPress,
  size = 38,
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
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        opacity: pressed ? 0.7 : 1
      })}
    >
      <Ionicons name={icon} size={size * 0.5} color={color ?? colors.ink} />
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
        paddingHorizontal: 18,
        paddingTop: 6,
        paddingBottom: 10,
        minHeight: 54,
        backgroundColor: transparent ? "transparent" : colors.bg
      }}
    >
      <RoundIconButton
        icon="chevron-back"
        onPress={() => {
          if (onBack) return onBack();
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
      />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontSize: 11, color: colors.faint, marginTop: 2 }} numberOfLines={1}>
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
  caption,
  action,
  onAction,
  style
}: {
  title: string;
  caption?: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ flexDirection: "row", alignItems: "flex-end" }, style]}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: colors.brand }} />
          <Text style={{ fontSize: 16.5, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 }}>{title}</Text>
        </View>
        {caption ? (
          <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 4, marginLeft: 11 }}>{caption}</Text>
        ) : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Text style={{ fontSize: 11.5, color: colors.sub }}>{action}</Text>
          <Ionicons name="chevron-forward" size={13} color={colors.faint} />
        </Pressable>
      ) : null}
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
      {label ? <Text style={{ fontSize: 11.5, color: colors.sub, marginBottom: 7, marginLeft: 2 }}>{label}</Text> : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: multiline ? "flex-start" : "center",
          gap: 9,
          minHeight: multiline ? 96 : 48,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: focus ? colors.brand : colors.line
        }}
      >
        {icon ? <Ionicons name={icon} size={17} color={focus ? colors.brand : colors.faint} style={{ marginTop: multiline ? 2 : 0 }} /> : null}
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
              fontSize: 14,
              color: colors.ink,
              paddingVertical: 0,
              textAlignVertical: multiline ? "top" : "center",
              minHeight: multiline ? 72 : undefined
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
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.surfaceAlt,
        borderRadius: 14,
        padding: 4,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line
      }}
    >
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={({ pressed }) => ({
              flex: 1,
              height: 38,
              borderRadius: 11,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.surface : "transparent",
              opacity: pressed ? 0.8 : 1,
              ...(active ? shadowStyle("light", 1) : {})
            })}
          >
            <Text style={{ fontSize: 13, fontWeight: active ? "700" : "500", color: active ? colors.ink : colors.sub }}>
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
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: active ? colors.ink : colors.surface,
        borderWidth: 1,
        borderColor: active ? colors.ink : colors.line
      }}
    >
      {icon ? <Ionicons name={icon} size={12} color={active ? colors.bg : colors.sub} /> : null}
      <Text style={{ fontSize: 11, color: active ? colors.bg : colors.sub, fontWeight: active ? "600" : "500" }}>{label}</Text>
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
      <Text style={{ fontSize: 10.5, color: color ?? colors.faint, fontVariant: ["tabular-nums"] }}>{text}</Text>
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
    <View style={{ alignItems: "center", paddingVertical: 56, paddingHorizontal: 32 }}>
      <View
        style={{
          width: 62,
          height: 62,
          borderRadius: 31,
          backgroundColor: colors.brandSoft,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 14
        }}
      >
        <Ionicons name={icon} size={27} color={colors.brand} />
      </View>
      <Text style={{ fontSize: 14.5, fontWeight: "600", color: colors.ink }}>{title}</Text>
      {desc ? (
        <Text style={{ fontSize: 12, color: colors.faint, marginTop: 6, textAlign: "center", lineHeight: 19 }}>{desc}</Text>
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
        opacity: pressed ? 0.7 : 1,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: colors.line
      })}
    >
      {icon ? (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            backgroundColor: withAlpha(tint ?? colors.brand, 0.12),
            alignItems: "center",
            justifyContent: "center",
            marginRight: 11
          }}
        >
          <Ionicons name={icon} size={16} color={tint ?? colors.brand} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13.5, color: colors.ink, fontWeight: "500" }}>{title}</Text>
        {hint ? <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      {value ? <Text style={{ fontSize: 11.5, color: colors.faint, marginRight: 6 }}>{value}</Text> : null}
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={15} color={colors.faint} /> : null)}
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
  const { colors, scheme } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.line,
          padding: padded ? 16 : 0,
          ...shadowStyle(scheme, 1)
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
      {label ? <Text style={{ fontSize: 11.5, color: colors.faint }}>{label}</Text> : null}
    </View>
  );
}
