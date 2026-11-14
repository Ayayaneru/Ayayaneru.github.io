// 查服务器状态：npm run status
// 不依赖 ps / ss（proot 里这俩不可靠），直接发一个真实请求看有没有人应答。
import { readFileSync } from 'node:fs';

const PORT = Number(process.env.PORT || process.argv[2] || 5173);
const url = `http://127.0.0.1:${PORT}/`;

let pid = '';
try {
  pid = readFileSync(new URL('../.server.pid', import.meta.url), 'utf8').trim();
} catch {}

const t0 = Date.now();
try {
  const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
  const ms = Date.now() - t0;
  console.log(`✅ 运行中  ${url}`);
  console.log(`   HTTP ${res.status} · ${res.headers.get('content-type')} · ${ms}ms${pid ? ` · pid ${pid}` : ''}`);
} catch (err) {
  console.log(`❌ 没在运行  ${url}`);
  console.log(`   原因：${err.message}`);
  console.log('   启动：cd danmaku && npm start');
  process.exitCode = 1;
}
