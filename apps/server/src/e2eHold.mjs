// preload: the server stops right after the disk check has written its 1 MiB, before it closes the file, so it can be killed there
import fs from "node:fs"; import { syncBuiltinESMExports } from "node:module";
const w = fs.writeFileSync; fs.writeFileSync = function (f, d) { const r = w.apply(this, arguments); if (typeof f === "number" && d?.length === 1048576) { w(process.env.E2E_HELD, String(process.pid)); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60_000); } return r; }; syncBuiltinESMExports();
