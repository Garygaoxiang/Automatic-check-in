/**
 * 签到脚本 - Cookie 优先，自动刷新每日 mtauth
 * mtauth = md5(hostname + today_midnight_string)，每天变化
 * 当 Cookie 失效时提示用户更新 COOKIE 环境变量
 */

let domain = "";
let user = "";
let pass = "";
let cookie = "";
let 签到结果;
let BotToken = "";
let ChatID = "";

export default {
	async fetch(request, env, ctx) {
		await initializeVariables(env);
		const url = new URL(request.url);
		if (url.pathname == "/tg") {
			await sendMessage("手动测试推送");
		} else if (url.pathname == `/${pass}`) {
			await checkin();
		}
		return new Response(签到结果, {
			status: 200,
			headers: { 'Content-Type': 'text/plain;charset=UTF-8' }
		});
	},

	async scheduled(controller, env, ctx) {
		console.log('Cron job started');
		try {
			await initializeVariables(env);
			await checkin();
		} catch (error) {
			console.error('Cron job failed:', error);
			签到结果 = `定时任务执行失败: ${error.message}`;
			await sendMessage(签到结果);
		}
	},
};

async function initializeVariables(env) {
	domain = env.JC || env.DOMAIN || domain;
	user = env.ZH || env.USER || user;
	pass = env.MM || env.PASS || pass;
	cookie = env.COOKIE || cookie;
	if (!domain.includes("//")) domain = `https://${domain}`;
	BotToken = env.TGTOKEN || BotToken;
	ChatID = env.TGID || ChatID;
	签到结果 = `地址: ${domain}\n账号: ${user.substring(0,1)}****${user.substring(user.length-5)}\nCookie: ${cookie ? '已配置' : '未配置'}\nTGTOKEN: ${BotToken ? '已配置' : '未配置'}`;
}

async function sendMessage(msg = "") {
	const now = new Date();
	const beijingTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
	const formattedTime = beijingTime.toISOString().slice(0, 19).replace('T', ' ');
	const text = encodeURIComponent(`执行时间: ${formattedTime}\n地址: ${domain}\n账号: ${user}\n\n${msg}`);
	console.log('sendMessage:', msg);
	try {
		if (BotToken && ChatID) {
			const url = `https://api.telegram.org/bot${BotToken}/sendMessage?chat_id=${ChatID}&parse_mode=HTML&text=${text}`;
			const res = await fetch(url, { method: 'get' });
			console.log('TG official API status:', res.status);
			return res;
		} else if (ChatID) {
			const url = `https://api.tg.090227.xyz/sendMessage?chat_id=${ChatID}&parse_mode=HTML&text=${text}`;
			return fetch(url, { method: 'get' });
		}
	} catch(e) {
		console.error('sendMessage error:', e.message);
	}
}

