import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { BannerCarousel } from "../../components/BannerCarousel";
import { PostCard } from "../../components/PostCard";
import { QuickGrid } from "../../components/QuickGrid";
import { EmptyState, Logo, Screen, SectionTitle } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { useTheme } from "../../lib/theme-context";

export default function HomeScreen() {
  const { colors } = useTheme();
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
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
        <View style={{ alignItems: "center", paddingTop: 8, paddingBottom: 20 }}>
          <Logo width={144} />
          <Text style={{ fontSize: 9, letterSpacing: 3.2, color: colors.faint, marginTop: 7, fontWeight: "600" }}>
            ECHO SPACE
          </Text>
        </View>

        {showBanner ? (
          <BannerCarousel banners={home.banners} interval={config.bannerInterval} />
        ) : null}

        <View style={{ paddingHorizontal: 18, marginTop: showBanner ? 16 : 4 }}>
          <QuickGrid items={home.quickButtons} textSize={config.quickTextSize} />
        </View>

        <View style={{ paddingHorizontal: 18, marginTop: 26 }}>
          <SectionTitle title="最新回声" caption="此刻，大家在分享什么" />
          <View style={{ marginTop: 14 }}>
            {home.posts.length ? (
              home.posts.map((post) => <PostCard key={post.id} post={post} />)
            ) : (
              <EmptyState icon="chatbubbles-outline" title="还没有回声" desc="成为第一个在这里说话的人。" />
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
