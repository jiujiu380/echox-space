import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { withAlpha } from "../theme";
import { useTheme } from "../lib/theme-context";

export function makeCaptcha(length = 6): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

const ROTATIONS = ["-14deg", "9deg", "-6deg", "12deg", "-10deg", "7deg"];

export function CodeCaptcha({ code }: { code: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 138,
        height: 48,
        borderRadius: 11,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.line,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden"
      }}
    >
      <View style={{ position: "absolute", left: -12, top: 20, width: 170, height: 1.5, backgroundColor: withAlpha(colors.brand, 0.35), transform: [{ rotate: "-11deg" }] }} />
      <View style={{ position: "absolute", left: -12, top: 30, width: 170, height: 1.2, backgroundColor: withAlpha(colors.danger, 0.18), transform: [{ rotate: "8deg" }] }} />
      {code.split("").map((ch, index) => (
        <Text
          key={index}
          style={{
            fontSize: 21,
            fontWeight: "700",
            color: index % 2 === 0 ? colors.ink : colors.brand,
            marginHorizontal: 1.5,
            transform: [{ rotate: ROTATIONS[index % ROTATIONS.length] }],
            fontStyle: index % 3 === 0 ? "italic" : "normal"
          }}
        >
          {ch}
        </Text>
      ))}
    </View>
  );
}
