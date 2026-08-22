# 自动签到 / Auto Check-in

基于 GitHub Actions 的每日自动签到脚本，支持 Telegram 推送签到结果。

## 功能

- 每天定时自动登录签到，目前支持 69yun69（SSPanel）和 259AI（api.259aitoken.com）两个站点
- 签到结果通过 Telegram Bot 推送通知
- 无需手动维护 Cookie，账号密码一次配置永久有效

## 使用方法

### 第一步：Fork 本仓库

点击右上角 **Fork** 按钮，将项目复制到自己的 GitHub 账号下。

### 第二步：配置 Secrets

进入你 Fork 后的仓库 → **Settings → Secrets and variables → Actions → Secrets**

点击 **New repository secret**，依次添加以下几条：

| Secret 名称 | 填写内容 |
|------------|---------|
| `EMAIL` | 你的登录邮箱 |
| `PASSWORD` | 你的登录密码 |
| `TG_TOKEN` | Telegram Bot Token（见下方说明） |
| `TG_ID` | 你的 Telegram 用户 ID（见下方说明） |
| `AI259_EMAIL` | 259AI 登录邮箱（不签这个站可不填） |
| `AI259_PASSWORD` | 259AI 登录密码（不签这个站可不填） |

> ⚠️ 每条 Secret 需单独添加，不能一次性粘贴多行。

### 第三步：手动触发测试

进入 **Actions → 每日自动签到 → Run workflow**，点击绿色按钮手动运行一次，确认 Telegram 收到通知即为成功。

之后每天北京时间 **08:30** 自动执行，无需任何操作。

---

## 如何获取 Telegram Bot Token 和用户 ID

**获取 Bot Token：**
1. 在 Telegram 搜索 `@BotFather`
2. 发送 `/newbot`，按提示创建 Bot
3. 创建成功后会收到一串 Token，格式如：`123456789:ABCdefGhIJKlmNoPQRstuVWXyz`

**获取自己的用户 ID：**
1. 在 Telegram 搜索 `@userinfobot`
2. 发送任意消息，机器人会回复你的用户 ID（纯数字）

---

## 修改签到时间

编辑 `.github/workflows/checkin.yml`，修改 `cron` 表达式：

```yaml
- cron: '30 0 * * *'  # 北京时间 08:30（UTC 00:30）
```

Cron 格式为 UTC 时间，北京时间 = UTC + 8。

常用时间对照：

| 北京时间 | Cron 表达式 |
|---------|------------|
| 08:00 | `0 0 * * *` |
| 08:30 | `30 0 * * *` |
| 09:00 | `0 1 * * *` |
| 10:00 | `0 2 * * *` |

---

## 常见问题

**Q：签到失败提示"邮箱不存在"或"密码错误"**
A：检查 Secrets 中的 `EMAIL` 和 `PASSWORD` 是否填写正确，注意不要有多余空格。

**Q：没有收到 Telegram 通知**
A：确认已先给自己的 Bot 发过一条消息（必须先主动联系 Bot，它才能给你发消息）。

**Q：259AI 提示"账号开启了两步验证"**
A：脚本无法过 2FA，需要在 259AI 网站上关闭两步验证才能自动签到。

**Q：Actions 显示 skip / 长时间不执行**
A：GitHub 对长期无提交的仓库会暂停定时任务。定期有代码提交，或在 Actions 页面手动触发一次即可重新激活。
