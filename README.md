# 回声空间 · EchoX Pro

一个完整的社区产品：**Expo / React Native 客户端** + **PHP + MySQL 服务端与网页管理后台**。

> 让每一次表达，都有回响。

GitHub：[jiujiu380/echox-space](https://github.com/jiujiu380/echox-space)

## 预览

| 首页 | 夜间模式 | 我的 |
| --- | --- | --- |
| ![首页](docs/screenshots/home.png) | ![夜间首页](docs/screenshots/home-dark.png) | ![我的](docs/screenshots/profile.png) |

| 应用市场 | 编辑资料 | 源码详情 |
| --- | --- | --- |
| ![应用市场](docs/screenshots/app-market.png) | ![编辑资料](docs/screenshots/edit-profile.png) | ![源码详情](docs/screenshots/source-detail.png) |

## 目录

```
bbscx/
├─ bbs/     # 回声空间 App（Expo SDK 58 + Expo Router）
└─ gly/     # 服务端（PHP 8 + MySQL）：App 接口 + 管理后台
```

## App（bbs）

- 四个主页面：首页、资源、消息、我的
- 统一顶部栏：Logo 左对齐 + 搜索框 + 消息按钮 + 我的按钮
- 全站直角设计，无圆角、无悬浮阴影
- 首页：品牌 Logo、可配置幻灯片、四个快捷入口、帖子广场（下拉刷新 / 启动自动刷新）
- 资源：源码空间瀑布流、应用市场
- 消息：公告、互动、系统、审核、私信
- 我的：完整个人资料（昵称/邮箱/手机号/身份/等级/UID/加入时间）、编辑资料与头像上传、会员条、签到、钱包、卡密兑换、排行榜、下载记录、邀请、管理中心
- 管理中心：管理员 / 审核员三重验证（管理密钥 + 邮箱验证码 + 6 位图形验证码），内置审核队列
- 日间 / 夜间两套设计系统，跟随系统或手动切换

### 本地运行

```bash
cd bbs
npm install
npm start
```

未配置服务器时，App 会使用内置演示数据，方便直接预览全部界面；在「设置 → 服务器」填写 `gly` 的访问地址后即可连接真实后端。

### 构建

- `eas.json` 提供 development / preview / production 三个 EAS 构建配置
- `.github/workflows/android-build.yml` 在推送到 `main` 时自动构建 APK 并发布 Release（工作流在仓库根目录，构建 `bbs/`）
- App 包名：`com.jiujiu380.echox`

## 服务端（gly）

要求：PHP 8.0+（pdo_mysql、mbstring、gd、fileinfo）、MySQL 5.7+。

1. 将 `gly/` 上传到站点目录，例如 `https://your-domain.com/gly/`
2. 浏览器访问 `https://your-domain.com/gly/install.php`
3. 填写数据库、站点地址、管理员账号与管理密钥
4. 安装完成后**删除 install.php**
5. 后台入口：`/gly/admin/`
6. App 的服务器地址填写 `https://your-domain.com/gly`（不要带 `/api`）

详细说明见 [gly/README.md](gly/README.md)。

## 设计

- **全站直角**：卡片、按钮、输入框、头像与底部导航都不使用圆角或悬浮阴影
- 暖灰纸感底色 + 深墨蓝字 + 回声蓝强调色；夜间为近黑底与亮蓝
- **统一顶部栏**：Logo 左对齐，右侧依次为搜索框、消息按钮、我的按钮
- 粗标题 + 等宽数字 + 细分隔线，形成偏编辑/杂志的秩序感
- 首页 Logo、应用图标与启动图均来自提供的品牌图；Banner 改为网格与光带构成的新视觉
- 字体使用系统字体，保证中文在多端的稳定显示

## 许可

项目代码可用于你自己的站点与 App；品牌 Logo 与「回声空间」名称归项目所有者所有。
