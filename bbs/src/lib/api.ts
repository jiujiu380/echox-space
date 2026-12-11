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

export function configure(server: string, token: string) {
  serverUrl = server.trim().replace(/\/+$/, "");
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
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(serverUrl + "/api/index.php?" + params.toString(), {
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
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    let json: Envelope<T>;
    try {
      json = JSON.parse(text) as Envelope<T>;
    } catch {
      throw new Error("接口返回格式不正确");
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
