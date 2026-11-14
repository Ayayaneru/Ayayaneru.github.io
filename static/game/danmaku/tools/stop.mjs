// 停掉后台服务器：npm run stop
// 靠 serve.mjs 启动时写的 .server.pid，不靠 pkill 猜进程名。
import { readFileSync, rmSync } from 'node:fs';

const file = new URL('../.server.pid', import.meta.url);
let pid = 0;
try {
  pid = Number(readFileSync(file, 'utf8').trim());
} catch {
  pid = 0;
}

if (!pid) {
  console.log('没有找到 .server.pid，可能本来就没在运行。');
  process.exit(0);
}

try {
  process.kill(pid, 'SIGTERM');
  console.log(`已发送停止信号给 pid ${pid}`);
} catch (err) {
  console.log(`停止失败：${err.message}（进程可能已经退出了）`);
}
try {
  rmSync(file, { force: true });
} catch {}
