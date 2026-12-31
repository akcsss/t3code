// @ts-nocheck -- throwaway e2e proof
import * as Effect from "effect/Effect"; import { DatabaseSync } from "node:sqlite"; import * as NodeSqliteClient from "@t3tools/shared/nodeSqliteClient"; import { runMigrations } from "./persistence/Migrations.ts";
const filename = process.argv[2]!, make = process.argv[3] === "135";
if (make) await Effect.runPromise(runMigrations({ toMigrationInclusive: 135 }).pipe(Effect.provide(NodeSqliteClient.layer({ filename }))) as any);
if (process.argv[3] === "v1") {
  await Effect.runPromise(runMigrations({ toMigrationInclusive: 54 }).pipe(Effect.provide(NodeSqliteClient.layer({ filename }))) as any);
  const d = new DatabaseSync(filename), cols = d.prepare("select name, type, \"notnull\" n, pk, dflt_value v from pragma_table_info('projection_thread_messages')").all() as any[]; d.exec("PRAGMA journal_mode = WAL; BEGIN");
  const use = cols.filter((c) => c.pk || (c.n && c.v === null) || c.name === "text"), q = d.prepare(`insert into projection_thread_messages (${use.map((c) => c.name)}) values (${use.map(() => "?")})`);
  for (let i = 0; i < 15000; i++) q.run(...use.map((c) => c.pk ? `m${i}` : c.name === "text" ? "x".repeat(4000) : /_at$/.test(c.name) ? "2026-12-01T00:00:00.000Z" : c.name === "role" ? "user" : /INT/i.test(c.type) ? 0 : `v${i % 50}`));
  d.exec("COMMIT; PRAGMA wal_checkpoint(TRUNCATE)"); console.log("v1 columns", use.map((c) => c.name).join(","), "rows", (d.prepare("select count(*) n from projection_thread_messages").get() as any).n); d.close(); process.exit(0);
}
const db = new DatabaseSync(filename); console.log("migration", (db.prepare("select max(migration_id) m from effect_sql_migrations").get() as any).m); db.exec("PRAGMA journal_mode = WAL; BEGIN");
const id = (k: string, n: number) => `${k}-${String(n).padStart(32, "0")}`;
const item = db.prepare(`INSERT INTO orchestration_v2_projection_turn_items (turn_item_id, thread_id, run_id, node_id, provider_thread_id, provider_turn_id, ordinal, type, status, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?, 'command_execution', 'completed', '2026-12-01T00:00:00.000Z', ?)`);
const node = db.prepare(`INSERT INTO orchestration_v2_projection_nodes (node_id, thread_id, run_id, root_node_id, kind, status, payload_json) VALUES (?, ?, ?, ?, 'tool_call', 'completed', '{}')`);
const payload = JSON.stringify({ output: "x".repeat(1500) });
for (let n = 0; n < 70_000; n++) { const run = Math.floor(n / 40), t = id("thread", Math.floor(run / 50)); item.run(id("item", n), t, id("run", run), id("node", n), t, id("run", run), n, payload); node.run(id("node", n), t, id("run", run), id("node", run * 40)); }
db.exec("COMMIT; PRAGMA wal_checkpoint(TRUNCATE)"); db.close();
