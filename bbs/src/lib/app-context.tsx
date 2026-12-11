import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { api, configure, normalizeServerUrl, setAdminToken } from "./api";
import type { BootstrapData } from "./api";
import {
  adminPending as demoPending,
  apps as demoApps,
  boards as demoBoards,
  checkinInfo as demoCheckin,
  comments as demoComments,
  downloads as demoDownloads,
  homeData,
  inviteInfo as demoInvite,
  me,
  messageGroups as demoMessages,
  notifications as demoNotifications,
  redeemRecords as demoRedeem,
  sources as demoSources,
  uploadStats as demoUploads,
  vipInfo as demoVip,
  walletInfo as demoWallet
} from "./demo";
import type {
  AdminPendingItem,
  AdminStats,
  AppItem,
  Board,
  CheckinInfo,
  Comment,
  DownloadRecord,
  HomeData,
  InviteInfo,
  MessageGroup,
  MessageKind,
  NotificationItem,
  Post,
  RankType,
  RedeemRecord,
  SiteConfig,
  Source,
  UploadStats,
  User,
  VipInfo,
  WalletInfo
} from "./types";

const SERVER_KEY = "echox.server.v1";
const TOKEN_KEY = "echox.token.v1";
const PROFILE_KEY = "echox.profile.v1";

type AppStateShape = {
  ready: boolean;
  signedIn: boolean;
  online: boolean;
  lastError: string;
  server: string;
  user: User;
  home: HomeData;
  boards: Board[];
  sources: Source[];
  apps: AppItem[];
  messages: MessageGroup[];
  notifications: NotificationItem[];
  vip: VipInfo;
  wallet: WalletInfo;
  checkin: CheckinInfo;
  invite: InviteInfo;
  uploads: UploadStats;
  downloads: DownloadRecord[];
  pending: AdminPendingItem[];
  adminStats: AdminStats;
  comments: Comment[];
  redeemRecords: RedeemRecord[];
  adminRole: string | null;
};

type RedeemResult = { ok: boolean; message: string; reward?: string; proof?: string };