// ---- MD5 实现（用于自动计算每日 mtauth）----
function md5(str) {
	function safeAdd(x, y) {
		const lsw = (x & 0xFFFF) + (y & 0xFFFF);
		return (((x >> 16) + (y >> 16) + (lsw >> 16)) << 16) | (lsw & 0xFFFF);
	}
	function bitRotateLeft(num, cnt) { return (num << cnt) | (num >>> (32 - cnt)); }
	function md5cmn(q, a, b, x, s, t) { return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b); }
	function md5ff(a,b,c,d,x,s,t){ return md5cmn((b&c)|((~b)&d),a,b,x,s,t); }
	function md5gg(a,b,c,d,x,s,t){ return md5cmn((b&d)|(c&(~d)),a,b,x,s,t); }
	function md5hh(a,b,c,d,x,s,t){ return md5cmn(b^c^d,a,b,x,s,t); }
	function md5ii(a,b,c,d,x,s,t){ return md5cmn(c^(b|(~d)),a,b,x,s,t); }
	function strToLittleEndian(str) {
		const output = [];
		for (let i = 0; i < str.length * 8; i += 8)
			output[i >> 5] |= (str.charCodeAt(i / 8) & 0xFF) << (i % 32);
		return output;
	}
	function binl2hex(input) {
		const hexTab = '0123456789abcdef';
		let output = '';
		for (let i = 0; i < input.length * 4; i++) {
			output += hexTab.charAt((input[i >> 2] >> ((i % 4) * 8 + 4)) & 0xF) +
				hexTab.charAt((input[i >> 2] >> ((i % 4) * 8)) & 0xF);
		}
		return output;
	}
	function coreMD5(x, len) {
		x[len >> 5] |= 0x80 << (len % 32);
		x[(((len + 64) >>> 9) << 4) + 14] = len;
		let [a, b, c, d] = [1732584193, -271733879, -1732584194, 271733878];
		for (let i = 0; i < x.length; i += 16) {
			let [ol_a, ol_b, ol_c, ol_d] = [a, b, c, d];
			a=md5ff(a,b,c,d,x[i],7,-680876936); d=md5ff(d,a,b,c,x[i+1],12,-389564586); c=md5ff(c,d,a,b,x[i+2],17,606105819); b=md5ff(b,c,d,a,x[i+3],22,-1044525330);
			a=md5ff(a,b,c,d,x[i+4],7,-176418897); d=md5ff(d,a,b,c,x[i+5],12,1200080426); c=md5ff(c,d,a,b,x[i+6],17,-1473231341); b=md5ff(b,c,d,a,x[i+7],22,-45705983);
			a=md5ff(a,b,c,d,x[i+8],7,1770035416); d=md5ff(d,a,b,c,x[i+9],12,-1958414417); c=md5ff(c,d,a,b,x[i+10],17,-42063); b=md5ff(b,c,d,a,x[i+11],22,-1990404162);
			a=md5ff(a,b,c,d,x[i+12],7,1804603682); d=md5ff(d,a,b,c,x[i+13],12,-40341101); c=md5ff(c,d,a,b,x[i+14],17,-1502002290); b=md5ff(b,c,d,a,x[i+15],22,1236535329);
			a=md5gg(a,b,c,d,x[i+1],5,-165796510); d=md5gg(d,a,b,c,x[i+6],9,-1069501632); c=md5gg(c,d,a,b,x[i+11],14,643717713); b=md5gg(b,c,d,a,x[i],20,-373897302);
			a=md5gg(a,b,c,d,x[i+5],5,-701558691); d=md5gg(d,a,b,c,x[i+10],9,38016083); c=md5gg(c,d,a,b,x[i+15],14,-660478335); b=md5gg(b,c,d,a,x[i+4],20,-405537848);
			a=md5gg(a,b,c,d,x[i+9],5,568446438); d=md5gg(d,a,b,c,x[i+14],9,-1019803690); c=md5gg(c,d,a,b,x[i+3],14,-187363961); b=md5gg(b,c,d,a,x[i+8],20,1163531501);
			a=md5gg(a,b,c,d,x[i+13],5,-1444681467); d=md5gg(d,a,b,c,x[i+2],9,-51403784); c=md5gg(c,d,a,b,x[i+7],14,1735328473); b=md5gg(b,c,d,a,x[i+12],20,-1926607734);
			a=md5hh(a,b,c,d,x[i+5],4,-378558); d=md5hh(d,a,b,c,x[i+8],11,-2022574463); c=md5hh(c,d,a,b,x[i+11],16,1839030562); b=md5hh(b,c,d,a,x[i+14],23,-35309556);
			a=md5hh(a,b,c,d,x[i+1],4,-1530992060); d=md5hh(d,a,b,c,x[i+4],11,1272893353); c=md5hh(c,d,a,b,x[i+7],16,-155497632); b=md5hh(b,c,d,a,x[i+10],23,-1094730640);
			a=md5hh(a,b,c,d,x[i+13],4,681279174); d=md5hh(d,a,b,c,x[i],11,-358537222); c=md5hh(c,d,a,b,x[i+3],16,-722521979); b=md5hh(b,c,d,a,x[i+6],23,76029189);
			a=md5hh(a,b,c,d,x[i+9],4,-640364487); d=md5hh(d,a,b,c,x[i+12],11,-421815835); c=md5hh(c,d,a,b,x[i+15],16,530742520); b=md5hh(b,c,d,a,x[i+2],23,-995338651);
			a=md5ii(a,b,c,d,x[i],6,-198630844); d=md5ii(d,a,b,c,x[i+7],10,1126891415); c=md5ii(c,d,a,b,x[i+14],15,-1416354905); b=md5ii(b,c,d,a,x[i+5],21,-57434055);
			a=md5ii(a,b,c,d,x[i+12],6,1700485571); d=md5ii(d,a,b,c,x[i+3],10,-1894986606); c=md5ii(c,d,a,b,x[i+10],15,-1051523); b=md5ii(b,c,d,a,x[i+1],21,-2054922799);
			a=md5ii(a,b,c,d,x[i+8],6,1873313359); d=md5ii(d,a,b,c,x[i+15],10,-30611744); c=md5ii(c,d,a,b,x[i+6],15,-1560198380); b=md5ii(b,c,d,a,x[i+13],21,1309151649);
			a=md5ii(a,b,c,d,x[i+4],6,-145523070); d=md5ii(d,a,b,c,x[i+11],10,-1120210379); c=md5ii(c,d,a,b,x[i+2],15,718787259); b=md5ii(b,c,d,a,x[i+9],21,-343485551);
			a=safeAdd(a,ol_a); b=safeAdd(b,ol_b); c=safeAdd(c,ol_c); d=safeAdd(d,ol_d);
		}
		return [a, b, c, d];
	}
	// 将字符串转为 UTF-8 字节字符串
	const utf8 = unescape(encodeURIComponent(str));
	return binl2hex(coreMD5(strToLittleEndian(utf8), utf8.length * 8));
}

