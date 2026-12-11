# 回声空间 · 服务端（gly）

PHP 8 + MySQL 的论坛服务端，包含 **App JSON 接口** 与 **网页管理后台**。

## 环境要求

- PHP 8.0+，扩展：`pdo_mysql`、`mbstring`、`gd`、`fileinfo`
- MySQL 5.7+ / 8.0，字符集 `utf8mb4`
- Apache / Nginx / 虚拟主机均可，无需 Composer

## 安装

1. 上传整个 `gly` 目录到站点，例如 `/www/wwwroot/site/gly`
2. 确保 `uploads/` 可写（0755/0775，取决于主机）
3. 访问 `https://你的域名/gly/install.php`
4. 填写数据库、站点地址（gly 的公开地址，不带末尾斜杠）、后台账号与 App 管理密钥
5. 安装会创建数据表、默认板块、三张横幅、四个快捷按钮和一条欢迎帖
6. **安装完成后删除 install.php**
7. 后台：`https://你的域名/gly/admin/`

如果无法自动建库，请先在主机面板创建数据库，再填写库名。

## 目录

```
gly/
├─ api/index.php        # App 接口（JSON）
├─ admin/               # 网页管理后台
├─ assets/              # Logo、默认横幅
├─ includes/            # 配置加载、数据库、公共函数
├─ install.php          # 安装程序（安装后删除）
├─ schema.sql           # 数据表结构
├─ config.sample.php    # 配置示例
└─ uploads/             # 后台上传的图片
```

## 管理后台

- 仪表盘：用户、帖子、源码、待审核、7 日发帖趋势
- 审核队列：帖子 / 源码 / 应用，通过或驳回并通知作者
- 帖子管理：新增/编辑帖子、多图上传、板块与作者、置顶、发布、驳回、删除
- 源码空间 / 应用市场：上传封面/图标、多张预览图与应用截图、编辑下载地址、上下架
- 评论管理：查看、隐藏、恢复、删除评论
- 板块管理：新增/编辑板块、排序、显示状态
- 首页横幅：图片、标题、副标题、跳转、显示文字、排序、显隐
- 快捷按钮：文字、Ionicons 图标、链接、字号、主题色、排序
- 公告通知：向所有用户广播，统计已读
- 会员套餐：价格、时长、角标，确认会员订单并生效
- 用户管理：身份（普通 / 权益 / 审核员 / 管理员）、等级、会员到期、回声币、密码重置
- 卡密兑换：批量生成、停用、删除、兑换记录与凭证
- 工单：查看与回复用户提交的兑换/账号问题
- 站点设置：站点信息、横幅参数、签到与邀请奖励、邮件、IP 接口、管理密钥

审核员登录后台后只能访问仪表盘与审核队列；所有写操作都记录在 `audit_logs`。

## App 接口

Base：`https://你的域名/gly/api/index.php`

所有接口返回：

```json
{ "code": 0, "msg": "ok", "data": {} }
```

需要登录的接口使用请求头：

```
Authorization: Bearer <user token>
```

| action | 方法 | 说明 |
| --- | --- | --- |
| bootstrap | GET | 首页、资源、消息、用户、会员、钱包、签到、邀请等聚合数据 |
| login / register / logout | POST | 账号登录、注册、退出 |
| sendCode | POST | 发送邮箱验证码（注册 / 管理中心） |
| captcha | GET | 生成 6 位图形验证码（base64 PNG） |
| post | GET | 帖子详情与评论 |
| likePost / addComment | POST | 点赞、评论 |
| source / app | GET | 源码 / 应用详情 |
| download | POST | 记录下载并返回下载地址 |
| checkin | POST | 每日签到 |
| redeem | POST | 卡密兑换 |
| ranking | GET | 源码 / 帖子 / 等级 / 回声币排行 |
| notifications / markRead | GET / POST | 消息列表、已读 |
| updateProfile | POST | 修改昵称、简介、头像 |
| vipOrder | POST | 提交会员订单（后台确认支付） |
| withdraw | POST | 回声币提现申请 |
| adminVerify | POST | 管理中心三重验证，返回 2 小时管理令牌 |
| adminReview | POST | 审核通过 / 驳回（需 `X-Admin-Token`） |
| ticketCreate / tickets | POST / GET | 工单 |

## 安全建议

- 安装后删除 `install.php`
- 修改默认管理员密码与 App 管理密钥
- 生产环境开启 HTTPS
- `config.php` 含数据库密码，禁止提交到 Git（已在 .gitignore 中）
- 定期备份数据库与 `uploads/`
- 如需邮件验证码稳定送达，建议把 `send_email_code()` 替换为 SMTP 发信