type AppValue = AppStateShape & {
  refresh: () => Promise<void>;
  setServer: (url: string) => Promise<boolean>;
  signIn: (account: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  toggleLike: (postId: number) => void;
  addComment: (postId: number, content: string) => Promise<void>;
  markRead: (kind: MessageKind) => void;
  checkinNow: () => Promise<number>;
  redeem: (code: string) => Promise<RedeemResult>;
  adminVerify: (payload: { key: string; emailCode: string; captchaToken: string; captcha: string }) => Promise<{ role: string }>;
  adminReview: (id: number, type: string, approve: boolean) => Promise<void>;
  recordDownload: (record: { type: "source" | "app"; itemId: number; title: string; cover?: number | string }) => void;
  updateProfile: (patch: { name?: string; bio?: string; phone?: string; avatar?: string }) => Promise<void>;
  exitAdmin: () => void;
  setHomeConfig: (config: SiteConfig) => void;
};

const Ctx = createContext<AppValue | null>(null);

const DEFAULT_SERVER = String(Constants.expoConfig?.extra?.apiBase ?? "").trim();

const initial: AppStateShape = {
  ready: false,
  signedIn: true,
  online: false,
  lastError: "",
  server: normalizeServerUrl(DEFAULT_SERVER),
  user: me,
  home: homeData,
  boards: demoBoards,
  sources: demoSources,
  apps: demoApps,
  messages: demoMessages,
  notifications: demoNotifications,
  vip: demoVip,
  wallet: demoWallet,
  checkin: demoCheckin,
  invite: demoInvite,
  uploads: demoUploads,
  downloads: demoDownloads,
  pending: demoPending,
  adminStats: { users: 8, posts: 8, sources: 6, apps: 6, downloads: 5, pending: demoPending.length },
  comments: demoComments,
  redeemRecords: demoRedeem,
  adminRole: null
};

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStateShape>(initial);
  const ref = useRef(state);
  ref.current = state;
  const lastSync = useRef(0);

  const apply = useCallback((data: BootstrapData) => {
    setState((s) => ({
      ...s,
      online: true,
      lastError: "",
      user: data.user ?? s.user,
      home: {
        banners: data.banners ?? s.home.banners,
        quickButtons: data.quickButtons ?? s.home.quickButtons,
        posts: data.posts ?? s.home.posts,
        config: data.config ?? s.home.config
      },
      boards: data.boards ?? s.boards,
      sources: data.sources ?? s.sources,
      apps: data.apps ?? s.apps,
      messages: data.messages ?? s.messages,
      notifications: data.notifications ?? s.notifications,
      vip: data.vip ?? s.vip,
      wallet: data.wallet ?? s.wallet,
      checkin: data.checkin ?? s.checkin,
      invite: data.invite ?? s.invite,
      uploads: data.uploads ?? s.uploads,
      downloads: data.downloads ?? s.downloads,
      pending: data.pending ?? s.pending,
      adminStats: data.adminStats ?? s.adminStats,
      redeemRecords: data.redeemRecords ?? s.redeemRecords,
      signedIn: Boolean(data.user)
    }));
  }, []);

  const load = useCallback(
    async (server: string) => {
      if (!server) return;
      try {
        const data = await api.bootstrap();
        apply(data);
        lastSync.current = Date.now();
      } catch (error) {
        setState((s) => ({ ...s, online: false, lastError: (error as Error).message || "连接失败" }));
      }
    },
    [apply]
  );

  const refresh = useCallback(async () => {
    if (!ref.current.server) {
      await wait(650);
      return;
    }
    await load(ref.current.server);
  }, [load]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pairs = await AsyncStorage.multiGet([SERVER_KEY, TOKEN_KEY, PROFILE_KEY]);
        if (!alive) return;
        const storedServer = (pairs[0][1] ?? "").trim();
        const token = pairs[1][1] ?? "";
        let storedProfile: User | null = null;
        try {
          storedProfile = pairs[2][1] ? (JSON.parse(pairs[2][1]) as User) : null;
        } catch {
          storedProfile = null;
        }
        const server = normalizeServerUrl(storedServer || DEFAULT_SERVER);
        configure(server, token);
        setState((s) => ({ ...s, server, ready: true, signedIn: s.signedIn, user: storedProfile ?? s.user }));
        if (server) {
          lastSync.current = Date.now();
          await load(server);
        }
      } catch {
        if (alive) setState((s) => ({ ...s, ready: true }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [load]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") return;
      if (!ref.current.server) return;
      if (Date.now() - lastSync.current < 60000) return;
      void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const setServer = useCallback(
    async (url: string) => {
      const clean = normalizeServerUrl(url);
      await AsyncStorage.setItem(SERVER_KEY, clean);
      await AsyncStorage.removeItem(TOKEN_KEY);
      configure(clean, "");
      setState((s) => ({ ...s, server: clean, online: false, signedIn: true, lastError: "" }));
      if (!clean) return false;
      try {
        const data = await api.bootstrap();
        apply(data);
        lastSync.current = Date.now();
        return true;
      } catch (error) {
        setState((s) => ({ ...s, online: false, lastError: (error as Error).message || "连接失败" }));
        return false;
      }
    },
    [apply]
  );

  const signIn = useCallback(
    async (account: string, password: string) => {
      if (!account.trim()) throw new Error("请输入邮箱或用户名");
      if (!password.trim()) throw new Error("请输入密码");
      if (!ref.current.server) {
        await wait(500);
        setState((s) => ({ ...s, user: me, signedIn: true }));
        return;
      }
      const res = await api.login(account.trim(), password);
      await AsyncStorage.setItem(TOKEN_KEY, res.token);
      configure(ref.current.server, res.token);
      setState((s) => ({ ...s, user: res.user, signedIn: true }));
      await load(ref.current.server);
    },
    [load]
  );

  const signOut = useCallback(async () => {
    if (ref.current.online) {
      api.logout().catch(() => {});
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    configure(ref.current.server, "");
    setAdminToken("");
    setState((s) => ({ ...s, signedIn: false, adminRole: null }));
  }, []);

  const toggleLike = useCallback(
    (postId: number) => {
      const target = ref.current.home.posts.find((p) => p.id === postId);
      if (!target) return;
      const nextLiked = !target.liked;
      setState((s) => ({
        ...s,
        home: {
          ...s.home,
          posts: s.home.posts.map((p) =>
            p.id === postId ? { ...p, liked: nextLiked, likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)) } : p
          )
        }
      }));
      if (ref.current.online) {
        api.likePost(postId).catch(() => {});
      }
    },
    []
  );

  const addComment = useCallback(
    async (postId: number, content: string) => {
      const text = content.trim();
      if (!text) return;
      const local: Comment = {
        id: Date.now(),
        postId,
        author: ref.current.user,
        content: text,
        createdAt: new Date().toISOString(),
        ipProvince: "本机",
        likes: 0
      };
      setState((s) => ({
        ...s,
        comments: [...s.comments, local],
        home: {
          ...s.home,
          posts: s.home.posts.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p))
        }
      }));
      if (ref.current.online) {
        try {
          const res = await api.addComment(postId, text);
          setState((s) => ({
            ...s,
            comments: s.comments.map((c) => (c.id === local.id ? res.comment : c))
          }));
        } catch {
          // keep the optimistic comment
        }
      }
    },
    []
  );

  const markRead = useCallback((kind: MessageKind) => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.kind === kind ? { ...n, read: true } : n)),
      messages: s.messages.map((m) => (m.kind === kind ? { ...m, unread: 0 } : m))
    }));
    if (ref.current.online) {
      api.markRead(kind).catch(() => {});
    }
  }, []);

  const checkinNow = useCallback(async () => {
    if (ref.current.checkin.todayChecked) return 0;
    if (ref.current.online) {
      try {
        const res = await api.checkin();
        setState((s) => ({
          ...s,
          user: { ...s.user, coins: res.coins },
          wallet: { ...s.wallet, balance: res.coins },
          checkin: {
            ...s.checkin,
            todayChecked: true,
            streak: res.streak,
            totalCoins: res.coins,
            monthCount: s.checkin.monthCount + 1,
            days: s.checkin.days.map((d, i) => (i === s.checkin.days.length - 1 ? { ...d, done: true } : d))
          }
        }));
        return res.reward;
      } catch {
        // fall through to local behaviour
      }
    }
    const reward = ref.current.checkin.todayReward;
    await wait(420);
    setState((s) => ({
      ...s,
      user: { ...s.user, coins: s.user.coins + reward },
      wallet: {
        ...s.wallet,
        balance: s.wallet.balance + reward,
        logs: [
          { id: Date.now(), title: "签到奖励", amount: reward, createdAt: new Date().toISOString(), type: "earn" },
          ...s.wallet.logs
        ]
      },
      checkin: {
        ...s.checkin,
        todayChecked: true,
        streak: s.checkin.streak + 1,
        totalCoins: s.checkin.totalCoins + reward,
        monthCount: s.checkin.monthCount + 1,
        days: s.checkin.days.map((d, i) => (i === s.checkin.days.length - 1 ? { ...d, done: true } : d))
      }
    }));
    return reward;
  }, []);

  const redeem = useCallback(async (code: string): Promise<RedeemResult> => {
    const clean = code.trim().toUpperCase();
    if (!clean) return { ok: false, message: "请输入兑换码" };
    if (ref.current.online) {
      try {
        const res = await api.redeem(clean);
        setState((s) => ({
          ...s,
          user: { ...s.user, coins: res.coins },
          wallet: {
            ...s.wallet,
            balance: res.coins,
            logs: [
              { id: Date.now(), title: "卡密兑换", amount: res.coins - s.user.coins, createdAt: new Date().toISOString(), type: "earn" },
              ...s.wallet.logs
            ]
          }
        }));
        return { ok: true, message: "兑换成功：" + res.reward, reward: res.reward, proof: res.proof };
      } catch (e) {
        return { ok: false, message: (e as Error).message || "兑换失败" };
      }
    }
    await wait(650);
    if (!/^ECHOXKM\d{8}$/.test(clean)) {
      return { ok: false, message: "兑换码格式不正确，应为 ECHOXKM + 8 位数字" };
    }
    if (ref.current.redeemRecords.some((r) => r.code === clean)) {
      return { ok: false, message: "该兑换码已被使用" };
    }
    const proof = "ECHOXKM" + String(Math.floor(10000000 + Math.random() * 89999999));
    const reward = "回声币 × 500";
    setState((s) => ({
      ...s,
      user: { ...s.user, coins: s.user.coins + 500 },
      wallet: {
        ...s.wallet,
        balance: s.wallet.balance + 500,
        logs: [
          { id: Date.now(), title: "卡密兑换", amount: 500, createdAt: new Date().toISOString(), type: "earn" },
          ...s.wallet.logs
        ]
      },
      redeemRecords: [
        { id: Date.now(), code: clean, proof, reward, createdAt: new Date().toISOString(), user: s.user.name },
        ...s.redeemRecords
      ]
    }));
    return { ok: true, message: "兑换成功：" + reward, reward, proof };
  }, []);

  const adminVerify = useCallback(
    async (payload: { key: string; emailCode: string; captchaToken: string; captcha: string }) => {
      if (ref.current.online) {
        const res = await api.adminVerify(payload);
        setAdminToken(res.adminToken);
        setState((s) => ({ ...s, adminRole: res.role }));
        return { role: res.role };
      }
      await wait(700);
      if (payload.key.trim() !== "ECHOX2026") throw new Error("管理密钥不正确");
      if (payload.emailCode.trim() !== "888888") throw new Error("邮箱验证码不正确");
      setState((s) => ({ ...s, adminRole: "admin" }));
      return { role: "admin" };
    },
    []
  );

  const adminReview = useCallback(async (id: number, type: string, approve: boolean) => {
    setState((s) => ({
      ...s,
      pending: s.pending.filter((p) => !(p.id === id && p.type === type)),
      adminStats: { ...s.adminStats, pending: Math.max(0, s.adminStats.pending - 1) }
    }));
    if (ref.current.online) {
      await api.adminReview({ id, type, approve });
    }
  }, []);

  const updateProfile = useCallback(async (patch: { name?: string; bio?: string; phone?: string; avatar?: string }) => {
    if (ref.current.online) {
      const res = await api.updateProfile({
        nickname: patch.name,
        bio: patch.bio,
        phone: patch.phone,
        avatar: patch.avatar
      });
      setState((s) => ({ ...s, user: res.user }));
      return;
    }
    await wait(400);
    const nextUser = {
      ...ref.current.user,
      name: patch.name ?? ref.current.user.name,
      bio: patch.bio ?? ref.current.user.bio,
      phone: patch.phone ?? ref.current.user.phone,
      avatar: patch.avatar ?? ref.current.user.avatar
    };
    setState((s) => ({ ...s, user: nextUser }));
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(nextUser)).catch(() => {});
  }, []);

  const recordDownload = useCallback((record: { type: "source" | "app"; itemId: number; title: string; cover?: number | string }) => {
    setState((s) => ({
      ...s,
      downloads: [
        { id: Date.now(), type: record.type, itemId: record.itemId, title: record.title, cover: record.cover, createdAt: new Date().toISOString() },
        ...s.downloads.filter((d) => !(d.type === record.type && d.itemId === record.itemId))
      ]
    }));
  }, []);

  const exitAdmin = useCallback(() => {
    setAdminToken("");
    setState((s) => ({ ...s, adminRole: null }));
  }, []);

  const setHomeConfig = useCallback((config: SiteConfig) => {
    setState((s) => ({ ...s, home: { ...s.home, config } }));
  }, []);

  const value = useMemo<AppValue>(
    () => ({
      ...state,
      refresh,
      setServer,
      signIn,
      signOut,
      toggleLike,
      addComment,
      markRead,
      checkinNow,
      redeem,
      adminVerify,
      adminReview,
      recordDownload,
      updateProfile,
      exitAdmin,
      setHomeConfig
    }),
    [state, refresh, setServer, signIn, signOut, toggleLike, addComment, markRead, checkinNow, redeem, adminVerify, adminReview, recordDownload, updateProfile, exitAdmin, setHomeConfig]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
