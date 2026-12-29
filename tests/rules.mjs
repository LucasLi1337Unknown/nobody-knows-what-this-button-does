import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(
  `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;create publication supabase_realtime;`,
);
for (const f of readdirSync("supabase/migrations").sort())
  await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
const call = async (op, n = 0, t = "a", v = 0) =>
  (
    await db.query("select public.operate($1,$2,$3,$4) as state", [
      op,
      n,
      v,
      t.repeat(64),
    ])
  ).rows[0].state;
const play = async (...args) => {
  await db.exec("update station.operators set acted=null");
  return call(...args);
};
await db.exec("set role anon");
await assert.rejects(db.query("select * from station.operators"));
await assert.rejects(db.query("update public.station_pulse set rev=7"));
await call("beat");
assert.equal((await call("beat", 0, "b")).online, 2);
await assert.rejects(call("press", 101), /sealed/);
await assert.rejects(call("press", 201), /Invalid/);
await assert.rejects(call("file", 2, "a", 1), /first/);
assert.match((await call("press", 8)).msg, /rain/);
await assert.rejects(call("press", 1), /spring/);
await db.exec("reset role");
for (const t of ["a", "b"])
  for (const i of [3, 1, 4, 1, 1, 2]) await play("press", i, t);
for (let i = 1; i <= 200; i++) {
  if (i % 20 === 8) await play("press", 3);
  if (i % 20 === 19) await play("press", 2);
  let s = await play("press", i);
  if (s.me.game) for (const x of s.me.challenge) s = await play("solve", x);
  if (s.msg.includes("Another")) {
    assert(!s.me.found.includes(i));
    await play("press", i, "b");
    s = await call("read");
  }
  assert(s.me.found.includes(i), "missing " + i);
  if (i <= 100 && ![6, 16, 46, 76, 10, 40, 70, 100].includes(i)) {
    if (i % 20 === 8) await play("press", 3);
    if (i % 20 === 19) await play("press", 2);
    await play("press", i, "b");
  }
}
const s = await play("file", 3, "a", 1);
assert.equal(s.log.length, 200);
assert.equal(s.me.rooms.length, 10);
assert.equal(s.me.pairs, 7);
assert.equal(s.me.wins, 8);
assert.equal(s.me.reports, 1);
await db.exec(
  "set request.jwt.claim.sub='11111111-1111-1111-1111-111111111111'",
);
assert.equal((await call("claim")).me.found.length, 200);
await db.close();
console.log(
  "All 200 switches, co-op, puzzles, reports, permissions, cooldowns and claim passed",
);
