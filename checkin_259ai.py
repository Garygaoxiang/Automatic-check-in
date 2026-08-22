"""
259aitoken.com 自动签到脚本
POST /api/v1/auth/login  {email, password} -> access_token
POST /api/v1/user/check-in  (Authorization: Bearer ...)
TG 推送与时间函数直接复用 checkin.py
"""
import json
import os
import sys

import requests

from checkin import HEADERS, now_beijing, send_tg

DOMAIN   = (os.environ.get('AI259_DOMAIN') or 'https://api.259aitoken.com').rstrip('/')
EMAIL    = os.environ.get('AI259_EMAIL') or ''
PASSWORD = os.environ.get('AI259_PASSWORD') or ''
API      = f'{DOMAIN}/api/v1'


def describe(res):
    """把签到响应转成一行人类可读的结果"""
    try:
        data = res.json()
    except ValueError:
        return f'❓ 未知响应 (HTTP {res.status_code}): {res.text[:200]}'
    msg = data.get('message') or json.dumps(data, ensure_ascii=False)[:200]
    return f'🎉 签到成功\n{msg}' if res.ok else f'ℹ️ (HTTP {res.status_code}) {msg}'


def main():
    if not (EMAIL and PASSWORD):
        print('未配置 AI259_EMAIL / AI259_PASSWORD，跳过 259AI 签到')
        return

    session = requests.Session()
    session.headers.update(HEADERS)

    try:
        login_data = session.post(
            f'{API}/auth/login',
            json={'email': EMAIL, 'password': PASSWORD},
            timeout=15,
        ).json()
    except Exception as e:
        msg = f'❌ 259AI 登录请求失败: {e}'
        print(msg); send_tg(msg); return

    if login_data.get('requires_2fa'):
        result = '❌ 账号开启了两步验证，脚本无法自动登录'
    elif not login_data.get('access_token'):
        result = f'❌ 登录失败: {login_data.get("message") or json.dumps(login_data, ensure_ascii=False)}'
    else:
        try:
            result = describe(session.post(
                f'{API}/user/check-in',
                headers={'Authorization': f'Bearer {login_data["access_token"]}'},
                timeout=15,
            ))
        except Exception as e:
            result = f'❌ 签到请求失败: {e}'

    full_msg = (
        f'⏰ {now_beijing()} (北京时间)\n'
        f'🌐 {DOMAIN}\n'
        f'📧 {EMAIL}\n\n'
        f'{result}'
    )
    print(full_msg)
    send_tg(full_msg)


def _selftest():
    class R:
        def __init__(self, code, body):
            self.status_code, self.text, self.ok = code, body, 200 <= code < 300
        def json(self):
            return json.loads(self.text)

    assert '签到成功' in describe(R(200, '{"message":"打卡成功，获得 100 额度"}'))
    assert '今日已签到' in describe(R(400, '{"message":"今日已签到"}'))
    assert '未知响应' in describe(R(502, '<html>bad gateway</html>'))
    print('selftest ok')


if __name__ == '__main__':
    _selftest() if '--selftest' in sys.argv else main()
