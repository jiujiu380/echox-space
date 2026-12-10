import { Ionicons } from "@expo/vector-icons";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./theme-context";

type ToastValue = { show: (message: string, icon?: keyof typeof Ionicons.glyphMap) => void };
const Ctx = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState("");
  const [icon, setIcon] = useState<keyof typeof Ionicons.glyphMap>("checkmark-circle");
  const opacity = useRef(new Animated.Value(0)).current;
  const shift = useRef(new Animated.Value(12)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (next: string, nextIcon?: keyof typeof Ionicons.glyphMap) => {
      if (timer.current) clearTimeout(timer.current);
      setMessage(next);
      if (nextIcon) setIcon(nextIcon);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.timing(shift, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true })
      ]).start();
      timer.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
          Animated.timing(shift, { toValue: 8, duration: 200, useNativeDriver: true })
        ]).start();
      }, 2200);
    },
    [opacity, shift]
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.wrap,
          {
            bottom: Math.max(insets.bottom, 12) + 86,
            opacity,
            transform: [{ translateY: shift }]
          }
        ]}
      >
        <View style={[styles.pill, { backgroundColor: colors.ink, borderColor: colors.lineStrong }]}>
          <Ionicons name={icon} size={16} color={colors.brand} />
          <Text style={[styles.text, { color: colors.bg }]} numberOfLines={2}>
            {message}
          </Text>
        </View>
      </Animated.View>
    </Ctx.Provider>
  );
}

export function useToast(): ToastValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast must be used inside ToastProvider");
  return v;
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 24, right: 24, alignItems: "center", zIndex: 999 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 360,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
  text: { fontSize: 13, fontWeight: "500", flexShrink: 1 }
});
