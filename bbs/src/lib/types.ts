export type Img = string | number;

export type Role = "admin" | "reviewer" | "vip" | "user";

export type User = {
  id: number;
  uid: string;
  name: string;
  avatar?: Img;
  level: number;
  role: Role;
  title?: string;
  vipUntil?: string;
  coins: number;
  joinedAt: string;
  bio?: string;
  email?: string;
  phone?: string;
  inviteCode?: string;
};

export type Board = { id: number; name: string };

export type Post = {
  id: number;
  content: string;
  images: Img[];
  createdAt: string;
  ipProvince: string;
  views: number;
  commentCount: number;
  likes: number;
  liked?: boolean;
  board: Board;
  author: User;
};

export type Banner = {
  id: number;
  image: Img;
  title?: string;
  subtitle?: string;
  link?: string;
  showText: boolean;
};

export type QuickButton = {
  id: number;
  label: string;
  icon: string;
  link?: string;
  size?: number;
  tint?: string;
};

export type Source = {
  id: number;
  title: string;
  cover: Img;
  coverAspect: number;
  author: User;
  createdAt: string;
  ipProvince: string;
  downloads: number;
  description: string;
  version: string;
  size: string;
  tags: string[];
  screenshots: Img[];
  downloadUrl?: string;
  status?: "published" | "pending" | "removed";
};

export type AppItem = {
  id: number;
  name: string;
  icon?: Img;
  color: string;
  author?: User;
  category: string;
  version: string;
  size: string;
  downloads: number;
  rating: number;
  description: string;
  screenshots: Img[];
  downloadUrl?: string;
};

export type MessageKind = "notice" | "interact" | "system" | "audit" | "dm";

export type NotificationItem = {
  id: number;
  kind: MessageKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  from?: User;
  link?: string;
};

export type MessageGroup = {
  kind: MessageKind;
  title: string;
  hint: string;
  icon: string;
  tint: string;
  unread: number;
  preview: string;
  updatedAt: string;
};

export type Comment = {
  id: number;
  postId: number;
  author: User;
  content: string;
  createdAt: string;
  ipProvince: string;
  likes: number;
  replyTo?: string;
};

export type CheckinDay = { date: string; label: string; done: boolean; reward: number };

export type CheckinInfo = {
  streak: number;
  todayChecked: boolean;
  todayReward: number;
  totalCoins: number;
  monthCount: number;
  days: CheckinDay[];
  rules: string[];
};

export type VipPlan = {
  id: number;
  name: string;
  price: number;
  origin?: number;
  days: number;
  badge?: string;
  popular?: boolean;
};

export type VipInfo = {
  active: boolean;
  until?: string;
  plans: VipPlan[];
  benefits: { title: string; desc: string; free: string; vip: string }[];
};

export type CoinLog = {
  id: number;
  title: string;
  amount: number;
  createdAt: string;
  type: "earn" | "spend" | "withdraw" | "lottery";
};

export type WalletInfo = { balance: number; logs: CoinLog[]; withdrawable: number };

export type RedeemRecord = {
  id: number;
  code: string;
  proof: string;
  reward: string;
  createdAt: string;
  user: string;
};

export type RankType = "source" | "post" | "level" | "coin";

export type RankEntry = {
  rank: number;
  user: User;
  value: number;
  unit: string;
};

export type DownloadRecord = {
  id: number;
  type: "source" | "app";
  itemId: number;
  title: string;
  createdAt: string;
  removed?: boolean;
  downloadUrl?: string;
  cover?: Img;
};

export type InviteInfo = {
  code: string;
  link: string;
  total: number;
  coins: number;
  rules: string[];
  invited: { user: User; joinedAt: string; reward: number }[];
};

export type UploadStats = { sources: number; apps: number; posts: number };

export type AdminStats = {
  users: number;
  posts: number;
  sources: number;
  apps: number;
  downloads: number;
  pending: number;
};

export type AdminPendingItem = {
  id: number;
  type: "post" | "source" | "app";
  title: string;
  author: User;
  createdAt: string;
  excerpt: string;
};

export type SiteConfig = {
  name: string;
  slogan: string;
  bannerVisible: boolean;
  bannerInterval: number;
  quickTextSize: number;
  vipPrice: string;
  customerService: string;
  serviceLink?: string;
  redeemTips: string[];
};

export type HomeData = {
  banners: Banner[];
  quickButtons: QuickButton[];
  posts: Post[];
  config: SiteConfig;
};

export type HistoryItem = {
  id: number;
  type: "post" | "source" | "app";
  itemId: number;
  title: string;
  createdAt: string;
};
