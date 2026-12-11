import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  type ScrollViewInstance,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import type { Banner } from "../lib/types";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

export function BannerCarousel({ banners, interval }: { banners: Banner[]; interval: number }) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const cardWidth = Math.min(width, 560) - 32;
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const paused = useRef(false);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    if (banners.length < 2) return;
    const seconds = Math.max(2, interval || 5);
    const timer = setInterval(() => {
      if (paused.current) return;
      const next = (indexRef.current + 1) % banners.length;
      scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
      setIndex(next);
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [banners.length, interval, cardWidth]);

  const open = useCallback(
    async (link?: string) => {
      if (!link) return;
      if (link.startsWith("/")) {
        router.push(link as never);
        return;
      }
      try {
        const supported = await Linking.canOpenURL(link);
        if (!supported) {
          toast.show("这个链接暂时无法打开", "link-outline");
          return;
        }
        await Linking.openURL(link);
      } catch {
        toast.show("链接打开失败", "alert-circle-outline");
      }
    },
    [router, toast]
  );

  if (!banners.length) return null;

  return (
    <View>
      <View
        style={[styles.frame, { width: cardWidth, borderColor: colors.line, backgroundColor: colors.surface }]}
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={() => {
            paused.current = true;
          }}
          onScrollEndDrag={() => {
            paused.current = false;
          }}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
            if (next >= 0 && next < banners.length) setIndex(next);
          }}
          scrollEventThrottle={16}
        >
          {banners.map((item, itemIndex) => (
            <Pressable key={item.id} onPress={() => open(item.link)} style={{ width: cardWidth }}>
              <Image
                source={typeof item.image === "string" ? { uri: item.image } : item.image}
                style={{ width: cardWidth, height: cardWidth / 1.85 }}
                resizeMode="cover"
              />
              <LinearGradient
                colors={["rgba(4,12,24,0.05)", "rgba(4,12,24,0.15)", "rgba(4,12,24,0.82)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.index}>
                <Text style={styles.indexText}>
                  {String(itemIndex + 1).padStart(2, "0")} / {String(banners.length).padStart(2, "0")}
                </Text>
              </View>
              {item.showText && (item.title || item.subtitle) ? (
                <View style={styles.copy}>
                  <Text style={styles.kicker}>ECHO SPACE</Text>
                  {item.title ? (
                    <Text style={styles.title} numberOfLines={2}>
                      {item.title}
                    </Text>
                  ) : null}
                  {item.subtitle ? (
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.dots}>
          {banners.map((b, i) => (
            <View
              key={b.id}
              style={[
                styles.dot,
                {
                  width: 18,
                  backgroundColor: i === index ? "#FFFFFF" : "rgba(255,255,255,0.32)"
                }
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: "center",
    overflow: "hidden",
    borderWidth: 1
  },
  index: {
    position: "absolute",
    left: 12,
    top: 12,
    paddingHorizontal: 7,
    paddingVertical: 4,
    backgroundColor: "rgba(6,14,26,0.48)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)"
  },
  indexText: { color: "#FFFFFF", fontSize: 8, letterSpacing: 1, fontFamily: "monospace" },
  copy: { position: "absolute", left: 16, right: 16, bottom: 18 },
  kicker: { color: "rgba(255,255,255,0.6)", fontSize: 8, letterSpacing: 2.2, marginBottom: 7, fontWeight: "600" },
  title: { color: "#FFFFFF", fontSize: 22, fontWeight: "700", letterSpacing: -0.3, lineHeight: 29 },
  subtitle: { color: "rgba(255,255,255,0.66)", fontSize: 10.5, marginTop: 7 },
  dots: {
    position: "absolute",
    right: 14,
    top: 16,
    flexDirection: "row",
    gap: 4,
    alignItems: "center"
  },
  dot: { height: 3 }
});
