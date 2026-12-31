// @ts-nocheck -- throwaway e2e proof: starts the desktop app without waiting for its server, so a failed start can be looked at
import * as FS from "node:fs"; import * as P from "node:path"; import * as D from "./e2eDesk.ts"; import { sleep } from "./e2eSrv.ts";
export async function boot(root, home, extra = {}) {
  const runtime = P.join(home, "userdata", "server-runtime.json"); FS.rmSync(runtime, { force: true });
  const app = await D.pw()._electron.launch({ executablePath: D.electronExe(), colorScheme: null, args: ["--use-mock-keychain", "dist-electron/boot.cjs"], cwd: D.desktop, env: D.cleanEnv({ T3CODE_HOME: home, T3CODE_DESKTOP_USER_DATA_DIR: P.join(root, "ud"), T3CODE_DISABLE_AUTO_UPDATE: "true", ...extra }), timeout: 120_000 });
  let log = ""; app.process().stdout?.on("data", (d) => (log += d)); app.process().stderr?.on("data", (d) => (log += d));
  const read = async (p) => (await p.evaluate(() => document.body.innerText).catch((e) => "?" + String(e).slice(0, 80))).replace(/\s*\n+\s*/g, " / ");
  const windows = async () => Promise.all(app.windows().map(async (p) => ({ p, t: await read(p) })));
  const ready = async () => { try { return (await fetch(JSON.parse(FS.readFileSync(runtime, "utf8")).origin + "/.well-known/t3/environment")).ok; } catch { return false; } };
  const recovery = async () => (await windows()).find((w) => /could not start/i.test(w.t));
  return { app, windows, ready, recovery, log: () => log, state: () => JSON.parse(FS.readFileSync(runtime, "utf8")), close: async () => { let pid; try { pid = JSON.parse(FS.readFileSync(runtime, "utf8")).pid; } catch {} await Promise.race([app.close().catch(() => {}), sleep(12_000)]); try { app.process().kill("SIGKILL"); } catch {} if (pid) try { process.kill(pid, "SIGKILL"); } catch {} } };
}
