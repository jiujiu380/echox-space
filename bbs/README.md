# 回声空间 App

Expo SDK 58 + Expo Router 构建的移动端社区应用。

## 开发

```bash
npm install
npm start
```

未连接服务端时使用内置演示数据。连接方式：App 内「我的 → 设置 → 服务器」填写 `gly` 的公开地址（例如 `https://your-domain.com/gly`），保存并登录。

## 数据来源

- 未配置服务器：使用 `src/lib/demo.ts` 的演示数据，方便预览
- 配置服务器后：启动时调用 `/api/index.php?action=bootstrap`，帖子、应用截图、源码、用户资料等全部来自 MySQL；未登录会跳转到登录页
- 帖子详情会调用 `action=post` 获取真实评论；源码与应用详情会调用各自详情接口；浏览记录会写入服务端

## 目录

```
src/app/          # 路由页面（tabs、帖子、源码、会员、管理中心等）
src/components/   # Logo、卡片、导航、验证码等组件
src/lib/          # 主题、数据、API、演示数据
assets/           # 品牌 Logo、图标、横幅与演示封面
```

## 构建

```bash
npm run typecheck
npx expo export --platform web
npx eas-cli build --platform android --profile preview
```

推送到 `main` 后，GitHub Actions 会自动构建 Android APK 并发布 Release。

## 设计

- 全站直角设计，无圆角、无悬浮阴影
- 日间：暖灰纸感底 `#F1F1EC`，深墨蓝字 `#0A1018`，回声蓝 `#2E8BFF`
- 夜间：近黑底 `#07090C`，近白字 `#F4F6F8`，亮蓝 `#4D9CFF`
- 顶部栏：Logo 左对齐，右侧搜索框、消息按钮、我的按钮
- 粗标题 + 等宽数字 + 细分隔线；Logo 根据深浅色自动切换透明版本
