// @ts-nocheck -- throwaway e2e proof: the desktop app without waiting for a healthy server
import * as FS from "node:fs"; import * as P from "node:path"; import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts"; import * as K from "./e2eKit.ts";
export async function raw(root, home, extra = {}) {
  for (const d of ["roam", "loc", "ud"]) FS.mkdirSync(P.join(root, d), { recursive: true }); const rt = P.join(home, "userdata", "server-runtime.json"); FS.rmSync(rt, { force: true });
  const app = await D.pw()._electron.launch({ colorScheme: null, executablePath: D.electronExe(), args: ["--use-mock-keychain", "dist-electron/boot.cjs"], cwd: D.desktop, env: D.cleanEnv({ T3CODE_HOME: home, T3CODE_DESKTOP_USER_DATA_DIR: P.join(root, "ud"), APPDATA: P.join(root, "roam"), LOCALAPPDATA: P.join(root, "loc"), T3CODE_DISABLE_AUTO_UPDATE: "true", ...extra }), timeout: 120_000 });
  let log = ""; app.process().stdout?.on("data", (d) => (log += d)); app.process().stderr?.on("data", (d) => (log += d));
  const ready = async () => { try { return (await fetch(JSON.parse(FS.readFileSync(rt, "utf8")).origin + "/.well-known/t3/environment")).ok; } catch { return false; } };
  const texts = async () => { const o = []; for (const w of app.windows()) o.push((await w.evaluate(() => document.body.innerText).catch(() => "")).replace(/\s*\n+\s*/g, " / ").trim()); return o; };
  const look = async (tag) => { const t = await texts(); for (const [i, w] of app.windows().entries()) { out(`${K.LABEL} ${tag} window ${i}: ${t[i].slice(0, 700)}`); await Promise.race([K.shot(w, `${tag}-${i}`), sleep(8000)]).catch(() => {}); } return t; };
  return { app, texts, look, ready, log: () => log, kill: async () => { D.killTree({ app }); await sleep(1500); } };
}
