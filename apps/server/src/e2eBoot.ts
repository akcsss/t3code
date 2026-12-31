// @ts-nocheck -- throwaway e2e proof
import * as FS from "node:fs"; import * as P from "node:path"; import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts"; import * as K from "./e2eKit.ts"; import * as W from "./e2eWs.ts"; import * as O from "./e2eOc.ts";
export const L = K.LABEL, END = /completed|failed|interrupted|cancelled/;
export async function boot(root, settings, env = {}, before) {
  const ud = P.join(root, "home/userdata"); FS.mkdirSync(ud, { recursive: true }); before?.(ud); const dir = K.repo(P.join(root, "notes"));
  const a = await D.launch(root, { automaticGitFetchInterval: 0, ...settings }, env), p = a.page; p.setDefaultTimeout(20_000); D.addProject(a.home, dir); await a.onboarded(); await K.size(a, 1200, 800); await O.past(p); await p.emulateMedia({ colorScheme: "light" });
  const runs = (t) => W.recs(a.home, "runs", t).sort((x, y) => x.ordinal - y.ordinal), items = (t) => W.recs(a.home, "turn_items", t), reqs = (t) => W.recs(a.home, "runtime_requests", t), over = (s) => END.test(s ?? "");
  const show = async (t) => { await a.go(`#/${a.environmentId}/${encodeURIComponent(t)}`); await sleep(1200); };
  const start = (text, title, prov, model, ...x) => K.start(a.home, dir, text, prov, model, "--title", title, ...x);
  const done = async (t, n, what, ms = 45_000) => { await K.until(() => runs(t).length >= n && over(runs(t).at(-1).status), ms, what); await sleep(1200); };
  const main = () => p.evaluate(() => (document.querySelector("main") ?? document.body).innerText.replace(/\s*\n+\s*/g, " / ")), choice = (x) => p.getByText(x, { exact: true }).filter({ visible: true }).last();
  const say = (s) => out(`${L} ${s}`), shot = (n) => K.shot(p, n), part = (n, f) => K.part(p, n, f);
  return { ...a, p, dir, runs, items, reqs, show, start, done, main, choice, say, shot, part, send: (m) => K.say(p, m), quit: async () => { D.killTree(a); await sleep(1500); } };
}
export const j = JSON.stringify;
export const lines = (f) => { try { return FS.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
/** Copies a scripted agent out of the source folder, runnable, with this machine's node. */
export const agent = (src, to, map = {}) => { FS.mkdirSync(P.dirname(to), { recursive: true }); let s = FS.readFileSync(P.join(import.meta.dirname, src), "utf8").replace("#!/usr/bin/env node", "#!" + process.execPath); for (const [k, v] of Object.entries(map)) s = s.replaceAll(k, v); FS.writeFileSync(to, s, { mode: 0o755 }); return to; };
