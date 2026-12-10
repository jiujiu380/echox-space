# 回声空间 App

Expo SDK 58 + Expo Router 构建的移动端社区应用。

## 开发

```bash
npm install
npm start
```

未连接服务端时使用内置演示数据。连接方式：App 内「我的 → 设置 → 服务器」填写 `gly` 的公开地址（例如 `https://your-domain.com/gly`），保存并登录。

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

- 日间：暖白底 `#F3F6FB`，深墨蓝字 `#0B1524`，回声蓝 `#2E8BFF`
- 夜间：深空底 `#060A11`，近白字 `#F4F8FE`，亮蓝 `#4D9CFF`
- 圆角、留白与细边框构成主视觉；Logo 根据深浅色自动切换透明版本
