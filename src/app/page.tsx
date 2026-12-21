"use client";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Files,
  CalendarClock,
  ChevronDown,
  Plus,
  Search,
  SlidersHorizontal,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  CircleHelp,
  Layers,
  Triangle,
  Orbit,
  Mountain,
  Hexagon,
  Asterisk,
  Flower,
  Command,
  Box,
  ArrowRight,
  CalendarDays,
  Settings2,
  X,
} from "lucide-react";
import {
  Bill,
  blank,
  day,
  date,
  money,
  samples,
  summary,
  states,
} from "./model";
import { Case, Dialog, Badge } from "./case";
const nav = ["Overview", "Invoices", "Follow-ups"];
const icons = [LayoutDashboard, Files, CalendarClock];
const groups = [
  "Needs attention",
  "Ready to send",
  "Follow-ups due",
  "Outstanding",
  "Blocked",
];
function Logo({ b }: { b: Bill }) {
  const Mark = [
    Asterisk,
    Hexagon,
    Triangle,
    Layers,
    Command,
    Orbit,
    Mountain,
    Box,
    Flower,
  ][b.logo];
  return (
    <span aria-hidden className={"mark m" + b.logo}>
      {Mark ? (
        <Mark size={24} strokeWidth={b.logo === 0 ? 3.8 : 2.4} />
      ) : (
        b.client[0]?.toUpperCase()
      )}
    </span>
  );
}
export default function Home() {
  const [data, setData] = useState<Bill[]>([]),
    [version, setVersion] = useState(-1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [tab, setTab] = useState(0),
    [q, query] = useState(""),
    [filter, setFilter] = useState(""),
    [panel, show] = useState(""),
    [opened, open] = useState<Bill | null>(null),
    [sort, setSort] = useState("Recent first");
  useEffect(() => {
    let active = true;
    fetch("/api/workspace")
      .then((r) => r.json())
      .then((d) => {
        if (active) {
          setData(d.version ? d.records : samples());
          setVersion(d.version);
          setNotice(
            d.storage === "unconfigured"
              ? "Preview mode: no database is connected, so changes you make here won’t be saved."
              : d.storage === "unavailable"
                ? "Workspace storage is offline, so changes won’t be saved. Sample invoices are shown."
                : "",
          );
        }
      })
      .catch(() => setError("Could not load your workspace. Reload to retry."));
    return () => {
      active = false;
    };
  }, []);
  async function save(next: Bill[]) {
    if (busy) return false;
    setBusy(true);
    try {
      const r = await fetch("/api/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, records: next }),
      });
      if (!r.ok) {
        const fallback =
          r.status === 409
            ? "Workspace changed in another tab. Reload before saving."
            : "Could not save. Please try again.";
        const body = await r.json().catch(() => null);
        throw new Error(
          typeof body?.error === "string" ? body.error : fallback,
        );
      }
      setData(next);
      setVersion(version + 1);
      return true;
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not save");
      return false;
    } finally {
      setBusy(false);
    }
  }
  function go(t: number, f = "") {
    setTab(t);
    query("");
    setFilter(f);
    setSort(t === 2 ? "Follow-up date" : "Recent first");
    show("");
    open(null);
  }
  const rows = data.map((b) => ({ b, ...summary(b) }));
  const counts = [
    rows.filter((r) => r.attention).length,
    rows.filter((r) => r.ready).length,
    rows.filter((r) => r.due).length,
  ];
  const blocked = rows.filter((r) => r.blocked).length;
  const totals: Record<string, number> = {};
  for (const b of data)
    if (b.status !== "Paid" && b.amount)
      totals[b.currency] = (totals[b.currency] || 0) + Number(b.amount);
  const shown = rows
    .filter(
      ({ b, attention, ready, due, blocked }) =>
        (tab !== 2 || (b.follow && b.status !== "Paid")) &&
        (!filter ||
          ([attention, ready, due, b.status !== "Paid", blocked][
            groups.indexOf(filter)
          ] ??
            b.status === filter)) &&
        `${b.client} ${b.ref} ${b.po}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort(({ b: a }, { b }) =>
      sort === "Client A–Z"
        ? a.client.localeCompare(b.client)
        : sort === "Recent first"
          ? 0
          : sort === "Due date"
            ? (a.due || "z").localeCompare(b.due || "z")
            : (a.follow || "z").localeCompare(b.follow || "z"),
    );
  const add = () => open({ ...blank(), id: crypto.randomUUID() });
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => go(0)}>
            <svg
              width="36"
              height="38"
              viewBox="0 0 36 38"
              fill="none"
              aria-hidden
            >
              <path
                d="M5 29H3V5a3 3 0 013-3h18"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M8 9Q8 6 11 6H24L34 16V32Q34 35 31 35H11Q8 35 8 32Z"
                fill="currentColor"
              />
              <path d="M24 6v8q0 2 2 2h8" fill="#91bea4" />
              <path
                d="m14 22 5 5 9-10"
                stroke="white"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            ClearToBill
          </button>
          <nav>
            {nav.map((label, i) => {
              const I = icons[i];
              return (
                <button
                  key={label}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <I size={18} />
                  {label}
                  {i === 2 && counts[2] > 0 && <small>{counts[2]}</small>}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              aria-label="Help"
              title="Help"
              onClick={() => show("How it works")}
            >
              <CircleHelp size={21} />
            </button>
            <button
              aria-label="Workspace settings"
              onClick={() => show("Workspace")}
            >
              <span className="avatar">JD</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {version >= 0 && notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {version < 0 ? (
          <p>{error || "Loading workspace…"}</p>
        ) : opened ? (
          <Case
            key={opened.id}
            initial={opened}
            fresh={!data.some((b) => b.id === opened.id)}
            busy={busy}
            close={() => open(null)}
            save={async (b) => {
              if (
                await save(
                  b
                    ? [b, ...data.filter((x) => x.id !== b.id)]
                    : data.filter((x) => x.id !== opened.id),
                )
              ) {
                open(b);
                return true;
              }
              return false;
            }}
          />
        ) : (
          <>
            <div className="heading">
              <h1>{nav[tab]}</h1>
              <button className="primary" onClick={add}>
                <Plus size={19} />
                Add invoice
              </button>
            </div>
            {!tab && (
              <section className="overview">
                {[CircleAlert, CircleCheck, CalendarClock].map((Icon, i) => (
                  <button
                    className="metric"
                    key={i}
                    onClick={() => go(i === 2 ? 2 : 1, groups[i])}
                  >
                    <span className={"disc " + ["amber", "green", "blue"][i]}>
                      <Icon size={24} />
                    </span>
                    <span>
                      {groups[i]}
                      <strong>{counts[i]}</strong>
                    </span>
                  </button>
                ))}
                <button
                  className="metric total"
                  onClick={() => go(1, groups[3])}
                >
                  <span>
                    Total outstanding
                    <strong
                      className={Object.keys(totals).length > 1 ? "mixed" : ""}
                    >
                      {Object.keys(totals).length
                        ? Object.entries(totals).map(([k, n]) => (
                            <span key={k}>{money(+n.toFixed(2), k)}</span>
                          ))
                        : "$0"}
                    </strong>
                  </span>
                </button>
              </section>
            )}
            {!tab && data.some((b) => b.demo) && data.some((b) => !b.demo) && (
              <p className="mixedNote">
                Overview includes sample invoices.{" "}
                <button className="link" onClick={() => show("Workspace")}>
                  Manage samples
                </button>
              </p>
            )}
            <div className="listhead">
              <h2>
                {tab === 0
                  ? "Recent invoices"
                  : tab === 1
                    ? "All invoices"
                    : "Scheduled follow-ups"}
              </h2>
              <div className="controls">
                <label className="search">
                  <Search size={18} />
                  <input
                    type="search"
                    placeholder="Search invoices..."
                    aria-label="Search invoices"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                </label>
                <button className="secondary" onClick={() => show("Filters")}>
                  <SlidersHorizontal size={16} />
                  Filters
                  {filter ||
                  sort !== (tab === 2 ? "Follow-up date" : "Recent first")
                    ? " •"
                    : ""}
                </button>
              </div>
            </div>
            {tab === 2 && (
              <p>
                Due includes overdue follow-ups and the next 7 days. Open a case
                to reschedule or clear a date.
              </p>
            )}
            {filter && (
              <button
                className="badge green chip"
                onClick={() => setFilter("")}
              >
                {filter}
                <X size={14} />
              </button>
            )}
            <section className="table">
              <div className="row labels">
                <span>Client</span>
                <span>Amount</span>
                <span>Status</span>
                <span>Next action</span>
                <span>{tab === 2 ? "Follow-up" : "Due date"}</span>
              </div>
              {shown.map(({ b, action }) => (
                <button className="row" key={b.id} onClick={() => open(b)}>
                  <span className="client">
                    <Logo b={b} />
                    <span>
                      {b.client}
                      <small>{b.ref || "No reference"}</small>
                    </span>
                  </span>
                  <span className="amount">
                    {b.amount ? money(+b.amount, b.currency) : "—"}
                  </span>
                  <span>
                    <Badge b={b} />
                  </span>
                  <span className="action">{action}</span>
                  <span className="date">
                    {tab === 2
                      ? b.follow === day()
                        ? "Today"
                        : date(b.follow)
                      : date(b.due)}
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
              {!shown.length && (
                <div className="empty">
                  <Files />
                  <h3>
                    {filter || q
                      ? "No matching invoices"
                      : tab === 2
                        ? "No scheduled follow-ups"
                        : "No invoices yet"}
                  </h3>
                  <p>
                    {q || filter
                      ? "Try a different search or clear your filters."
                      : tab === 2
                        ? "Set a follow-up date inside an invoice case."
                        : "Add an invoice to check it against buyer instructions."}
                  </p>
                  <button
                    className="secondary"
                    onClick={() =>
                      filter || q ? go(tab) : tab === 2 ? go(1) : add()
                    }
                  >
                    {filter || q
                      ? "Clear filters"
                      : tab === 2
                        ? "View invoices"
                        : "Add invoice"}
                  </button>
                </div>
              )}
            </section>
            <footer>
              <span>
                {shown.length} of{" "}
                {tab === 2
                  ? rows.filter((r) => r.b.follow && r.b.status !== "Paid")
                      .length
                  : data.length}{" "}
                invoices
              </span>
              {tab === 0 ? (
                <button onClick={() => go(1)}>
                  View all invoices <ArrowRight size={15} />
                </button>
              ) : (
                <button onClick={() => show("Workspace")}>
                  <Settings2 size={15} />
                  Workspace
                </button>
              )}
            </footer>
            {tab === 0 && (
              <div className="foot">
                <button onClick={() => go(1, groups[4])}>
                  {blocked} confirmed blocker{blocked !== 1 ? "s" : ""}
                </button>
                <button onClick={() => show("Workspace")}>
                  {data.some((b) => b.demo)
                    ? "Manage sample data"
                    : "Workspace settings"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      {panel && (
        <Dialog title={panel} close={() => show("")}>
          {panel === "Filters" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                setFilter(String(d.get("filter")));
                setSort(String(d.get("sort")));
                show("");
              }}
            >
              <label>
                Show
                <select name="filter" defaultValue={filter}>
                  <option value="">All statuses</option>
                  {[...new Set([...groups, ...states])].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select name="sort" defaultValue={sort}>
                  {[
                    "Recent first",
                    "Due date",
                    "Follow-up date",
                    "Client A–Z",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <div className="buttons">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => go(tab)}
                >
                  Reset
                </button>
                <button className="primary">Apply filters</button>
              </div>
            </form>
          ) : panel === "Workspace" ? (
            <>
              <h3>JD · Personal workspace</h3>
              <p>
                Invoices are stored in this app’s database and linked to this
                browser by a cookie. Clearing cookies loses access. Use a
                private device. No documents go to external services.
              </p>
              <h3>Sample data</h3>
              <p>
                {data.filter((b) => b.demo).length} sample invoices. Reset
                replaces sample cases only, including edits. Your own cases are
                kept.
              </p>
              <div className="buttons">
                {[false, true].map((x) => (
                  <button
                    key={String(x)}
                    className={x ? "primary" : "secondary"}
                    disabled={busy || (!x && !data.some((b) => b.demo))}
                    onClick={async () => {
                      if (
                        confirm(`${x ? "Reset" : "Clear"} sample invoices?`) &&
                        (await save([
                          ...data.filter((b) => !b.demo),
                          ...(x ? samples() : []),
                        ]))
                      )
                        go(0);
                    }}
                  >
                    {x ? "Reset" : "Clear"} samples
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3>Before you send</h3>
              <p>
                Add an invoice and paste the buyer’s instructions. Simple rules
                compare fields with labeled text. Open a check to see the source
                and decide what to do. Suggestions are not verification or a
                guarantee of payment.
              </p>
              <h3>After submission</h3>
              <p>
                Update the case when the buyer responds. Only mark it paid when
                you receive payment. Set a follow-up date and draft a message to
                copy into your email app.
              </p>
              <h3>Reading the overview</h3>
              <p>
                Attention includes possible issues and confirmed blockers.
                Follow-ups include overdue dates and the next 7 days.
                Outstanding totals include all unpaid cases, even drafts,
                grouped by currency.
              </p>
              <button className="secondary" onClick={() => show("Workspace")}>
                Manage sample data
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
