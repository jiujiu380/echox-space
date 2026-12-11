import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { AppRow, SourceCard } from "../../components/cards";
import { EmptyState, MicroLabel, Screen, SectionTitle, Segmented, TopBar } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { compact } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";
import { mono } from "../../theme";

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
  const columnWidth = (layoutWidth - 32 - 8) / 2;
  const columns = useMemo(() => {
    const cols: [typeof sources, typeof sources] = [[], []];
    const heights = [0, 0];
    sources.forEach((item) => {
      const h = columnWidth / item.coverAspect + 100;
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
      <TopBar />
      <ScrollView
        ref={scrollRef}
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
        <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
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
          <View style={{ paddingHorizontal: 16 }}>
            <SectionTitle title="源码空间" label="SOURCE LIBRARY" caption="下载、阅读，也把你的作品留在这里" />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 }}>
              <MicroLabel>{String(sources.length).padStart(2, "0")} PROJECTS</MicroLabel>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <View style={{ width: 5, height: 5, backgroundColor: colors.brand }} />
                <Text style={{ fontSize: 9, color: colors.faint }}>持续更新</Text>
              </View>
            </View>
            {sources.length ? (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                {columns.map((col, i) => (
                  <View key={i} style={{ flex: 1, gap: 8 }}>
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
          <View style={{ paddingHorizontal: 16 }}>
            <SectionTitle title="应用市场" label="APP MARKET" caption="被认真挑选过的应用，每一款都值得装进手机" />
            <View style={{ paddingVertical: 10, flexDirection: "row", justifyContent: "space-between" }}>
              <MicroLabel>{String(apps.length).padStart(2, "0")} APPS</MicroLabel>
              <Text style={{ fontSize: 9, color: colors.faint }}>人工复核 · 无捆绑</Text>
            </View>

            {featured ? (
              <Pressable
                onPress={() => router.push({ pathname: "/app/[id]", params: { id: String(featured.id) } })}
                style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, marginBottom: 12 })}
              >
                <View style={{ backgroundColor: colors.navy, borderWidth: 1, borderColor: colors.navy, padding: 16, overflow: "hidden" }}>
                  <View pointerEvents="none" style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 120 }}>
                    <View style={{ position: "absolute", right: 24, top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.09)" }} />
                    <View style={{ position: "absolute", right: 58, top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.06)" }} />
                    <View style={{ position: "absolute", right: 0, bottom: 25, height: 1, width: 100, backgroundColor: "rgba(255,255,255,0.08)" }} />
                    <Text style={{ position: "absolute", right: 8, bottom: -20, fontSize: 74, fontWeight: "700", color: "rgba(255,255,255,0.045)", fontFamily: mono }}>01</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <View style={{ width: 5, height: 5, backgroundColor: "#8FC1FF" }} />
                      <Text style={{ fontSize: 8.5, color: "#8FC1FF", letterSpacing: 1.8, fontWeight: "700" }}>EDITOR'S CHOICE</Text>
                    </View>
                    <Text style={{ fontSize: 8, color: "rgba(255,255,255,0.36)", fontFamily: mono }}>FEATURED / 01</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 18 }}>
                    <View style={{ width: 58, height: 58, borderRadius: 16, overflow: "hidden", backgroundColor: featured.color, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)" }}>
                      <Text style={{ color: "#fff", fontSize: 26, fontWeight: "700" }}>{featured.name.slice(0, 1)}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "700", letterSpacing: -0.4 }}>{featured.name}</Text>
                      <Text style={{ color: "rgba(220,235,255,0.6)", fontSize: 9.5, marginTop: 4, letterSpacing: 0.4 }}>
                        {featured.category} · V{featured.version}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                          <Ionicons name="star" size={9} color="#E8BE79" />
                          <Text style={{ color: "#E8BE79", fontSize: 9.5, fontFamily: mono }}>{featured.rating.toFixed(1)}</Text>
                        </View>
                        <Text style={{ color: "rgba(220,235,255,0.5)", fontSize: 9.5, fontFamily: mono }}>{compact(featured.downloads)} DL</Text>
                      </View>
                    </View>
                  </View>
                  <Text numberOfLines={2} style={{ color: "rgba(226,239,255,0.64)", fontSize: 10.5, lineHeight: 17, marginTop: 14 }}>
                    {featured.description}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14, paddingTop: 11, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.12)" }}>
                    <Text style={{ fontSize: 8, letterSpacing: 1.4, color: "rgba(255,255,255,0.4)", fontFamily: mono }}>CURATED BY ECHO SPACE</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "600" }}>查看应用</Text>
                      <Ionicons name="arrow-forward" size={11} color="#FFFFFF" />
                    </View>
                  </View>
                </View>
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
