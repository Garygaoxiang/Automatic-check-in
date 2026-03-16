"""
69yun69.com 自动签到脚本
使用 requests.Session() 自动处理所有 Cookie，无需手动管理
"""
import requests
import os
import json
from datetime import datetime, timezone, timedelta

DOMAIN   = os.environ.get('DOMAIN') or 'https://69yun69.com'
EMAIL    = os.environ.get('EMAIL') or ''
PASSWORD = os.environ.get('PASSWORD') or ''
TG_TOKEN = os.environ.get('TG_TOKEN') or ''
TG_ID    = os.environ.get('TG_ID') or ''

# 确保 DOMAIN 有协议前缀
if DOMAIN and not DOMAIN.startswith('http'):
    DOMAIN = 'https://' + DOMAIN

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                  '(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
}

def now_beijing():
    return datetime.now(timezone(timedelta(hours=8))).strftime('%Y-%m-%d %H:%M:%S')

def send_tg(msg):
    if not (TG_TOKEN and TG_ID):
        return
    try:
        url = f'https://api.telegram.org/bot{TG_TOKEN}/sendMessage'
        requests.post(url, data={
            'chat_id': TG_ID,
            'text': msg,
            'parse_mode': 'HTML',
        }, timeout=15)
    except Exception as e:
        print(f'TG 推送失败: {e}')

def main():
    session = requests.Session()
    session.headers.update(HEADERS)

    # Step 1: 获取登录页面（自动拿到 PHPSESSID）
    try:
        session.get(f'{DOMAIN}/auth/login', timeout=15)
    except Exception as e:
        msg = f'❌ 无法访问站点: {e}'
        print(msg); send_tg(msg); return

    # Step 2: 登录（Session 自动带上 PHPSESSID，服务器返回 uid/key 等 Cookie）
    try:
        login_res = session.post(
            f'{DOMAIN}/auth/login',
            data={'email': EMAIL, 'passwd': PASSWORD, 'remember_me': 'on', 'code': ''},
            headers={'X-Requested-With': 'XMLHttpRequest', 'Referer': f'{DOMAIN}/auth/login'},
            timeout=15,
        )
        login_data = login_res.json()
    except Exception as e:
        msg = f'❌ 登录请求失败: {e}'
        print(msg); send_tg(msg); return

    if str(login_data.get('ret')) != '1':
        msg = f'❌ 登录失败: {login_data.get("msg", json.dumps(login_data))}'
        print(msg); send_tg(msg); return

    print(f'✅ 登录成功，当前 Cookie: {dict(session.cookies)}')

    # Step 3: 签到
    try:
        checkin_res = session.post(
            f'{DOMAIN}/user/checkin',
            headers={'X-Requested-With': 'XMLHttpRequest', 'Referer': f'{DOMAIN}/user'},
            timeout=15,
        )
        result = checkin_res.json()
    except Exception as e:
        msg = f'❌ 签到请求失败: {e}'
        print(msg); send_tg(msg); return

    print(f'签到响应: {result}')

    if str(result.get('ret')) == '1':
        status = f'🎉 签到成功\n{result.get("msg", "获得流量奖励")}'
    else:
        status = f'ℹ️ {result.get("msg", json.dumps(result))}'

    full_msg = (
        f'⏰ {now_beijing()} (北京时间)\n'
        f'🌐 {DOMAIN}\n'
        f'📧 {EMAIL}\n\n'
        f'{status}'
    )
    print(full_msg)
    send_tg(full_msg)

if __name__ == '__main__':
    main()
