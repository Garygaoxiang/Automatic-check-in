"""
259aitoken.com 自动签到脚本
POST /api/v1/auth/login  {email, password} -> data.access_token
POST /api/v1/user/check-in  (Authorization: Bearer ...)
接口统一包装 {code, message, data}，code==0 才是成功，业务数据在 data 里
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


def unwrap(res):
    """拆掉 {code, message, data} 包装，返回 (data, err)，err 非 None 即失败"""
    try:
        body = res.json()
    except ValueError:
        return None, f'未知响应 (HTTP {res.status_code}): {res.text[:200]}'
    if isinstance(body, dict) and 'code' in body:
        if body.get('code') != 0:
            return None, f'{body.get("message") or "Unknown error"} (code={body.get("code")})'
        return body.get('data') or {}, None
    return body, None


def main():
    if not (EMAIL and PASSWORD):
        print('未配置 AI259_EMAIL / AI259_PASSWORD，跳过 259AI 签到')
        return

    session = requests.Session()
    session.headers.update(HEADERS)

    try:
        auth, err = unwrap(session.post(
            f'{API}/auth/login',
            json={'email': EMAIL, 'password': PASSWORD},
            timeout=15,
        ))
    except Exception as e:
        msg = f'❌ 259AI 登录请求失败: {e}'
        print(msg); send_tg(msg); return

    if err:
        result = f'❌ 登录失败: {err}'
    elif auth.get('requires_2fa'):
        result = '❌ 账号开启了两步验证，脚本无法自动登录'
    elif not auth.get('access_token'):
        result = f'❌ 登录响应里没有 access_token: {json.dumps(auth, ensure_ascii=False)[:200]}'
    else:
        try:
            data, err = unwrap(session.post(
                f'{API}/user/check-in',
                headers={'Authorization': f'Bearer {auth["access_token"]}'},
                timeout=15,
            ))
            result = f'ℹ️ {err}' if err else f'🎉 签到成功\n{json.dumps(data, ensure_ascii=False)[:300]}'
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
            self.status_code, self.text = code, body
        def json(self):
            return json.loads(self.text)

    # code==0 才算成功，业务数据在 data 里
    assert unwrap(R(200, '{"code":0,"message":"success","data":{"access_token":"t"}}')) == ({'access_token': 't'}, None)
    # 上次踩的坑：message=success 但 access_token 在 data 里，不能当成登录失败
    assert unwrap(R(200, '{"code":0,"message":"success","data":null}')) == ({}, None)
    # 业务错误：code 可能是数字也可能是字符串
    assert unwrap(R(400, '{"code":400,"message":"今日已签到"}'))[1].startswith('今日已签到')
    assert unwrap(R(401, '{"code":"UNAUTHORIZED","message":"Authorization header is required"}'))[1].startswith('Authorization')
    # 没有 code 字段就原样返回
    assert unwrap(R(200, '{"access_token":"t"}')) == ({'access_token': 't'}, None)
    assert unwrap(R(502, '<html>bad gateway</html>'))[1].startswith('未知响应')
    print('selftest ok')


if __name__ == '__main__':
    _selftest() if '--selftest' in sys.argv else main()
