import React, { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BannerCarousel } from "../../components/BannerCarousel";
import { PostCard } from "../../components/PostCard";
import { QuickGrid } from "../../components/QuickGrid";
import { EmptyState, MicroLabel, Screen, SectionTitle, TopBar } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { useTheme } from "../../lib/theme-context";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { home, refresh } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const config = home.config;
  const showBanner = config.bannerVisible !== false && home.banners.length > 0;

  return (
    <Screen>
      <TopBar />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <MicroLabel>ECHO SPACE · FEED</MicroLabel>
            <Text style={{ fontSize: 8, letterSpacing: 1.2, color: colors.faint }}>
              {new Date().getFullYear()}.{String(new Date().getMonth() + 1).padStart(2, "0")}.{String(new Date().getDate()).padStart(2, "0")}
            </Text>
          </View>
          {showBanner ? <BannerCarousel banners={home.banners} interval={config.bannerInterval} /> : null}
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
          <QuickGrid items={home.quickButtons} textSize={config.quickTextSize} />
        </View>

        <Pressable
          onPress={() => router.push("/publish")}
          style={({ pressed }) => ({
            marginHorizontal: 16,
            marginTop: 10,
            height: 46,
            borderWidth: 1,
            borderColor: colors.lineStrong,
            backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 12,
            gap: 9
          })}
        >
          <View style={{ width: 22, height: 22, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="add" size={14} color="#FFFFFF" />
          </View>
          <Text style={{ flex: 1, fontSize: 11.5, fontWeight: "700", color: colors.ink }}>发布新的内容</Text>
          <Text style={{ fontSize: 9, color: colors.faint }}>选择板块 · 提交审核</Text>
          <Ionicons name="arrow-forward" size={12} color={colors.faint} />
        </Pressable>

        <View style={{ paddingHorizontal: 16 }}>
          <SectionTitle
            title="最新回声"
            label="LATEST ECHOES"
            caption="此刻，大家在分享什么"
            action="全部"
            onAction={() => router.push("/search")}
          />
          <View style={{ borderLeftWidth: 1, borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.line }}>
            {home.posts.length ? (
              home.posts.map((post, index) => (
                <PostCard key={post.id} post={post} last={index === home.posts.length - 1} />
              ))
            ) : (
              <EmptyState icon="chatbubbles-outline" title="还没有回声" desc="成为第一个在这里说话的人。" />
            )}
          </View>
        </View>

        <View style={{ alignItems: "center", paddingTop: 24 }}>
          <Text style={{ fontSize: 8, letterSpacing: 2.4, color: colors.faint }}>ECHO SPACE · 2026</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