// 计算今日的 mtauth，尝试多种时区格式
function computeDailyMtauth(host) {
	const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
	const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

	// 尝试两个可能的时区：CST(+0800) 和 UTC(+0000)
	const candidates = [];

	// CST 时区版本（北京时间）
	const nowCST = new Date(Date.now() + 8 * 3600 * 1000);
	const y1 = nowCST.getUTCFullYear(), m1 = nowCST.getUTCMonth(), d1 = nowCST.getUTCDate();
	const dow1 = dayNames[new Date(Date.UTC(y1, m1, d1)).getUTCDay()];
	candidates.push({
		label: 'CST',
		str: `${dow1} ${monthNames[m1]} ${String(d1).padStart(2,'0')} ${y1} 00:00:00 GMT+0800 (China Standard Time)`
	});

	// UTC 时区版本
	const nowUTC = new Date();
	const y2 = nowUTC.getUTCFullYear(), m2 = nowUTC.getUTCMonth(), d2 = nowUTC.getUTCDate();
	const dow2 = dayNames[new Date(Date.UTC(y2, m2, d2)).getUTCDay()];
	candidates.push({
		label: 'UTC',
		str: `${dow2} ${monthNames[m2]} ${String(d2).padStart(2,'0')} ${y2} 00:00:00 GMT+0000 (Coordinated Universal Time)`
	});

	// Pacific Daylight Time (UTC-7, DST in effect Mar-Nov)
	const nowPDT = new Date(Date.now() - 7 * 3600 * 1000);
	const y3 = nowPDT.getUTCFullYear(), m3 = nowPDT.getUTCMonth(), d3 = nowPDT.getUTCDate();
	const dow3 = dayNames[new Date(Date.UTC(y3, m3, d3)).getUTCDay()];
	candidates.push({
		label: 'PDT',
		str: `${dow3} ${monthNames[m3]} ${String(d3).padStart(2,'0')} ${y3} 00:00:00 GMT-0700 (Pacific Daylight Time)`
	});

	return candidates.map(c => ({
		label: c.label,
		hash: md5(host + c.str),
		input: host + c.str
	}));
}

// 用新 mtauth 替换 Cookie 字符串中的旧值
function updateCookieMtauth(cookieStr, newMtauth) {
	if (!cookieStr) return cookieStr;
	if (cookieStr.includes('mtauth=')) {
		return cookieStr.replace(/mtauth=[^;]+/, `mtauth=${newMtauth}`);
	}
	return `${cookieStr}; mtauth=${newMtauth}`;
}

async function checkin() {
	try {
		if (!domain) throw new Error('域名未配置');
		if (!cookie) throw new Error('未配置 COOKIE，请在 Cloudflare 环境变量中添加 COOKIE');

		const host = domain.replace(/^https?:\/\//, '');
		const mtauthCandidates = computeDailyMtauth(host);
		console.log('Today mtauth candidates:');
		mtauthCandidates.forEach(c => console.log(`  [${c.label}] ${c.hash}  input="${c.input}"`));

		// 优先用 CST 版本（网站服务器在中国）
		const freshMtauth = mtauthCandidates[0].hash;
		const cookies = updateCookieMtauth(cookie, freshMtauth);
		console.log('Using mtauth:', freshMtauth);

		const checkinRes = await fetch(`${domain}/user/checkin`, {
			method: 'POST',
			headers: {
				'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
				'Accept': 'application/json, text/javascript, */*; q=0.01',
				'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
				'X-Requested-With': 'XMLHttpRequest',
				'Origin': domain,
				'Referer': `${domain}/user`,
				'Cookie': cookies,
			},
		});

		const checkinText = await checkinRes.text();
		console.log('Checkin HTTP status:', checkinRes.status);
		console.log('Checkin response:', checkinText);

		let result;
		try {
			result = JSON.parse(checkinText);
		} catch (e) {
			if (checkinText.includes('已签到')) {
				result = { ret: 2, msg: '今日已签到' };
			} else {
				throw new Error(`签到响应解析失败: ${checkinText.substring(0, 200)}`);
			}
		}

		if (result.ret === 1) {
			签到结果 = `🎉 签到成功\n${result.msg || '获得流量奖励'}`;
		} else if (result.ret === 2) {
			签到结果 = `⚠️ ${result.msg}`;
		} else if (result.msg && (result.msg.includes('登录') || result.msg.includes('Cookie') || result.msg.includes('cookie'))) {
			// mtauth 格式不对，打印所有候选供调试
			const allHashes = mtauthCandidates.map(c => `[${c.label}] ${c.hash}`).join('\n');
			签到结果 = `❌ Cookie 认证失败: ${result.msg}\n\n今日 mtauth 候选值:\n${allHashes}\n\n请从浏览器复制最新 Cookie 更新到 COOKIE 环境变量`;
		} else if (result.msg) {
			签到结果 = `ℹ️ ${result.msg}`;
		} else {
			签到结果 = `📋 ${JSON.stringify(result)}`;
		}

		await sendMessage(签到结果);
		return 签到结果;

	} catch (error) {
		console.error('Error:', error);
		签到结果 = `签到失败: ${error.message}`;
		await sendMessage(签到结果);
		return 签到结果;
	}
}
