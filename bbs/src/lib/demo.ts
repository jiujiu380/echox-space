import type {
  AdminPendingItem,
  AppItem,
  Banner,
  CheckinInfo,
  Comment,
  DownloadRecord,
  HomeData,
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

const banner1 = require("../../assets/banner-1.png");
const banner2 = require("../../assets/banner-2.png");
const banner3 = require("../../assets/banner-3.png");
const cover1 = require("../../assets/cover-1.png");
const cover2 = require("../../assets/cover-2.png");
const cover3 = require("../../assets/cover-3.png");
const cover4 = require("../../assets/cover-4.png");
const cover5 = require("../../assets/cover-5.png");
const cover6 = require("../../assets/cover-6.png");

export const covers = [cover1, cover2, cover3, cover4, cover5, cover6];

const mins = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const dayAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const users: User[] = [
  {
    id: 1024,
    uid: "100024",
    name: "江回声",
    level: 8,
    role: "vip",
    title: "权益用户",
    vipUntil: "2027-03-18",
    coins: 2860,
    joinedAt: "2025-11-18",
    bio: "把想法做成回声。",
    email: "hello@echox.space",
    phone: "138 0013 8000",
    inviteCode: "ECHO8K2M"
  },
  { id: 1025, uid: "100025", name: "陈墨", level: 6, role: "user", coins: 940, joinedAt: "2025-12-02", bio: "写点小工具，偶尔写诗。" },
  { id: 1026, uid: "100026", name: "阿澈", level: 4, role: "user", coins: 320, joinedAt: "2026-02-11", bio: "交互设计师，热爱夜间模式。" },
  { id: 1027, uid: "100027", name: "林间", level: 7, role: "vip", vipUntil: "2026-12-30", coins: 1680, joinedAt: "2025-09-05", bio: "影像与文字。" },
  { id: 1028, uid: "100028", name: "十七", level: 3, role: "user", coins: 180, joinedAt: "2026-06-20", bio: "正在学 Expo。" },
  { id: 1029, uid: "100029", name: "老白", level: 9, role: "admin", title: "管理员", coins: 5200, joinedAt: "2025-06-01", bio: "回声空间维护者。" },
  { id: 1030, uid: "100030", name: "橙子", level: 5, role: "user", coins: 760, joinedAt: "2026-01-14", bio: "拍照片，也拍生活的马屁。" },
  { id: 1031, uid: "100031", name: "小鹿", level: 2, role: "user", coins: 96, joinedAt: "2026-10-28", bio: "新来的，请多关照。" }
];

export const me = users[0];

export const boards = [
  { id: 1, name: "回声广场" },
  { id: 2, name: "设计随笔" },
  { id: 3, name: "源码空间" },
  { id: 4, name: "产品反馈" },
  { id: 5, name: "生活切片" }
];

export const banners: Banner[] = [
  {
    id: 1,
    image: banner1,
    title: "让每一次表达，都有回响",
    subtitle: "回声空间 3.0 · 新的广场，新的相遇",
    link: "https://echox.space/announcement",
    showText: true
  },
  {
    id: 2,
    image: banner2,
    title: "源码空间开放投稿",
    subtitle: "分享你的作品，被更多人看见",
    link: "https://echox.space/sources",
    showText: true
  },
  {
    id: 3,
    image: banner3,
    title: "年度会员 39.9 元",
    subtitle: "解锁专属配色与完整权益",
    link: "https://echox.space/vip",
    showText: true
  }
];

export const quickButtons: QuickButton[] = [
  { id: 1, label: "回声空间", icon: "radio", link: "https://echox.space/about", size: 12, tint: "#2E8BFF" },
  { id: 2, label: "源码空间", icon: "cube", link: "/resources", size: 12, tint: "#7C5CFF" },
  { id: 3, label: "应用市场", icon: "grid", link: "/resources?tab=apps", size: 12, tint: "#12A47A" },
  { id: 4, label: "每日签到", icon: "calendar", link: "/checkin", size: 12, tint: "#E08A2E" }
];

export const posts: Post[] = [
  {
    id: 101,
    content:
      "做了三年产品设计，越来越觉得好的界面不是堆出来的。\n\n这次给「回声空间」重做了信息层级：把品牌蓝收回到真正需要被看见的地方，让留白承担节奏。夜间模式不是把白色翻成黑色，而是重新配一遍光。\n\n附上三张过程稿，欢迎拍砖。",
    images: [cover4, cover2, cover6],
    createdAt: mins(38),
    ipProvince: "广东",
    views: 1284,
    commentCount: 46,
    likes: 132,
    board: boards[1],
    author: users[0]
  },
  {
    id: 102,
    content:
      "开源了一个很轻的论坛内核：单文件路由、PDO 预处理、没有框架依赖。后台和 API 分开放，适合丢在任意虚拟主机上跑。\n\n这周补完卡密和审核流，文档还在写。",
    images: [cover5, cover1, cover3],
    createdAt: mins(186),
    ipProvince: "浙江",
    views: 862,
    commentCount: 28,
    likes: 97,
    board: boards[2],
    author: users[1]
  },
  {
    id: 103,
    content:
      "把夜间模式的蓝重新调了一遍，原来那个蓝在 OLED 上有点发灰。现在用 #4D9CFF 做强调色，背景压到 #060A11，层级靠 1px 的冷灰线而不是阴影。\n\n另外把底部导航做成了悬浮胶囊，单手够得着，也不会挡住最后一条内容。细节见评论区。",
    images: [],
    createdAt: mins(420),
    ipProvince: "上海",
    views: 534,
    commentCount: 19,
    likes: 64,
    board: boards[4],
    author: users[2]
  },
  {
    id: 104,
    content:
      "周末把旧照片重新扫了一遍。光线好的时候，颜色会自己讲故事。\n\n最近在试着少修图，多等一会儿光。",
    images: [cover4, cover2, cover6],
    createdAt: mins(780),
    ipProvince: "四川",
    views: 991,
    commentCount: 33,
    likes: 210,
    board: boards[4],
    author: users[3]
  },
  {
    id: 105,
    content:
      "求一个 Expo SDK 58 下比较完整的推送示例，最好包含 Android 13 的通知权限申请和 cold start 的跳转。文档看得有点散，想少踩点坑。",
    images: [],
    createdAt: mins(1500),
    ipProvince: "北京",
    views: 318,
    commentCount: 12,
    likes: 21,
    board: boards[0],
    author: users[4]
  },
  {
    id: 106,
    content:
      "独立开发的第 400 天。收入还没覆盖服务器，但每天醒来有事想做，这件事本身已经很奢侈。\n\n给同样在路上的人：先把一个很小的问题解决好，再谈增长。",
    images: [cover3],
    createdAt: mins(2200),
    ipProvince: "江苏",
    views: 2043,
    commentCount: 88,
    likes: 402,
    board: boards[0],
    author: users[5]
  },
  {
    id: 107,
    content:
      "给应用市场画了一套新的分类图标，统一了圆角和光学尺寸。颜色用的是品牌蓝的三个明度台阶，小尺寸下也能分得清。",
    images: [cover6, cover1, cover5],
    createdAt: mins(3000),
    ipProvince: "湖北",
    views: 604,
    commentCount: 15,
    likes: 73,
    board: boards[1],
    author: users[6]
  },
  {
    id: 108,
    content:
      "新人报道。很喜欢这里的氛围，准备先从分享自己的读书笔记开始。请多指教。",
    images: [],
    createdAt: mins(4200),
    ipProvince: "福建",
    views: 126,
    commentCount: 9,
    likes: 34,
    board: boards[0],
    author: users[7]
  }
];

export const comments: Comment[] = [
  {
    id: 1,
    postId: 101,
    author: users[2],
    content: "第三张的层级最舒服，蓝色收得很克制。夜间模式那版有链接吗？",
    createdAt: mins(30),
    ipProvince: "上海",
    likes: 12
  },
  {
    id: 2,
    postId: 101,
    author: users[0],
    content: "晚上发一版完整的，顺手把 token 也整理出来。",
    createdAt: mins(22),
    ipProvince: "广东",
    likes: 8,
    replyTo: "阿澈"
  },
  {
    id: 3,
    postId: 101,
    author: users[3],
    content: "留白这一段说得好。很多设计不是加出来的，是忍住没加。",
    createdAt: mins(12),
    ipProvince: "四川",
    likes: 21
  }
];

export const sources: Source[] = [
  {
    id: 201,
    title: "EchoBoard · 轻量论坛系统",
    cover: cover5,
    coverAspect: 0.783,
    author: users[1],
    createdAt: dayAgo(2),
    ipProvince: "浙江",
    downloads: 12840,
    description:
      "一套可以直接跑在虚拟主机上的论坛系统。PHP 8 + MySQL，无框架依赖，自带后台、审核流、卡密与积分体系。前端提供 Expo 客户端，接口和后台同源。",
    version: "2.4.0",
    size: "8.6 MB",
    tags: ["PHP", "MySQL", "论坛", "开源"],
    screenshots: [cover1, cover5, cover3],
    downloadUrl: "https://echox.space/download/echoboard",
    status: "published"
  },
  {
    id: 202,
    title: "Aurora UI · 移动端组件库",
    cover: cover2,
    coverAspect: 0.918,
    author: users[0],
    createdAt: dayAgo(5),
    ipProvince: "广东",
    downloads: 8620,
    description:
      "为 Expo / React Native 准备的一套克制型组件：按钮、表单、弹层、分段控件与玻璃导航。支持日间与夜间两套语义色，所有动效都控制在 240ms 以内。",
    version: "1.8.2",
    size: "3.2 MB",
    tags: ["React Native", "Expo", "UI"],
    screenshots: [cover2, cover6, cover4],
    downloadUrl: "https://echox.space/download/aurora-ui",
    status: "published"
  },
  {
    id: 203,
    title: "回声播放器 · 极简音乐",
    cover: cover6,
    coverAspect: 0.865,
    author: users[0],
    createdAt: dayAgo(9),
    ipProvince: "广东",
    downloads: 5410,
    description:
      "本地优先的音乐播放器，支持歌词、睡眠定时与无缝切歌。没有推荐流，没有开屏广告，只负责把歌放好。",
    version: "3.1.0",
    size: "12.4 MB",
    tags: ["Android", "音乐", "本地"],
    screenshots: [cover6, cover3, cover1],
    downloadUrl: "https://echox.space/download/echo-player",
    status: "published"
  },
  {
    id: 204,
    title: "墨迹笔记 · 本地优先",
    cover: cover4,
    coverAspect: 0.9,
    author: users[3],
    createdAt: dayAgo(14),
    ipProvince: "四川",
    downloads: 3220,
    description:
      "Markdown 笔记与双链，数据全部保存在本地，可选 WebDAV 同步。支持全文检索、每日回顾和导出为静态站点。",
    version: "0.9.6",
    size: "6.1 MB",
    tags: ["笔记", "Markdown", "WebDAV"],
    screenshots: [cover4, cover2],
    downloadUrl: "https://echox.space/download/ink-note",
    status: "published"
  },
  {
    id: 205,
    title: "像素天气 · 动态壁纸",
    cover: cover3,
    coverAspect: 0.726,
    author: users[2],
    createdAt: dayAgo(21),
    ipProvince: "上海",
    downloads: 2140,
    description:
      "把未来 24 小时的天气压缩成一张会呼吸的壁纸。支持桌面小组件与深浅色自动切换，数据源可替换。",
    version: "2.0.3",
    size: "4.8 MB",
    tags: ["壁纸", "天气", "小组件"],
    screenshots: [cover3, cover1],
    downloadUrl: "https://echox.space/download/pixel-weather",
    status: "published"
  },
  {
    id: 206,
    title: "TerminalX · SSH 客户端",
    cover: cover1,
    coverAspect: 0.763,
    author: users[4],
    createdAt: dayAgo(28),
    ipProvince: "北京",
    downloads: 1860,
    description:
      "为移动端重新设计的 SSH 客户端：手势键盘、会话保活、SFTP 文件管理与快捷命令面板。密钥只保存在本机。",
    version: "1.2.1",
    size: "9.7 MB",
    tags: ["SSH", "运维", "工具"],
    screenshots: [cover1, cover5],
    downloadUrl: "https://echox.space/download/terminalx",
    status: "published"
  }
];

export const apps: AppItem[] = [
  {
    id: 301,
    name: "回声电台",
    color: "#2E8BFF",
    author: users[0],
    category: "音乐 · 播客",
    version: "2.6.0",
    size: "18.2 MB",
    downloads: 28400,
    rating: 4.9,
    description:
      "为深夜准备的电台。没有算法推荐，只有编辑挑选的频道与更安静的播放界面。支持离线缓存与定时关闭。",
    screenshots: [cover6, cover2, cover4],
    downloadUrl: "https://echox.space/download/echo-radio"
  },
  {
    id: 302,
    name: "墨记",
    color: "#7C5CFF",
    category: "效率 · 笔记",
    version: "1.9.4",
    size: "12.8 MB",
    downloads: 19200,
    rating: 4.8,
    description: "轻量 Markdown 笔记，支持双链、模板与每日回顾。数据本地保存，可选 WebDAV 同步。",
    screenshots: [cover5, cover2],
    downloadUrl: "https://echox.space/download/moji"
  },
  {
    id: 303,
    name: "潮汐",
    color: "#12A47A",
    category: "生活 · 专注",
    version: "3.2.1",
    size: "22.5 MB",
    downloads: 15700,
    rating: 4.7,
    description: "白噪音与番茄钟的组合，内置 40 组自然声场。支持专注统计与桌面小组件。",
    screenshots: [cover3, cover1],
    downloadUrl: "https://echox.space/download/tide"
  },
  {
    id: 304,
    name: "拾光相册",
    color: "#E08A2E",
    author: users[0],
    category: "摄影 · 工具",
    version: "1.4.0",
    size: "15.6 MB",
    downloads: 9800,
    rating: 4.8,
    description: "按时间与地点自动整理照片，提供胶片模拟与批量导出。所有处理都在本机完成。",
    screenshots: [cover4, cover6],
    downloadUrl: "https://echox.space/download/shiguang"
  },
  {
    id: 305,
    name: "轻记账",
    color: "#E5484D",
    category: "财务 · 效率",
    version: "4.0.2",
    size: "9.3 MB",
    downloads: 12600,
    rating: 4.6,
    description: "三秒记一笔，支持多账本、预算提醒与月度报告。可导出 CSV。",
    screenshots: [cover1, cover3],
    downloadUrl: "https://echox.space/download/qingjizhang"
  },
  {
    id: 306,
    name: "一分钟英语",
    color: "#0EA5E9",
    category: "教育 · 语言",
    version: "2.2.5",
    size: "11.1 MB",
    downloads: 7300,
    rating: 4.7,
    description: "每天一分钟，用真实语境记单词。支持跟读评分与复习曲线。",
    screenshots: [cover2, cover5],
    downloadUrl: "https://echox.space/download/english"
  }
];

export const messageGroups: MessageGroup[] = [
  {
    kind: "notice",
    title: "公告",
    hint: "站点动态与版本更新",
    icon: "megaphone",
    tint: "#2E8BFF",
    unread: 2,
    preview: "回声空间 3.0 上线：新的广场与更安静的夜间模式",
    updatedAt: mins(45)
  },
  {
    kind: "interact",
    title: "互动",
    hint: "点赞、评论与提及",
    icon: "heart",
    tint: "#E5484D",
    unread: 6,
    preview: "阿澈 评论了你的帖子：第三张的层级最舒服…",
    updatedAt: mins(30)
  },
  {
    kind: "system",
    title: "系统",
    hint: "账号与安全通知",
    icon: "settings",
    tint: "#12A47A",
    unread: 0,
    preview: "你的账号已在新设备登录",
    updatedAt: dayAgo(2)
  },
  {
    kind: "audit",
    title: "审核",
    hint: "投稿与内容的审核结果",
    icon: "shield-checkmark",
    tint: "#E08A2E",
    unread: 1,
    preview: "你上传的「Aurora UI」已通过审核",
    updatedAt: dayAgo(1)
  },
  {
    kind: "dm",
    title: "私信",
    hint: "与其他回响者的对话",
    icon: "chatbubble-ellipses",
    tint: "#7C5CFF",
    unread: 3,
    preview: "林间：周末有空一起去看展吗？",
    updatedAt: mins(120)
  }
];

export const notifications: NotificationItem[] = [
  {
    id: 1,
    kind: "notice",
    title: "回声空间 3.0 上线",
    body: "新的广场、更安静的夜间模式，以及重新设计的个人主页。感谢每一位回响者。",
    createdAt: mins(45),
    read: false
  },
  {
    id: 2,
    kind: "notice",
    title: "社区公约更新",
    body: "我们补充了关于原创与转载的说明，请花两分钟读一遍。",
    createdAt: dayAgo(1),
    read: false
  },
  {
    id: 3,
    kind: "interact",
    title: "阿澈 评论了你的帖子",
    body: "第三张的层级最舒服，蓝色收得很克制。夜间模式那版有链接吗？",
    createdAt: mins(30),
    read: false,
    from: users[2]
  },
  {
    id: 4,
    kind: "interact",
    title: "林间 赞了你的帖子",
    body: "「做了三年产品设计，越来越觉得好的界面不是堆出来的。」",
    createdAt: mins(90),
    read: false,
    from: users[3]
  },
  {
    id: 5,
    kind: "interact",
    title: "橙子 关注了你",
    body: "你们现在可以互相看到彼此的更新了。",
    createdAt: dayAgo(1),
    read: true,
    from: users[6]
  },
  {
    id: 6,
    kind: "system",
    title: "账号安全提醒",
    body: "你的账号于 12 月 8 日 21:40 在 Windows 设备登录。如非本人操作，请及时修改密码。",
    createdAt: dayAgo(2),
    read: true
  },
  {
    id: 7,
    kind: "audit",
    title: "投稿审核通过",
    body: "你上传的「Aurora UI · 移动端组件库」已通过审核，现已在源码空间展示。",
    createdAt: dayAgo(1),
    read: false
  },
  {
    id: 8,
    kind: "dm",
    title: "林间",
    body: "周末有空一起去看展吗？在浦东，新开的一个影像展。",
    createdAt: mins(120),
    read: false,
    from: users[3]
  }
];

export const siteConfig: SiteConfig = {
  name: "回声空间",
  slogan: "让每一次表达，都有回响",
  bannerVisible: true,
  bannerInterval: 5,
  quickTextSize: 12,
  vipPrice: "39.9",
  customerService: "回声空间小助手",
  serviceLink: "https://echox.space/support",
  redeemTips: [
    "每个兑换码仅可使用一次，兑换后不可撤销。",
    "请在有效期内完成兑换，过期卡密将自动失效。",
    "如遇兑换异常，请保留兑换凭证并联系客服。",
    "禁止通过非官方渠道购买或倒卖卡密。"
  ]
};

export const homeData: HomeData = { banners, quickButtons, posts, config: siteConfig };

export const checkinInfo: CheckinInfo = {
  streak: 6,
  todayChecked: false,
  todayReward: 12,
  totalCoins: 2860,
  monthCount: 8,
  days: [
    { date: "12-04", label: "四", done: true, reward: 5 },
    { date: "12-05", label: "五", done: true, reward: 5 },
    { date: "12-06", label: "六", done: true, reward: 8 },
    { date: "12-07", label: "日", done: true, reward: 5 },
    { date: "12-08", label: "一", done: true, reward: 5 },
    { date: "12-09", label: "二", done: true, reward: 8 },
    { date: "12-10", label: "三", done: false, reward: 12 }
  ],
  rules: [
    "每日签到可获得 5 回声币，连续签到第 7 天起奖励提升。",
    "断签后连续天数重新计算，已获得的回声币不会扣除。",
    "连续签到满 30 天可额外获得 100 回声币与限定徽章。",
    "签到奖励由管理员在后台配置，以实际到账为准。"
  ]
};

export const vipInfo: VipInfo = {
  active: true,
  until: "2027-03-18",
  plans: [
    { id: 1, name: "月度会员", price: 12, days: 30, badge: "轻量体验" },
    { id: 2, name: "季度会员", price: 28, days: 90, badge: "省 12 元" },
    { id: 3, name: "年度会员", price: 39.9, origin: 144, days: 365, badge: "最受欢迎", popular: true }
  ],
  benefits: [
    { title: "专属配色", desc: "解锁 VIP 主题与动态头像框", free: "—", vip: "全部" },
    { title: "回声币加成", desc: "签到、互动获得的回声币提升", free: "1×", vip: "1.5×" },
    { title: "投稿优先复核", desc: "源码与应用审核排队优先", free: "—", vip: "优先" },
    { title: "个人主页装饰", desc: "自定义主页背景与签名样式", free: "基础", vip: "完整" },
    { title: "下载加速", desc: "资源下载使用专属通道", free: "—", vip: "专属" }
  ]
};

export const walletInfo: WalletInfo = {
  balance: 2860,
  withdrawable: 1200,
  logs: [
    { id: 1, title: "签到奖励", amount: 12, createdAt: mins(60), type: "earn" },
    { id: 2, title: "帖子被点赞", amount: 2, createdAt: mins(200), type: "earn" },
    { id: 3, title: "下载「Aurora UI」", amount: -20, createdAt: dayAgo(1), type: "spend" },
    { id: 4, title: "邀请好友 林间", amount: 50, createdAt: dayAgo(2), type: "earn" },
    { id: 5, title: "提现至微信", amount: -100, createdAt: dayAgo(4), type: "withdraw" },
    { id: 6, title: "幸运抽奖", amount: -30, createdAt: dayAgo(6), type: "lottery" }
  ]
};

export const redeemRecords: RedeemRecord[] = [
  {
    id: 1,
    code: "ECHOXKM20261208",
    proof: "ECHOXKM48271930",
    reward: "回声币 × 500",
    createdAt: dayAgo(3),
    user: "江回声"
  },
  {
    id: 2,
    code: "ECHOXKM20261130",
    proof: "ECHOXKM19284651",
    reward: "年度会员 × 1",
    createdAt: dayAgo(11),
    user: "江回声"
  }
];

const rankUsers = [
  { user: users[5], value: 128 },
  { user: users[1], value: 96 },
  { user: users[0], value: 81 },
  { user: users[3], value: 64 },
  { user: users[6], value: 52 },
  { user: users[2], value: 38 },
  { user: users[4], value: 21 },
  { user: users[7], value: 9 }
];

export function ranking(type: RankType): RankEntry[] {
  const unit = type === "source" ? "个源码" : type === "post" ? "篇帖子" : type === "level" ? "级" : "回声币";
  if (type === "coin") {
    return [users[5], users[0], users[3], users[1], users[6], users[2], users[4], users[7]].map((u, i) => ({
      rank: i + 1,
      user: u,
      value: [5200, 2860, 1680, 940, 760, 320, 180, 96][i],
      unit
    }));
  }
  if (type === "level") {
    return [users[5], users[0], users[3], users[1], users[6], users[2], users[4], users[7]].map((u, i) => ({
      rank: i + 1,
      user: u,
      value: u.level,
      unit
    }));
  }
  if (type === "post") {
    return [users[3], users[1], users[0], users[5], users[6], users[2], users[4], users[7]].map((u, i) => ({
      rank: i + 1,
      user: u,
      value: [96, 74, 61, 55, 42, 31, 18, 6][i],
      unit
    }));
  }
  return rankUsers.map((r, i) => ({ rank: i + 1, user: r.user, value: r.value, unit }));
}

export const downloads: DownloadRecord[] = [
  {
    id: 1,
    type: "source",
    itemId: 202,
    title: "Aurora UI · 移动端组件库",
    createdAt: dayAgo(1),
    cover: cover2
  },
  {
    id: 2,
    type: "app",
    itemId: 301,
    title: "回声电台",
    createdAt: dayAgo(2),
    cover: cover6
  },
  {
    id: 3,
    type: "source",
    itemId: 204,
    title: "墨迹笔记 · 本地优先",
    createdAt: dayAgo(5),
    cover: cover4
  },
  {
    id: 4,
    type: "source",
    itemId: 999,
    title: "旧版回声插件",
    createdAt: dayAgo(18),
    cover: cover1,
    removed: true
  },
  {
    id: 5,
    type: "app",
    itemId: 304,
    title: "拾光相册",
    createdAt: dayAgo(24),
    cover: cover4
  }
];

export const inviteInfo: InviteInfo = {
  code: "ECHO8K2M",
  link: "https://echox.space/invite/ECHO8K2M",
  total: 12,
  coins: 600,
  rules: [
    "好友通过你的链接或邀请码注册，并在 7 天内完成首次签到，视为有效邀请。",
    "每成功邀请 1 位好友，你可获得 50 回声币，好友获得 20 回声币。",
    "邀请满 5 人额外奖励 100 回声币，满 20 人解锁限定邀请徽章。",
    "同一设备或同一实名信息重复注册，不计入邀请奖励。"
  ],
  invited: [
    { user: users[7], joinedAt: dayAgo(3), reward: 50 },
    { user: users[4], joinedAt: dayAgo(9), reward: 50 },
    { user: users[2], joinedAt: dayAgo(21), reward: 50 }
  ]
};

export const uploadStats: UploadStats = { sources: 12, apps: 3, posts: 47 };

export const adminPending: AdminPendingItem[] = [
  {
    id: 1,
    type: "post",
    title: "关于新版首页的一点建议",
    author: users[7],
    createdAt: mins(25),
    excerpt: "首页的四个快捷入口如果可以自定义排序就更好了，现在的顺序有点固定。"
  },
  {
    id: 2,
    type: "source",
    title: "轻量剪贴板历史工具",
    author: users[4],
    createdAt: mins(80),
    excerpt: "一个用 Tauri 写的剪贴板历史工具，支持搜索与固定，安装包 6MB。"
  },
  {
    id: 3,
    type: "app",
    title: "晨间清单",
    author: users[6],
    createdAt: mins(150),
    excerpt: "极简的晨间习惯打卡应用，支持自定义清单与提醒。"
  }
];
