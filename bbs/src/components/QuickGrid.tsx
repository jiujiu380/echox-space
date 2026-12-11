import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import type { QuickButton } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";
import { mono } from "../theme";

const FALLBACK_ICON: keyof typeof Ionicons.glyphMap = "radio";

export function QuickGrid({ items, textSize }: { items: QuickButton[]; textSize: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const size = Math.min(15, Math.max(10, textSize || 11.5));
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
    <View style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
      {rows.map((row, rowIndex) => (
        <View
          key={rowIndex}
          style={{
            flexDirection: "row",
            borderTopWidth: rowIndex === 0 ? 0 : 1,
            borderTopColor: colors.line
          }}
        >
          {row.map((item, index) => {
            const tint = item.tint || colors.brand;
            const number = rowIndex * 4 + index + 1;
            return (
              <Pressable
                key={item.id}
                onPress={() => onPress(item)}
                style={({ pressed }) => ({
                  flex: 1,
                  aspectRatio: 1,
                  borderRightWidth: index === row.length - 1 ? 0 : 1,
                  borderRightColor: colors.line,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  padding: 10,
                  justifyContent: "space-between"
                })}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 8, letterSpacing: 1, color: colors.faint, fontFamily: mono }}>
                    {String(number).padStart(2, "0")}
                  </Text>
                  <Ionicons name={(item.icon as keyof typeof Ionicons.glyphMap) || FALLBACK_ICON} size={16} color={tint} />
                </View>
                <Text numberOfLines={2} style={{ fontSize: size, fontWeight: "700", color: colors.ink, lineHeight: size * 1.45 }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
          {Array.from({ length: 4 - row.length }).map((_, index) => (
            <View key={"filler-" + index} style={{ flex: 1, borderRightWidth: index === 3 - row.length ? 0 : 1, borderRightColor: colors.line }} />
          ))}
        </View>
      ))}
    </View>
  );
}
