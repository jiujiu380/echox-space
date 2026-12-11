import type {
  AdminPendingItem,
  AdminStats,
  AppItem,
  Banner,
  Board,
  CheckinInfo,
  Comment,
  DownloadRecord,
  HistoryItem,
  InviteInfo,
  MessageGroup,
  NotificationItem,
  Post,
  QuickButton,
  RankEntry,
  RankType,
  RedeemRecord,
  SiteConfig,
  Source,
  UploadStats,
  User,
  VipInfo,
  WalletInfo
} from "./types";

export type BootstrapData = {
  banners?: Banner[];
  boards?: Board[];
  quickButtons?: QuickButton[];
  posts?: Post[];
  config?: SiteConfig;
  sources?: Source[];
  apps?: AppItem[];
  messages?: MessageGroup[];
  notifications?: NotificationItem[];
  user?: User;
  vip?: VipInfo;
  wallet?: WalletInfo;
  checkin?: CheckinInfo;
  invite?: InviteInfo;
  uploads?: UploadStats;
  downloads?: DownloadRecord[];
  pending?: AdminPendingItem[];
  adminStats?: AdminStats | null;
  redeemRecords?: RedeemRecord[];
};

type Envelope<T> = { code: number; msg?: string; data?: T };

let serverUrl = "";
let authToken = "";
let adminToken = "";

export function normalizeServerUrl(input: string): string {
  let value = input.trim();
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;
  value = value.replace(/\/+$/, "");
  value = value.replace(/\/api(?:\/index\.php)?$/i, "");
  return value;
}

export function configure(server: string, token: string) {
  serverUrl = normalizeServerUrl(server);
  authToken = token;
}

export function setAdminToken(token: string) {
  adminToken = token;
}

export function getApiBase(): string {
  return serverUrl;
}

export function apiReady(): boolean {
  return serverUrl.length > 0;
}

async function request<T>(
  action: string,
  options?: {
    method?: "GET" | "POST";
    body?: Record<string, unknown>;
    query?: Record<string, string | number | undefined>;
  }
): Promise<T> {
  if (!serverUrl) throw new Error("OFFLINE");
  const params = new URLSearchParams();
  params.set("action", action);
  if (options?.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined) params.set(k, String(v));
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let res: Response;
    try {
      res = await fetch(serverUrl + "/api/index.php?" + params.toString(), {
        method: options?.method ?? "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: "Bearer " + authToken } : {}),
          ...(adminToken ? { "X-Admin-Token": adminToken } : {})
        },
        body: options?.method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
        signal: controller.signal
      });
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        throw new Error("连接超时，请检查域名、端口或服务器响应速度");
      }
      throw new Error("网络请求失败：请检查域名、端口和 HTTPS 证书；如果服务器是 HTTP，请写完整的 http:// 地址并安装 v1.4+");
    }
    if (!res.ok) throw new Error("接口返回 HTTP " + res.status + "，请确认地址指向 gly 目录");
    const text = await res.text();
    if (/^\s*<!doctype|^\s*<html/i.test(text) || /install\.php/i.test(res.url)) {
      throw new Error("后台尚未安装或地址错误，请先访问 gly/install.php 完成安装");
    }
    let json: Envelope<T>;
    try {
      json = JSON.parse(text) as Envelope<T>;
    } catch {
      throw new Error("接口返回的不是 JSON，请检查服务器地址与伪静态配置");
    }
    if (json.code !== 0) throw new Error(json.msg || "请求失败");
    return json.data as T;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  bootstrap: () => request<BootstrapData>("bootstrap"),
  logout: () => request<{ ok: boolean }>("logout", { method: "POST" }),
  createPost: (payload: { content: string; boardId: number; images: string[] }) =>
    request<{ ok: boolean; id: number }>("createPost", { method: "POST", body: payload }),
  createSource: (payload: {
    title: string;
    description: string;
    version: string;
    size: string;
    tags: string;
    cover: string;
    screenshots: string[];
    downloadUrl: string;
  }) => request<{ ok: boolean; id: number }>("createSource", { method: "POST", body: payload }),
  createApp: (payload: {
    name: string;
    category: string;
    version: string;
    size: string;
    description: string;
    icon: string;
    screenshots: string[];
    downloadUrl: string;
  }) => request<{ ok: boolean; id: number }>("createApp", { method: "POST", body: payload }),
  login: (account: string, password: string) =>
    request<{ token: string; user: User }>("login", { method: "POST", body: { account, password } }),
  register: (payload: { account: string; password: string; nickname: string; code?: string }) =>
    request<{ token: string; user: User }>("register", { method: "POST", body: payload }),
  sendCode: (email: string, purpose: string) =>
    request<{ ok: boolean; debugCode?: string }>("sendCode", { method: "POST", body: { email, purpose } }),
  captcha: (purpose: string) => request<{ token: string; image: string }>("captcha", { query: { purpose } }),
  adminVerify: (payload: { key: string; emailCode: string; captchaToken: string; captcha: string }) =>
    request<{ ok: boolean; role: string; adminToken: string }>("adminVerify", { method: "POST", body: payload }),
  adminReview: (payload: { id: number; type: string; approve: boolean; reason?: string }) =>
    request<{ ok: boolean }>("adminReview", { method: "POST", body: payload }),
  likePost: (id: number) =>
    request<{ liked: boolean; likes: number }>("likePost", { method: "POST", body: { id } }),
  addComment: (id: number, content: string) =>
    request<{ comment: Comment }>("addComment", { method: "POST", body: { id, content } }),
  postDetail: (id: number) => request<{ post: Post; comments: Comment[] }>("post", { query: { id } }),
  sourceDetail: (id: number) => request<{ source: Source }>("source", { query: { id } }),
  appDetail: (id: number) => request<{ app: AppItem }>("app", { query: { id } }),
  download: (id: number, type: string) =>
    request<{ url: string }>("download", { method: "POST", body: { id, type } }),
  checkin: () => request<{ reward: number; streak: number; coins: number }>("checkin", { method: "POST" }),
  redeem: (code: string) =>
    request<{ reward: string; coins: number; proof: string }>("redeem", { method: "POST", body: { code } }),
  updateProfile: (payload: { nickname?: string; bio?: string; phone?: string; avatar?: string }) =>
    request<{ user: User }>("updateProfile", { method: "POST", body: payload }),
  ranking: (type: RankType) => request<RankEntry[]>("ranking", { query: { type } }),
  notifications: (kind: string) => request<NotificationItem[]>("notifications", { query: { kind } }),
  markRead: (kind: string) => request<{ ok: boolean }>("markRead", { method: "POST", body: { kind } }),
  vipOrder: (planId: number) =>
    request<{ ok: boolean; payUrl?: string }>("vipOrder", { method: "POST", body: { planId } }),
  history: () => request<HistoryItem[]>("history"),
  addHistory: (type: string, itemId: number, title: string) =>
    request<{ ok: boolean }>("addHistory", { method: "POST", body: { type, itemId, title } }),
  withdraw: (amount: number, channel: string) =>
    request<{ ok: boolean }>("withdraw", { method: "POST", body: { amount, channel } })
};
