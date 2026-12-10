import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, Btn, EmptyState, PageHeader, Screen, Segmented } from "../../components/ui";
import { useApp } from "../../lib/app-context";
import { timeAgo } from "../../lib/format";
import type { AdminPendingItem } from "../../lib/types";
import { withAlpha } from "../../theme";
import { useTheme } from "../../lib/theme-context";
import { useToast } from "../../lib/toast";

type TabKey = "overview" | "audit" | "settings";
const TYPE_META: Record<string, { label: string; tint: string; icon: keyof typeof Ionicons.glyphMap }> = {
  post: { label: "帖子", tint: "#2E8BFF", icon: "chatbubbles-outline" },
  source: { label: "源码", tint: "#7C5CFF", icon: "cube-outline" },
  app: { label: "应用", tint: "#12A47A", icon: "apps-outline" }
};

export default function AdminPanelScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { adminRole, user, pending, adminStats, adminReview, exitAdmin, server, online, home } = useApp();
  const [tab, setTab] = useState<TabKey>("overview");
  const [filter, setFilter] = useState<"all" | "post" | "source" | "app">("all");
  const [busy, setBusy] = useState<string | null>(null);

  if (!adminRole) {
    return (
      <Screen edges={["top", "bottom"]}>
        <PageHeader title="管理中心" />
        <EmptyState
          icon="shield-outline"
          title="需要完成身份验证"
          desc="管理中心仅对管理员与审核员开放，请先完成三重校验。"
          action={<Btn title="前往验证" icon="lock-closed-outline" onPress={() => router.replace("/admin")} />}
        />
      </Screen>
    );
  }

  const isAdmin = adminRole === "admin";
  const tabs = [
    { key: "overview", label: "概览" },
    { key: "audit", label: "审核" },
    ...(isAdmin ? [{ key: "settings", label: "配置" }] : [])
  ];
  const list = filter === "all" ? pending : pending.filter((item) => item.type === filter);

  const review = async (item: AdminPendingItem, approve: boolean) => {
    const key = item.type + "-" + item.id;
    setBusy(key);
    try {
      await adminReview(item.id, item.type, approve);
      toast.show(approve ? "已通过并发布" : "已驳回该内容", approve ? "checkmark-circle" : "close-circle-outline");
    } catch (e) {
      toast.show((e as Error).message || "操作失败", "alert-circle-outline");
    } finally {
      setBusy(null);
    }
  };

  const confirmReject = (item: AdminPendingItem) => {
    Alert.alert("驳回内容", "确定驳回「" + item.title + "」吗？作者会收到审核结果通知。", [
      { text: "取消", style: "cancel" },
      { text: "驳回", style: "destructive", onPress: () => review(item, false) }
    ]);
  };

  const openWeb = () => {
    if (!server) {
      toast.show("请先在设置中填写服务器地址", "server-outline");
      return;
    }
    Linking.openURL(server.replace(/\/+$/, "") + "/admin/").catch(() => toast.show("链接打开失败", "alert-circle-outline"));
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader
        title="管理中心"
        subtitle={isAdmin ? "管理员 · 可查看全部功能" : "审核员 · 仅可查看审核内容"}
        right={
          <Pressable
            onPress={() => {
              exitAdmin();
              router.back();
            }}
            style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}
          >
            <Ionicons name="log-out-outline" size={17} color={colors.ink} />
          </Pressable>
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 36 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="shield-checkmark" size={21} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>{user.name}，欢迎回来</Text>
            <Text style={{ fontSize: 10, color: colors.faint, marginTop: 3 }}>
              {isAdmin ? "当前身份：管理员" : "当前身份：审核员"} · 会话已通过三重验证
            </Text>
          </View>
          <Avatar user={user} size={34} />
        </View>

        <View style={{ marginTop: 14 }}>
          <Segmented options={tabs} value={tab} onChange={(k) => setTab(k as TabKey)} />
        </View>

        {tab === "overview" ? (
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {(isAdmin
                ? [
                    { label: "待审核", value: adminStats.pending, icon: "time-outline" as const, tint: "#E08A2E" },
                    { label: "注册用户", value: adminStats.users, icon: "people-outline" as const, tint: "#2E8BFF" },
                    { label: "帖子", value: adminStats.posts, icon: "chatbubbles-outline" as const, tint: "#7C5CFF" },
                    { label: "源码", value: adminStats.sources, icon: "cube-outline" as const, tint: "#12A47A" }
                  ]
                : [{ label: "待审核", value: adminStats.pending, icon: "time-outline" as const, tint: "#E08A2E" }]
              ).map((item) => (
                <View key={item.label} style={{ width: "47%", flexGrow: 1, padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
                  <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: withAlpha(item.tint, 0.12), alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={item.icon} size={15} color={item.tint} />
                  </View>
                  <Text style={{ fontSize: 23, fontWeight: "700", color: colors.ink, marginTop: 10 }}>{item.value}</Text>
                  <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>{item.label}</Text>
                </View>
              ))}
            </View>

            <View style={{ marginTop: 16, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>待审核队列</Text>
                <Pressable onPress={() => setTab("audit")} style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                  <Text style={{ fontSize: 10.5, color: colors.brand }}>全部 {pending.length}</Text>
                  <Ionicons name="chevron-forward" size={12} color={colors.faint} />
                </Pressable>
              </View>
              {pending.slice(0, 2).map((item, index) => {
                const meta = TYPE_META[item.type];
                return (
                  <Pressable
                    key={item.type + item.id}
                    onPress={() => setTab("audit")}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      paddingVertical: 11,
                      marginTop: index === 0 ? 8 : 0,
                      borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                      borderTopColor: colors.line
                    }}
                  >
                    <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: withAlpha(meta.tint, 0.12), alignItems: "center", justifyContent: "center" }}>
                      <Ionicons name={meta.icon} size={14} color={meta.tint} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 12, color: colors.ink }}>{item.title}</Text>
                      <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 2 }}>{item.author.name} · {timeAgo(item.createdAt)}</Text>
                    </View>
                    <Text style={{ fontSize: 9, color: meta.tint }}>{meta.label}</Text>
                  </Pressable>
                );
              })}
              {pending.length === 0 ? <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 12 }}>没有待审核内容，辛苦啦。</Text> : null}
            </View>

            <Pressable
              onPress={openWeb}
              style={{ marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="desktop-outline" size={19} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>网页管理后台</Text>
                <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>
                  {server ? "用户、内容、横幅、卡密与站点配置" : "尚未配置服务器，当前为本地演示数据"}
                </Text>
              </View>
              <Ionicons name="open-outline" size={15} color={colors.faint} />
            </Pressable>
          </View>
        ) : tab === "audit" ? (
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: "row", gap: 6, marginBottom: 12 }}>
              {[
                { key: "all", label: "全部" },
                { key: "post", label: "帖子" },
                { key: "source", label: "源码" },
                { key: "app", label: "应用" }
              ].map((item) => {
                const active = filter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key as typeof filter)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: active ? colors.ink : colors.surface,
                      borderWidth: 1,
                      borderColor: active ? colors.ink : colors.line
                    }}
                  >
                    <Text style={{ fontSize: 10.5, color: active ? colors.bg : colors.sub, fontWeight: active ? "600" : "400" }}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {list.length ? (
              <View style={{ gap: 10 }}>
                {list.map((item) => {
                  const meta = TYPE_META[item.type];
                  const key = item.type + "-" + item.id;
                  return (
                    <View key={key} style={{ padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: withAlpha(meta.tint, 0.12) }}>
                          <Text style={{ fontSize: 8.5, color: meta.tint, fontWeight: "600" }}>{meta.label}</Text>
                        </View>
                        <Text style={{ flex: 1, fontSize: 12.5, fontWeight: "600", color: colors.ink }} numberOfLines={1}>{item.title}</Text>
                        <Text style={{ fontSize: 9, color: colors.faint }}>{timeAgo(item.createdAt)}</Text>
                      </View>
                      <Text style={{ fontSize: 10.5, lineHeight: 17, color: colors.sub, marginTop: 8 }} numberOfLines={3}>{item.excerpt}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
                        <Avatar user={item.author} size={20} />
                        <Text style={{ fontSize: 9.5, color: colors.faint }}>{item.author.name} · UID {item.author.uid}</Text>
                      </View>
                      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                        <Pressable
                          onPress={() => review(item, true)}
                          disabled={busy === key}
                          style={{ flex: 1, height: 34, borderRadius: 10, backgroundColor: colors.successSoft, alignItems: "center", justifyContent: "center" }}
                        >
                          <Text style={{ fontSize: 11, color: colors.success, fontWeight: "600" }}>{busy === key ? "处理中…" : "通过"}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => confirmReject(item)}
                          disabled={busy === key}
                          style={{ flex: 1, height: 34, borderRadius: 10, backgroundColor: colors.dangerSoft, alignItems: "center", justifyContent: "center" }}
                        >
                          <Text style={{ fontSize: 11, color: colors.danger, fontWeight: "600" }}>驳回</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => toast.show(item.excerpt, "document-text-outline")}
                          style={{ width: 38, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}
                        >
                          <Ionicons name="eye-outline" size={14} color={colors.sub} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyState icon="checkmark-done-outline" title="审核队列已清空" desc="所有内容都已处理完毕，辛苦啦。" />
            )}

            {!isAdmin ? (
              <Text style={{ fontSize: 9.5, color: colors.faint, textAlign: "center", marginTop: 16 }}>
                审核员仅可查看与处理审核内容，无法访问站点配置。
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={{ marginTop: 14 }}>
            <View style={{ padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>站点配置</Text>
              <Text style={{ fontSize: 10.5, lineHeight: 17, color: colors.sub, marginTop: 6 }}>
                首页横幅、快捷按钮、用户身份、卡密、会员权益等完整配置在网页端 gly 后台完成，修改会实时同步到 App。
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: online ? colors.success : colors.warning }} />
                <Text style={{ fontSize: 9.5, color: colors.faint }}>{online ? "已连接服务器" : "当前为本地演示数据"}</Text>
              </View>
              {server ? <Text numberOfLines={1} style={{ fontSize: 9.5, color: colors.faint, marginTop: 4 }}>{server}</Text> : null}
              <Btn title="打开网页后台" icon="open-outline" onPress={openWeb} full style={{ marginTop: 14 }} />
            </View>

            <View style={{ marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink }}>当前站点</Text>
              <View style={{ marginTop: 10, gap: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 10.5, color: colors.faint }}>站点名称</Text>
                  <Text style={{ fontSize: 10.5, color: colors.ink }}>{home.config.name}</Text>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 10.5, color: colors.faint }}>首页横幅</Text>
                  <Text style={{ fontSize: 10.5, color: colors.ink }}>{home.config.bannerVisible ? "展示中" : "已隐藏"} · {home.config.bannerInterval}s</Text>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 10.5, color: colors.faint }}>管理身份</Text>
                  <Text style={{ fontSize: 10.5, color: colors.gold }}>{isAdmin ? "管理员" : "审核员"}</Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => {
                exitAdmin();
                router.back();
              }}
              style={{ marginTop: 14, height: 46, borderRadius: 14, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}
            >
              <Text style={{ fontSize: 12.5, color: colors.danger }}>退出管理中心</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
