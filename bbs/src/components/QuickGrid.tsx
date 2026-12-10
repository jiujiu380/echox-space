import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { withAlpha } from "../theme";
import type { QuickButton } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

const FALLBACK_ICON: keyof typeof Ionicons.glyphMap = "radio";

export function QuickGrid({ items, textSize }: { items: QuickButton[]; textSize: number }) {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const size = Math.min(16, Math.max(10, textSize || 12));
  const rows: QuickButton[][] = [];
  for (let i = 0; i < items.length; i += 4) rows.push(items.slice(i, i + 4));

  const onPress = async (item: QuickButton) => {
    if (!item.link) {
      toast.show("「" + item.label + "」正在生长中", "sparkles-outline");
      return;
    }
    if (item.link.startsWith("/")) {
      router.push(item.link as never);
      return;
    }
    try {
      const ok = await Linking.canOpenURL(item.link);
      if (ok) await Linking.openURL(item.link);
      else toast.show("链接暂时无法打开", "link-outline");
    } catch {
      toast.show("链接暂时无法打开", "link-outline");
    }
  };

  return (
    <View style={{ gap: 10 }}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: "row", gap: 10 }}>
          {row.map((item) => {
            const tint = item.tint || colors.brand;
            const itemSize = Math.min(16, Math.max(10, item.size || size));
            return (
              <Pressable
                key={item.id}
                onPress={() => onPress(item)}
                style={({ pressed }) => ({
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 18,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.line,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  opacity: pressed ? 0.75 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }]
                })}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 13,
                    backgroundColor: withAlpha(tint, isDark ? 0.2 : 0.11),
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Ionicons name={(item.icon as keyof typeof Ionicons.glyphMap) || FALLBACK_ICON} size={18} color={tint} />
                </View>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: itemSize, fontWeight: "600", color: colors.ink, maxWidth: "88%" }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
          {Array.from({ length: 4 - row.length }).map((_, i) => (
            <View key={"fill-" + i} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}
