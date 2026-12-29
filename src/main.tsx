import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";
import Scene from "./Scene";
import {
  banks,
  codes,
  pad,
  radio,
  tags,
  eventText,
  type World,
} from "./catalog";
const db = createClient(import.meta.env.VITE_URL, import.meta.env.VITE_KEY);
const pass = (localStorage.stationPass ||= Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  (x) => x.toString(16).padStart(2, "0"),
).join(""));
const pages = [
  "Stations",
  "Field guide",
  "Radio",
  "Records",
  "Account",
  "How to play",
];
const nums = Array.from({ length: 10 }, (_, i) => i);
const marks = [
  "M5 12h14M12 5v14",
  "M4 17L12 4l8 13Z",
  "M3 12q5-9 9 0t9 0",
  "M12 2v20M2 12h20M5 5l14 14M5 19L19 5",
  "M3 12Q12 0 21 12Q12 24 3 12M12 10v4",
  "M6 6h12v12H6zM6 6l12 12M6 18L18 6",
  "M12 3l8 9-8 9-8-9z",
  "M4 6h16L4 18h16",
  "M5 4v16m7-12v8m7-12v16",
  "M9 5H4v14h5M15 5h5v14h-5",
];
function Glyph({ id }: { id: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="30"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g transform={"rotate(" + Math.floor((id - 1) / 10) * 17 + " 12 12)"}>
        <path d={marks[(id - 1) % 10]} />
        {id > 10 && (
          <circle cx="12" cy="12" r={2 + (Math.floor(id / 10) % 8)} />
        )}
      </g>
    </svg>
  );
}
let audio: AudioContext | undefined;
function clickTone(i: number) {
  if (localStorage.mute === "yes" || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    const a = audio,
      o = a.createOscillator(),
      g = a.createGain();
    o.frequency.value = 220 + (i % 10) * 43;
    o.frequency.exponentialRampToValueAtTime(58, a.currentTime + 0.09);
    g.gain.value = 0.09;
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.16);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.17);
  } catch {}
}
function App() {
  const [w, set] = useState<World>(),
    [bank, go] = useState(0),
    [page, open] = useState(""),
    [msg, tell] = useState(""),
    [problem, error] = useState(""),
    [busy, setBusy] = useState(false),
    [live, status] = useState(false),
    [email, user] = useState(""),
    [quiet, mute] = useState(localStorage.mute === "yes"),
    [still, freeze] = useState(
      matchMedia("(prefers-reduced-motion:reduce)").matches,
    ),
    [tick, clock] = useState(0),
    [peek, show] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    offset = useRef(0),
    rev = useRef(-1),
    running = useRef(false),
    action = useRef(false),
    queued = useRef(false),
    beat = useRef(false),
    seq = useRef(0);
  async function request(op = "read", n = 0, v = 0) {
    const passive = op === "read" || op === "beat";
    if (passive && (running.current || action.current)) {
      queued.current = true;
      if (op === "beat") beat.current = true;
      return;
    }
    if (!passive && action.current) return;
    if (passive) running.current = true;
    else {
      action.current = true;
      setBusy(true);
      clickTone(n);
      tell("");
    }
    const index = ++seq.current;
    try {
      const { data, error: e } = await db
        .rpc("operate", { op, n, v, ticket: pass })
        .abortSignal(AbortSignal.timeout(14000));
      if (e) throw Error(e.message);
      const next = data as World;
      if (next.rev >= rev.current && (index === seq.current || !passive)) {
        rev.current = next.rev;
        offset.current = next.now - Date.now();
        set(next);
        clock(next.now);
        error("");
        if (!passive) {
          tell(
            next.msg ||
              (op === "press" && !next.me.game
                ? "#" +
                  pad(n) +
                  "  /  " +
                  codes[n - 1] +
                  (next.slots.includes(n) ? "" : " · OFF")
                : op === "file"
                  ? "Observation published"
                  : op === "solve" && !next.me.game
                    ? "Signal decoded"
                    : ""),
          );
          if (op === "press" && next.me.game) {
            show(true);
            setTimeout(() => show(false), 2600);
          }
        }
      }
    } catch (e) {
      const reason = (e as Error).message;
      if (!passive && !/fetch|network|timeout|abort/i.test(reason))
        tell(reason);
      else
        error(
          navigator.onLine
            ? "Signal interrupted. Reconnecting…"
            : "Offline · waiting for a connection",
        );
    } finally {
      if (passive) running.current = false;
      else {
        action.current = false;
        setBusy(false);
      }
      if (queued.current && !running.current && !action.current) {
        queued.current = false;
        const op = beat.current ? "beat" : "read";
        beat.current = false;
        void request(op);
      }
    }
  }
  useEffect(() => {
    let channel: ReturnType<typeof db.channel> | undefined,
      interval: number,
      delay: number,
      alive = true;
    async function init() {
      const { data } = await db.auth.getSession();
      if (!alive) return;
      user(data.session?.user.email || "");
      if (data.session && localStorage.claim === data.session.user.email) {
        await request("claim");
        delete localStorage.claim;
        delete localStorage.stationPass;
      }
      await request("beat");
      if (!alive) return;
      channel = db
        .channel("mountain")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "station_pulse" },
          (x) => {
            if (x.new.rev > rev.current) {
              clearTimeout(delay);
              delay = window.setTimeout(() => request(), 120);
            }
          },
        )
        .subscribe((s) => {
          status(s === "SUBSCRIBED");
          if (s === "SUBSCRIBED") void request();
        });
      interval = window.setInterval(() => request("beat"), 12000);
    }
    void init().catch(() => error("Could not open session. Reload to retry."));
    const online = () => request("beat"),
      offline = () => error("Offline · waiting for a connection");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      alive = false;
      clearTimeout(delay);
      clearInterval(interval);
      if (channel) void db.removeChannel(channel);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);
  useEffect(() => {
    if (!live || problem) {
      const n = setInterval(() => request("beat"), 5000);
      return () => clearInterval(n);
    }
  }, [live, problem]);
  useEffect(() => {
    if (!w?.wait[2]) return;
    const id = setInterval(() => clock(Date.now() + offset.current), 500);
    return () => clearInterval(id);
  }, [w?.wait[2]]);
  useEffect(() => {
    if (page) dialog.current?.showModal();
    else dialog.current?.close();
  }, [page]);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => tell(""), 4300);
    return () => clearTimeout(id);
  }, [msg]);
  const me = w?.me,
    rooms = nums
      .concat(me?.rooms.map((x) => x - 1) || [])
      .sort((a, b) => a - b);
  function move(d: number) {
    go(rooms[(rooms.indexOf(bank) + d + rooms.length) % rooms.length]);
  }
  const ids = nums.map((i) => bank * 10 + i + 1);
  const press = (id: number) =>
    !problem && !busy && me && !me.game && request("press", id);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || page || me?.game || e.altKey || e.ctrlKey || e.metaKey)
        return;
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
      if (/^[0-9]$/.test(e.key)) press(ids[(Number(e.key) + 9) % 10]);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const wait = w && w.wait[2] > tick ? w.wait : null;
  const badges = me
    ? [
        ["First contact", me.found.length > 0],
        ["Cartographer", me.rooms.length > 0],
        ["Synchronist", me.pairs > 0],
        ["Archivist", me.reports > 0],
        ["Decoder", me.wins > 0],
        ["Deep cover", me.rooms.includes(19) && me.rooms.includes(20)],
        ["Centurion", me.found.length >= 100],
        ["All frequencies", me.found.length === 200],
      ]
    : [];
  const feed = w?.feed[0],
    reverse = me && me.game % 20 === 16;
  const sound = () => {
    localStorage.mute = quiet ? "no" : "yes";
    mute(!quiet);
    clickTone(5);
  };
  return (
    <main>
      <header>
        <div className="brand">
          <svg
            viewBox="0 0 46 40"
            width="41"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <path d="M4 35L23 4l19 31H4Zm9-1 10-17 10 17M23 27v8" />
          </svg>{" "}
          NB<span> / </span>200
        </div>
        <nav>
          {pages.map((x, i) => (
            <button key={x} className={"n" + i} onClick={() => open(x)}>
              {i === 5 ? "?" : x}
            </button>
          ))}
        </nav>
        <button onClick={sound} aria-label="Toggle sound">
          {quiet ? "Sound off" : "Sound on"}
        </button>
      </header>
      <section className="land">
        <Scene slots={w?.slots || []} bank={bank} still={still} />
        <div className="hud">
          <span>
            <i className={w && !problem ? "lit" : ""} />
            {problem
              ? "OFFLINE"
              : w
                ? (live ? "LIVE" : "SYNC") + "  /  " + w.online + " ONLINE"
                : "TUNING"}
          </span>
          <button onClick={() => open("Records")}>
            {me ? me.found.length : "—"} / 200 FOUND
          </button>
        </div>
        <h1>
          NOBODY KNOWS
          <br />
          WHAT THIS
          <br />
          <em>BUTTON</em> DOES<span>.</span>
        </h1>
        {wait && (
          <button
            className="sos"
            onClick={() => {
              if (rooms.includes(Math.floor((wait[1] - 1) / 10)))
                go(Math.floor((wait[1] - 1) / 10));
              else open("Stations");
            }}
          >
            OP {pad(wait[0])} needs #{pad(wait[1])} ·{" "}
            {Math.ceil((wait[2] - tick) / 1000)}s
          </button>
        )}
      </section>
      <div className="panel">
        <div className="caption">
          <button onClick={() => move(-1)} aria-label="Previous station">
            ←
          </button>
          <button onClick={() => open("Stations")}>
            <small>STATION {pad(bank + 1).slice(-2)} / 20</small>
            <b>{banks[bank]} ▾</b>
          </button>
          <button onClick={() => move(1)} aria-label="Next station">
            →
          </button>
          <aside>
            {ids.map((id) => (
              <span
                key={id}
                className={me?.found.includes(id) ? "known" : ""}
              />
            ))}
            <small>
              {ids.filter((id) => me?.found.includes(id)).length} / 10
            </small>
          </aside>
        </div>
        <div className="rack">
          {ids.map((id) => (
            <button
              className={
                "switch " +
                (w?.slots.includes(id) ? "on " : "") +
                (me?.found.includes(id) ? "done" : "")
              }
              disabled={!me || !!me.game || !!problem || busy}
              key={id}
              aria-label={"Switch " + pad(id)}
              title={me?.found.includes(id) ? codes[id - 1] : "Unknown signal"}
              onClick={() => press(id)}
            >
              <span>
                <Glyph id={id} />
              </span>
              <small>{pad(id)}</small>
            </button>
          ))}
        </div>
        <div className="readout" role="status">
          <strong>❯</strong>
          {problem ? (
            <button onClick={() => request("beat")}>{problem} Retry</button>
          ) : (
            msg ||
            (!me
              ? "Connecting to the mountain…"
              : !me.found.length
                ? "Press any switch. Watch the sky."
                : feed
                  ? eventText(feed)
                  : "Choose a frequency")
          )}
          <button className="right" onClick={() => open("Radio")}>
            Radio ↗
          </button>
        </div>
        {me?.game ? (
          <div className="game">
            <strong>
              #{pad(me.game)} /{" "}
              {reverse ? "Echo in reverse" : "Remember the signal"}
            </strong>{" "}
            {peek
              ? (reverse ? [...me.challenge].reverse() : me.challenge).join(
                  " · ",
                )
              : "Enter " + me.challenge.length + " more"}
            <div>
              {[1, 2, 3, 4].map((x) => (
                <button
                  key={x}
                  disabled={peek || busy}
                  onClick={() => request("solve", x)}
                >
                  {x}
                </button>
              ))}
              <button onClick={() => request("cancel")}>Quit</button>
            </div>
          </div>
        ) : null}
      </div>
      <footer>
        <span>
          OP {me ? pad(me.callno) : "—"} · {email ? "ACCOUNT" : "GUEST"}
        </span>
        <button onClick={() => open("How to play")}>How to play</button>
        <button onClick={() => freeze(!still)}>
          {still ? "Resume motion" : "Pause motion"}
        </button>
      </footer>
      <dialog ref={dialog} onCancel={() => open("")}>
        <div className="head">
          <h2>{page}</h2>
          <button onClick={() => open("")} aria-label="Close">
            ×
          </button>
        </div>
        {msg && <p role="status">{msg}</p>}
        {page === "Stations" &&
          banks.map((x, i) => (
            <button
              className="row"
              disabled={!rooms.includes(i)}
              key={x}
              onClick={() => {
                go(i);
                open("");
              }}
            >
              {pad(i * 10 + 1)}–{pad(i * 10 + 10)}　
              {rooms.includes(i)
                ? x
                : i < 18
                  ? "Find " + (i - 9) * 10 + " switches"
                  : i === 18
                    ? "Secret • first three digits of π"
                    : "Secret • first three positive Fibonacci terms"}
            </button>
          ))}
        {page === "How to play" && (
          <>
            <p>
              You share this mountain with every connected operator. Each
              station holds ten switches. One stays on per station. Press it
              again to cut power.
            </p>
            <p>
              Use ← → or the station name to travel. Keys 1–9 and 0 trigger the
              switches. Find ten different effects to unlock the Glass Reef.
            </p>
            <p>
              Start with 003, 001, 004. Listen for a hidden station. If the
              receiver asks for an echo, memorize the numbers before they
              disappear. For reverse echoes, start at the end.
            </p>
            <p>
              Paired switches need a second operator within eight seconds.
              Follow the radio call and press the same number. You can reach
              every station alone.
            </p>
            <p>
              Open the Field guide to publish a preset observation after testing
              an effect. The first entry stays in the archive.
            </p>
          </>
        )}
        {page === "Radio" && (
          <>
            <div className="choices">
              {radio.map((x, i) => (
                <button
                  key={x}
                  disabled={busy}
                  onClick={() => request("say", i + 1)}
                >
                  {x}
                </button>
              ))}
            </div>
            {w?.feed.map((f) => (
              <p key={f[0]}>{eventText(f)}</p>
            ))}
          </>
        )}
        {page === "Records" && (
          <>
            <h3>Your patches</h3>
            {badges.map(([x, ok]) => (
              <div className="row" key={String(x)}>
                {ok ? "◆" : "◇"} {x}
              </div>
            ))}
            <h3>Operators / distinct switches</h3>
            {w?.top.map(([n, s]) => (
              <div className="row" key={n}>
                OP {pad(n)}　{String(s)} / 200
              </div>
            ))}
          </>
        )}
        {page === "Field guide" && (
          <>
            <p>{w?.log.length} global discoveries · newest first</p>
            {w?.log.map(([id, num, time, author, tag]) => (
              <details key={id}>
                <summary>
                  #{pad(id)}　{codes[id - 1]}
                </summary>
                <p>
                  First found by OP {pad(num)} ·{" "}
                  {new Date(time).toLocaleString()}
                </p>
                {author && tag ? (
                  <p>
                    OP {pad(author)} / {tags[tag - 1]}
                  </p>
                ) : me?.found.includes(id) ? (
                  <div className="choices">
                    {tags.map((x, i) => (
                      <button
                        key={x}
                        disabled={busy}
                        onClick={() => request("file", id, i + 1)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p>Test this switch before publishing.</p>
                )}
              </details>
            ))}
          </>
        )}
        {page === "Account" && <Account email={email} />}
      </dialog>
    </main>
  );
}
function Account({ email }: { email: string }) {
  const [note, report] = useState(""),
    [working, set] = useState(false);
  if (email)
    return (
      <>
        <p>{email}</p>
        <button
          onClick={async () => {
            await db.auth.signOut({ scope: "local" });
            location.reload();
          }}
        >
          Sign out
        </button>
      </>
    );
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget),
      addr = String(data.get("email")).trim().toLowerCase(),
      password = String(data.get("password"));
    const signup = (ev.nativeEvent as SubmitEvent).submitter?.id === "register";
    set(true);
    try {
      if (signup) localStorage.claim = addr;
      const result = signup
        ? await db.auth.signUp({
            email: addr,
            password,
            options: { emailRedirectTo: location.origin },
          })
        : await db.auth.signInWithPassword({ email: addr, password });
      if (result.error) throw result.error;
      if (result.data.session) location.reload();
      else
        report(
          "Check your email. Confirm, then sign in here to transfer this guest save.",
        );
    } catch (e) {
      report((e as Error).message);
    } finally {
      set(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <p>
        Guests keep their save in this browser. Register to move it to a new
        account. Signing into an existing account opens its separate save.
      </p>
      <input
        type="email"
        required
        placeholder="Email"
        name="email"
        aria-label="Email"
      />
      <input
        type="password"
        minLength={10}
        required
        name="password"
        placeholder="Password · 10+ characters"
        aria-label="Password"
      />
      <button disabled={working} id="register">
        Register
      </button>
      <button disabled={working}>Sign in</button>
      <p>{note}</p>
    </form>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
