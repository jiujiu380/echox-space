import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { AppRow, SourceCard } from "../../components/cards";
import { EmptyState, Logo, Screen, Segmented } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { compact } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";

type TabKey = "sources" | "apps";

export default function ResourcesScreen() {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { sources, apps, refresh } = useApp();
  const [tab, setTab] = useState<TabKey>(params.tab === "apps" ? "apps" : "sources");
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    if (params.tab === "apps" || params.tab === "sources") setTab(params.tab);
  }, [params.tab]);

  const layoutWidth = Math.min(width, 560);
  const columnWidth = (layoutWidth - 36 - 12) / 2;
  const columns = useMemo(() => {
    const cols: [typeof sources, typeof sources] = [[], []];
    const heights = [0, 0];
    sources.forEach((item) => {
      const h = columnWidth / item.coverAspect + 96;
      const target = heights[0] <= heights[1] ? 0 : 1;
      cols[target].push(item);
      heights[target] += h;
    });
    return cols;
  }, [sources, columnWidth]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const featured = apps[0];

  return (
    <Screen>
      <ScrollView
        ref={scrollRef}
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
        <View style={{ alignItems: "center", paddingTop: 8, paddingBottom: 18 }}>
          <Logo width={132} />
        </View>

        <View style={{ paddingHorizontal: 18 }}>
          <Segmented
            options={[
              { key: "sources", label: "源码空间" },
              { key: "apps", label: "应用市场" }
            ]}
            value={tab}
            onChange={(next) => {
              setTab(next as TabKey);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            }}
          />
        </View>

        {tab === "sources" ? (
          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 18, marginBottom: 12 }}>
              <View>
                <Text style={{ fontSize: 17, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 }}>源码空间</Text>
                <Text style={{ fontSize: 11, color: colors.faint, marginTop: 4 }}>下载、阅读，也把你的作品留在这里</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Ionicons name="sparkles-outline" size={12} color={colors.brand} />
                <Text style={{ fontSize: 10.5, color: colors.brand, fontWeight: "600" }}>{sources.length} 个作品</Text>
              </View>
            </View>
            {sources.length ? (
              <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 18, alignItems: "flex-start" }}>
                {columns.map((col, i) => (
                  <View key={i} style={{ flex: 1, gap: 0 }}>
                    {col.map((item) => (
                      <SourceCard key={item.id} source={item} width={columnWidth} />
                    ))}
                  </View>
                ))}
              </View>
            ) : (
              <EmptyState icon="cube-outline" title="源码空间还是空的" desc="等一位创作者放上第一份作品。" />
            )}
          </View>
        ) : (
          <View style={{ paddingHorizontal: 18, marginTop: 18 }}>
            <View style={{ marginBottom: 14 }}>
              <Text style={{ fontSize: 17, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 }}>应用市场</Text>
              <Text style={{ fontSize: 11, color: colors.faint, marginTop: 4 }}>被认真挑选过的应用，每一款都值得装进手机</Text>
            </View>

            {featured ? (
              <Pressable
                onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(featured.id) } })}
                style={({ pressed }) => ({ opacity: pressed ? 0.94 : 1, marginBottom: 14 })}
              >
                <LinearGradient
                  colors={["#0A1A30", "#11417A"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ borderRadius: 22, padding: 18, overflow: "hidden" }}
                >
                  <View style={StyleSheet.absoluteFill}>
                    <View style={{ position: "absolute", right: -46, top: -56, width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }} />
                    <View style={{ position: "absolute", right: -10, top: -20, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }} />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Ionicons name="sparkles" size={12} color="#8FC1FF" />
                    <Text style={{ fontSize: 10, color: "#8FC1FF", letterSpacing: 1.4, fontWeight: "700" }}>EDITOR'S CHOICE</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 16 }}>
                    <View style={{ width: 62, height: 62, borderRadius: 18, overflow: "hidden", backgroundColor: "#2E8BFF" }}>
                      <LinearGradient colors={[featured.color, "#0B4EA2"]} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <Text style={{ color: "#fff", fontSize: 27, fontWeight: "700" }}>{featured.name.slice(0, 1)}</Text>
                      </LinearGradient>
                    </View>
                    <View style={{ flex: 1, marginLeft: 13 }}>
                      <Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "700" }}>{featured.name}</Text>
                      <Text style={{ color: "rgba(220,235,255,0.72)", fontSize: 11, marginTop: 4 }}>
                        {featured.category} · {featured.version}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                          <Ionicons name="star" size={10} color="#F2C06B" />
                          <Text style={{ color: "#F2C06B", fontSize: 10.5 }}>{featured.rating.toFixed(1)}</Text>
                        </View>
                        <Text style={{ color: "rgba(220,235,255,0.6)", fontSize: 10.5 }}>{compact(featured.downloads)} 次下载</Text>
                      </View>
                    </View>
                  </View>
                  <Text numberOfLines={2} style={{ color: "rgba(226,239,255,0.74)", fontSize: 11.5, lineHeight: 18, marginTop: 14 }}>
                    {featured.description}
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : null}

            {apps.slice(1).map((app) => (
              <AppRow key={app.id} app={app} />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
