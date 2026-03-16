# 项目：69yun69.com 自动签到

## 项目结构

```
Automatic check-in/
├── checkin.py                        # 主签到脚本（Python）
├── worker-checkin.js                 # Cloudflare Worker 版本（备用）
├── .github/workflows/checkin.yml    # GitHub Actions 定时任务
└── README.md                         # 用户使用说明
```

GitHub 仓库：https://github.com/Garygaoxiang/Automatic-check-in

---

## 当前运行方案：GitHub Actions + Python

### 运行机制
- 每天北京时间 08:30 自动触发（cron: `30 0 * * *`，UTC 时间）
- `checkin.py` 用 `requests.Session()` 自动管理 Cookie，无需手动维护
- 签到结果推送到 Telegram

### GitHub Secrets 配置（4条）
| 名称 | 内容 |
|------|------|
| `EMAIL` | garygaoxiang0521@gmail.com |
| `PASSWORD` | 登录密码（加密存储） |
| `TG_TOKEN` | Telegram Bot Token |
| `TG_ID` | 7306660733 |

### 签到流程
1. GET /auth/login → 获取 PHPSESSID
2. POST /auth/login（带 email/passwd/remember_me/code）→ 登录
3. POST /user/checkin（带 X-Requested-With: XMLHttpRequest）→ 签到
4. 解析 JSON 响应：`ret=1` 成功，其他失败

---

## 网站技术细节（69yun69.com）

### 认证机制
- **长期 Cookie**：`uid`, `email`, `key`, `ip`, `expire_in`（约7天有效）
- **PHPSESSID**：PHP Session，`requests.Session()` 自动处理
- **mtauth**：每日令牌，由浏览器 JS 计算：
  ```javascript
  mthash = md5(window.location.host + new Date(new Date().setHours(0,0,0,0)).toString())
  ```
  仅用于客户端校验，API 接口不验证，**无需手动处理**

### 为什么不用 Cloudflare Worker 登录
- 网站登录 Cookie 由浏览器 JS 写入（不通过 HTTP Set-Cookie 头返回）
- CF Worker 无法执行客户端 JS，拿不到完整 Session
- Python `requests.Session()` 能正常处理，因服务器对新登录会通过 Set-Cookie 返回所有必要 Cookie

### 签到接口
- 地址：`POST https://69yun69.com/user/checkin`
- 必须带头：`X-Requested-With: XMLHttpRequest`
- 成功响应：`{"ret": 1, "msg": "..."}`
- 失败响应：`{"ret": 0, "msg": "..."}`

---

## Cloudflare Worker 版本（worker-checkin.js）

目前作为备用，核心逻辑：
1. 优先使用 `COOKIE` 环境变量直签
2. 失效时自动用账号密码重登录
3. 内置 MD5 函数，尝试计算每日 mtauth（CST/UTC/PDT 三种格式）

### CF Worker 环境变量
| 名称 | 说明 |
|------|------|
| `JC` | 域名 69yun69.com |
| `ZH` | 邮箱 |
| `MM` | 密码（密钥类型） |
| `COOKIE` | 完整 Cookie 字符串（约7天需更新）|
| `TGID` | Telegram Chat ID |
| `TGTOKEN` | Telegram Bot Token |

---

## 常见问题

**GitHub Actions 不执行**：长期无提交会被暂停，手动触发一次即可恢复。

**签到失败"登录状态无效"（CF Worker）**：COOKIE 中的 mtauth 已过期（每天变化），需从浏览器重新复制 Cookie。

**TG 收不到消息**：需先主动给 Bot 发一条消息，Bot 才能主动联系你。
