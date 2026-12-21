"use client";
import { useEffect, useRef, useState, ReactNode } from "react";
import {
  ArrowLeft,
  ChevronDown,
  X,
  Mail,
  Check,
  Copy,
  Pencil,
  Trash2,
  ClipboardCheck,
  History,
  FileText,
} from "lucide-react";
import {
  Bill,
  day,
  date,
  money,
  summary,
  states,
  analyze,
  ok,
  warn,
  messages,
  draft,
} from "./model";
import {
  CircleCheck,
  Clock3,
  CircleAlert,
  Ban,
  Send,
  CheckCheck,
} from "lucide-react";
export function Badge({ b }: { b: Bill }) {
  const s = summary(b);
  const [tone, Icon] = s.blocked
    ? (["red", Ban] as const)
    : s.attention
      ? (["amber", CircleAlert] as const)
      : s.ready
        ? (["green", CircleCheck] as const)
        : b.status === "Paid"
          ? (["green", CheckCheck] as const)
          : b.status === "Submitted"
            ? (["blue", Send] as const)
            : (["gray", Clock3] as const);
  return (
    <span className={"badge " + tone}>
      <Icon size={14} />
      {s.status}
    </span>
  );
}

export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <div className="between">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
type Field = { [K in keyof Bill]: Bill[K] extends string ? K : never }[keyof Bill];
function field(
  b: Bill,
  key: Field,
  label: string,
  type: string | string[] = "text",
  placeholder = "",
) {
  const p = { name: key, defaultValue: b[key], placeholder };
  return (
    <label>
      {label}
      {Array.isArray(type) ? (
        <select {...p}>
          {type.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea {...p} rows={key === "source" ? 6 : 3} />
      ) : (
        <input
          {...p}
          type={type}
          required={key === "client"}
          pattern={key === "client" ? ".*\\S.*" : undefined}
          min={type === "number" ? 0 : undefined}
          max={type === "number" ? 999999999999 : undefined}
          step={type === "number" ? "0.01" : undefined}
        />
      )}
    </label>
  );
}
function formValues(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(
    Array.from(new FormData(e.currentTarget), ([k, v]) => [
      k,
      String(v).trim(),
    ]),
  );
}
export function Case({
  initial: b,
  fresh,
  busy,
  save,
  close,
}: {
  initial: Bill;
  fresh: boolean;
  busy: boolean;
  save: (b: Bill | null) => Promise<boolean>;
  close: () => void;
}) {
  const [editing, edit] = useState(fresh),
    [panel, set] = useState(""),
    [index, choose] = useState(0),
    [text, write] = useState(""),
    [copied, copy] = useState("");
  const mail = useRef<HTMLTextAreaElement>(null);
  function compose(i: number) {
    choose(i);
    write(draft(b, i));
    copy("");
    set("Draft message");
  }
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [editing]);
  async function update(changes: Partial<Bill>, event: string) {
    const next = { ...b, ...changes };
    if (
      await save({
        ...next,
        history: [
          `${date(day())} · ${event}${b.status !== next.status || fresh ? " · " + next.status : ""}`,
          ...b.history,
        ],
      })
    ) {
      edit(false);
      set("");
    }
  }
  const cancel = () => (fresh ? close() : edit(false));
  const checks = analyze(b),
    s = summary(b);
  const review = (title: string, result: string) =>
    update(
      { reviews: { ...b.reviews, [title]: result } },
      title + " · " + (result || "Reopened"),
    );
  const tracking = (
    <>
      <div className="grid">
        {field(b, "status", "Invoice status", states)}
        {field(b, "block", "Blocker", ["None", "Suspected", "Confirmed"])}
      </div>
      <p>
        Submitted means sent, not accepted. Mark paid only after receiving
        payment. Confirm a blocker only with direct evidence.
      </p>
      {field(b, "buyer", "What the buyer said", "area")}
      {field(
        b,
        "owner",
        "Who acts next / action",
        "text",
        "e.g. Alex at accounts payable to approve",
      )}
      <div className="grid">
        {field(b, "promise", "Promised payment", "date")}
        {field(b, "follow", "Next follow-up", "date")}
      </div>
      {field(b, "notes", "Notes", "area")}
    </>
  );
  if (editing)
    return (
      <div className="editor">
        <button className="back" onClick={cancel}>
          <ArrowLeft size={16} />
          Back to {fresh ? "list" : "case"}
        </button>
        <h1>{fresh ? "Add invoice" : "Edit invoice"}</h1>
        <p>
          Check for potential blockers before you send. Only the client name is
          required.
        </p>
        <form
          onSubmit={(e) => {
            const v = formValues(e);
            const reset = [
              "client",
              "source",
              "po",
              "work",
              "amount",
              "currency",
              "terms",
              "issued",
              "due",
            ].some((k) => v[k] !== b[k as Field]);
            update(
              {
                ...v,
                actions: reset ? {} : b.actions,
                reviews: reset ? {} : b.reviews,
              },
              fresh
                ? "Invoice added"
                : reset
                  ? "Details changed · checks refreshed"
                  : "Invoice updated",
            );
          }}
        >
          <section className="paper">
            <h2>Invoice details</h2>
            <div className="grid">
              {field(
                b,
                "client",
                "Client / buyer *",
                "text",
                "Legal billing name",
              )}
              {field(b, "ref", "Invoice number", "text", "INV-1049")}
              {field(b, "amount", "Amount", "number", "0.00")}
              {field(b, "currency", "Currency", [
                "USD",
                "GBP",
                "EUR",
                "CAD",
                "AUD",
                "NZD",
                "INR",
                "CHF",
                "SGD",
                "ZAR",
              ])}
              {field(b, "issued", "Invoice date", "date")}
              {field(b, "due", "Due date", "date")}
              {field(b, "po", "Purchase order (PO) number")}
              {field(b, "terms", "Payment terms", "text", "Net 30")}
              {field(b, "status", "Current status", states)}
              {field(b, "follow", "Next follow-up", "date")}
            </div>
            {field(b, "work", "Description of work or goods", "area")}
            {field(b, "notes", "Notes", "area")}
          </section>
          <section className="paper">
            <h2>Source material</h2>
            <p>
              Paste buyer instructions, emails, purchase orders, quotes or
              contract excerpts. Use one instruction per line and label totals
              and buyer names for clearer matches.
            </p>
            {field(
              b,
              "source",
              "Source text",
              "area",
              "Buyer: Example Ltd\nPO required: PO-281\nTotal: USD 4200\nPlease attach a signed timesheet and submit via the portal.",
            )}
            <p>
              Rule-based suggestions only. Text is saved in this app’s database,
              never sent to third parties.{" "}
              {fresh
                ? ""
                : "Changes to source or billing fields reopen checks."}
            </p>
          </section>
          <div className="buttons">
            <button type="button" className="secondary" onClick={cancel}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              <ClipboardCheck size={18} />
              Check payment readiness
            </button>
          </div>
        </form>
      </div>
    );
  return (
    <>
      <button className="back" onClick={close}>
        <ArrowLeft size={16} />
        Back to list
      </button>
      <div className="caseTitle">
        <div>
          <small>
            {b.ref || "Invoice case"}
            {b.demo ? " · Sample" : ""}
          </small>
          <h1>{b.client}</h1>
        </div>
        <div className="buttons">
          <button className="secondary" onClick={() => edit(true)}>
            <Pencil size={16} />
            Edit invoice
          </button>
          <button className="primary" onClick={() => set("Update tracking")}>
            Update status
          </button>
        </div>
      </div>
      <div className="caseGrid">
        <div>
          <section className="paper focus">
            <Badge b={b} />
            <h2>{b.status !== "Paid" && b.owner ? b.owner : s.action}</h2>
            {b.status !== "Paid" && b.buyer && (
              <blockquote>Buyer: “{b.buyer}”</blockquote>
            )}{" "}
            {b.status !== "Paid" && (
              <button
                className="secondary"
                onClick={() =>
                  compose(
                    b.promise
                      ? 3
                      : b.block !== "None"
                        ? 2
                        : /PO|billing entity/.test(s.action)
                          ? 1
                          : b.due && b.due < day()
                            ? 4
                            : 0,
                  )
                }
              >
                <Mail size={17} />
                Draft message
              </button>
            )}
          </section>
          <section className="paper checks">
            <div className="between">
              <h2>Payment readiness</h2>
              <small>
                {checks.filter((f) => b.reviews[f.title]).length}/
                {checks.length} reviewed
              </small>
            </div>
            <p>
              Rule-based suggestions, not verified facts. Open a check for
              evidence and next steps. Reviewing checks never changes the
              recorded invoice status.
            </p>
            {checks.map((f) => {
              const result = b.reviews[f.title];
              return (
                <details key={f.title}>
                  <summary>
                    <span>{f.title}</span>
                    <span
                      className={
                        "badge " +
                        (result
                          ? result === "Complete"
                            ? "green"
                            : "gray"
                          : f.state === ok
                            ? "green"
                            : f.state === warn
                              ? "amber"
                              : "gray")
                      }
                    >
                      {result === "Complete" && <Check size={14} />}
                      {result || f.state}
                    </span>
                    <ChevronDown size={16} />
                  </summary>
                  <div className="finding">
                    <p>{f.why}</p>
                    <small>Evidence · Invoice fields / pasted text</small>
                    <blockquote>{f.evidence}</blockquote>
                    <strong>Next: {f.next}</strong>
                    <div className="buttons">
                      {result ? (
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => review(f.title, "")}
                        >
                          Reopen
                        </button>
                      ) : (
                        <>
                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() => review(f.title, "Complete")}
                          >
                            Mark complete
                          </button>
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() => review(f.title, "Dismissed")}
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                      <button onClick={() => set("Edit next step: " + f.title)}>
                        Edit next step
                      </button>
                      <button onClick={() => edit(true)}>Edit source</button>
                    </div>
                  </div>
                </details>
              );
            })}
          </section>
        </div>
        <aside>
          <section className="paper">
            <h2>Case file</h2>
            <dl>
              {[
                ["Amount", b.amount ? money(+b.amount, b.currency) : ""],
                ["Issued", date(b.issued)],
                ["Due date", date(b.due)],
                ["Purchase order", b.po],
                ["Terms", b.terms],
                ["Status", b.status],
                ["Blocker", b.block],
                ["Promised date", date(b.promise)],
                ["Follow-up", date(b.follow)],
              ].map(([label, v]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{v || "—"}</dd>
                </div>
              ))}
            </dl>
            <button className="link" onClick={() => set("Update tracking")}>
              Edit tracking & notes
            </button>
          </section>
          <section className="paper">
            <details>
              <summary>
                <FileText size={17} />
                Source & notes
                <ChevronDown size={16} />
              </summary>
              {[
                ["Work", b.work],
                ["Notes", b.notes],
                ["Source text", b.source],
                ["Buyer response", b.buyer],
                ["Next actor", b.owner],
              ].map(([k, v]) => (
                <div key={k}>
                  <strong>{k}</strong>
                  <p className="pre">{v || "Not provided"}</p>
                </div>
              ))}
            </details>
            <details>
              <summary>
                <History size={17} />
                Activity history
                <ChevronDown size={16} />
              </summary>
              {b.history.map((h, i) => (
                <p className="event" key={i}>
                  {h}
                </p>
              ))}
            </details>
          </section>
          <button
            className="back"
            disabled={busy}
            onClick={() => {
              if (confirm("Delete this invoice and its activity history?"))
                save(null);
            }}
          >
            <Trash2 size={15} />
            Delete invoice
          </button>
        </aside>
      </div>
      {panel && (
        <Dialog title={panel} close={() => set("")}>
          {panel.startsWith("Edit next step: ") ? (
            <form
              onSubmit={(e) => {
                const { action } = formValues(e);
                const title = panel.slice(16);
                update(
                  { actions: { ...b.actions, [title]: action } },
                  title + " · Next step: " + action,
                );
              }}
            >
              <label>
                Next action
                <input
                  name="action"
                  required
                  pattern=".*\S.*"
                  maxLength={120}
                  defaultValue={
                    checks.find((f) => f.title === panel.slice(16))?.next
                  }
                />
              </label>
              <button disabled={busy} className="primary">
                Save next step
              </button>
            </form>
          ) : panel === "Update tracking" ? (
            <form
              onSubmit={(e) => {
                const v = formValues(e);
                update(
                  v,
                  [
                    "Tracking updated",
                    v.block !== b.block ? "Blocker: " + v.block : "",
                    v.buyer !== b.buyer ? v.buyer : "",
                    v.owner !== b.owner ? v.owner : "",
                    v.follow !== b.follow ? "Follow-up: " + date(v.follow) : "",
                    v.promise !== b.promise
                      ? "Promised: " + date(v.promise)
                      : "",
                    v.notes !== b.notes ? v.notes : "",
                  ]
                    .filter(Boolean)
                    .join(" · "),
                );
              }}
            >
              {tracking}
              <button className="primary" disabled={busy}>
                Save changes
              </button>
            </form>
          ) : (
            <>
              <label>
                Message type
                <select
                  value={index}
                  onChange={(e) => compose(+e.target.value)}
                >
                  {messages.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Email draft
                <textarea
                  ref={mail}
                  rows={12}
                  value={text}
                  onChange={(e) => {
                    write(e.target.value);
                    copy("");
                  }}
                />
              </label>
              <p>
                Review the details and add your signature. Nothing is sent
                automatically.
              </p>
              <button
                className="primary"
                disabled={!text.trim()}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text);
                    copy("Copied");
                  } catch {
                    mail.current?.select();
                    copy(
                      document.execCommand("copy")
                        ? "Copied"
                        : "Select and copy manually",
                    );
                  }
                }}
              >
                <Copy size={17} />
                {copied || "Copy message"}
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
