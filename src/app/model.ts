export const states = [
  "Draft",
  "Ready to send",
  "Submitted",
  "Accepted / processing",
  "Needs correction",
  "Waiting for buyer approval",
  "Payment promised",
  "Paid",
  "Disputed / unclear",
];
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const date = (d: string) =>
  d
    ? new Date(d + "T12:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";
export const money = (n: number, c: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: c,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
export function blank() {
  return {
    id: "",
    demo: false,
    logo: -1,
    client: "",
    ref: "",
    amount: "",
    currency: "USD",
    issued: day(),
    due: "",
    po: "",
    work: "",
    terms: "",
    status: states[0],
    notes: "",
    source: "",
    buyer: "",
    block: "None",
    owner: "",
    promise: "",
    follow: "",
    actions: {} as Record<string, string>,
    reviews: {} as Record<string, string>,
    history: [] as string[],
  };
}
export type Bill = ReturnType<typeof blank>;
export const ok = "Looks OK",
  warn = "Needs attention",
  missing = "Not found",
  ask = "Needs your confirmation";
export type Finding = {
  title: string;
  state: string;
  why: string;
  evidence: string;
  next: string;
};
export function analyze(b: Bill) {
  const lines = b.source
    .split(/\n|;|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const find = (re: RegExp) => lines.find((s) => re.test(s)) || "";
  const list: Finding[] = [];
  function add(
    title: string,
    state: string,
    why: string,
    evidence: string,
    next: string,
  ) {
    list.push({
      title,
      state,
      why,
      evidence: evidence || "No matching text in the supplied sources.",
      next: b.actions?.[title] || next,
    });
  }
  const poPattern =
    /\b(?:p\.?o\.?|purchase order)\s*(?:(?:number|no\.?|ref)\s*)?[:#-]?\s*([a-z]*[-/]?\d[\w/-]*)/i;
  const p = find(poPattern) || find(/\b(?:po|purchase order)\b/i),
    code = p.match(poPattern)?.[1];
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const required =
    !/not |no |optional|don't/i.test(p) &&
    (!!code || /require|must|include|mandatory|need/i.test(p));
  const match =
    code &&
    b.po &&
    norm(code).replace(/^po/, "") === norm(b.po).replace(/^po/, "");
  add(
    "Purchase order (PO)",
    match ? ok : required ? warn : p || b.po ? ask : missing,
    match
      ? "The reference appears to match."
      : code && b.po
        ? "The references may differ."
        : required && !b.po
          ? "The source mentions a required PO or provides a reference. The invoice has none."
          : "The PO requirement could not be verified.",
    `Invoice PO: ${b.po || "blank"}\n${p}`,
    match
      ? "Keep the reference on the invoice."
      : required && !b.po
        ? "Add the correct PO number"
        : "Confirm the PO with the buyer",
  );
  const buyer = find(
      /^(?:buyer|bill to|legal entity|client|billing entity|invoice to|buyer name)\s*[:\-]/i,
    ),
    name = buyer.replace(/^[^:-]+[:-]/, "");
  const same = norm(name) === norm(b.client);
  add(
    "Buyer entity",
    buyer ? (same ? ok : warn) : missing,
    buyer
      ? same
        ? "Buyer names appear consistent."
        : "The billing names may differ."
      : "No labeled buyer found for comparison.",
    `Client: ${b.client}\n${buyer}`,
    same ? "Keep the full billing name." : "Confirm the billing entity",
  );
  const a = find(
    /(?:total|amount|quote|agreed price|value|budget)\s*(?:is|:|-|of)?\s*(?:[A-Z]{3}\s*)?[$£€]?\s*\d/i,
  );
  const value = a.match(
    /(?:total|amount|quote|agreed price|value|budget)\s*(?:is|:|-|of)?\s*(?:[A-Z]{3}\s*)?[$£€]?\s*([\d,.]+)/i,
  )?.[1];
  const diff =
    !!value && Number(value.replaceAll(",", "")) !== Number(b.amount);
  const cur =
    a.match(/\b(USD|CAD|GBP|EUR|AUD|INR|NZD|CHF)\b/i)?.[1]?.toUpperCase() ||
    (a.includes("£") ? "GBP" : a.includes("€") ? "EUR" : "");
  const conflict = diff || (!!cur && cur !== b.currency);
  add(
    "Amount & currency",
    !b.amount ? warn : !value ? missing : conflict ? warn : cur ? ok : ask,
    !b.amount
      ? "Invoice amount is missing."
      : !value
        ? "No labeled total was detected."
        : conflict
          ? "Possible difference in amount or currency."
          : cur
            ? "The labeled total appears consistent."
            : "Numbers match, but check the currency.",
    `Invoice: ${b.currency} ${b.amount || "blank"}\n${a}`,
    !b.amount
      ? "Enter an invoice amount"
      : conflict
        ? "Check amount against quote"
        : "Confirm the total including tax",
  );
  const scope = find(/scope|services|description|line item|deliverable/i);
  add(
    "Scope & line items",
    scope ? ask : missing,
    "Check quantities and deliverables manually.",
    `Description: ${b.work || "blank"}\n${scope}`,
    "Compare work with the agreed scope",
  );
  const t = find(/\bnet\s*\d+|payment terms|payable within/i),
    days = (s: string) => s.match(/(?:net\s*|within\s*)(\d+)/i)?.[1];
  const mismatch = days(t) && days(b.terms) && days(t) !== days(b.terms);
  add(
    "Terms & dates",
    mismatch || !!(b.due && b.issued && b.due < b.issued)
      ? warn
      : !b.due || !b.issued || !t
        ? missing
        : ask,
    mismatch
      ? "The stated payment periods differ."
      : "Check the payment period and when it starts.",
    `Invoice: ${b.terms || "terms blank"} • ${date(b.issued)} → ${date(b.due)}\n${t}`,
    "Check payment terms and dates",
  );
  for (const [label, re, next] of [
    [
      "Supporting documents",
      /time\s*sheet|receipt|proof of|delivery (note|confirmation)|attach|supporting doc|sign.off/i,
      "Check required attachments",
    ],
    [
      "Buyer approval",
      /approv|authori[sz]|sign.off/i,
      "Confirm buyer approval",
    ],
    [
      "Submission channel",
      /portal|submit|upload|send (invoices?|to)/i,
      "Confirm where to submit",
    ],
    [
      "Billing contact",
      /@|accounts payable|billing contact|\bAP\b/i,
      "Confirm the billing contact",
    ],
  ] as const) {
    const s = lines.filter((x) => re.test(x)).join("\n");
    const needed =
      s &&
      /required|must|mandatory|please attach/i.test(s) &&
      !/not required|optional/i.test(s) &&
      ["Supporting documents", "Buyer approval"].includes(label);
    add(
      label,
      needed ? warn : s ? ask : missing,
      s
        ? "Possible instruction found. Completion cannot be verified."
        : "No recognizable instruction found.",
      s,
      next,
    );
  }
  return list.sort(
    (a, b) =>
      [warn, ask, missing, ok].indexOf(a.state) -
      [warn, ask, missing, ok].indexOf(b.state),
  );
}
export function summary(b: Bill) {
  const n = states.indexOf(b.status),
    issue = analyze(b).find((f) => f.state === warn && !b.reviews[f.title]);
  const blocked = b.block === "Confirmed" && n !== 7,
    attention =
      n !== 7 &&
      (blocked ||
        b.block === "Suspected" ||
        [4, 8].includes(n) ||
        (!!issue && n < 2));
  const due = n !== 7 && b.follow && b.follow <= day(7);
  const status =
    n === 7
      ? "Paid"
      : blocked
        ? "Blocked"
        : attention
          ? "Needs attention"
          : n === 3
            ? "Processing"
            : n === 5
              ? "Awaiting approval"
              : b.status;
  const action =
    n === 7
      ? "Payment recorded"
      : b.owner ||
        (blocked || b.block === "Suspected"
          ? b.owner || "Clarify the blocker"
          : issue && n < 2
            ? issue.next
            : [
                "Check payment readiness",
                "Send invoice",
                "Confirm receipt",
                "Track payment",
                "Review buyer feedback",
                "Follow up on approval",
                "Check promised payment",
                "Payment recorded",
                "Clarify the dispute",
              ][n]);
  return {
    status,
    action,
    attention,
    blocked,
    due,
    ready: status === states[1],
  };
}
export function samples() {
  return [
    ["Northwind Studio", 4850, 0, 12, "PO required on every invoice.", ""],
    ["Forma Labs", 3200, 1, 16, "Buyer: Forma Labs\nTotal: USD 3200", ""],
    ["Meridian Group", 12500, 2, -3, "", "", 0],
    ["Layers Design", 2400, 0, 19, "Quote: USD 2800", ""],
    ["Acme Corp", 8750, 5, 6, "Manager approval requested.", "", 2],
    ["Orbit Systems", 5600, 4, 10, "", "Resubmit signed timesheet"],
    ["Pinecrest Co.", 1950, 1, 21, "Total: USD 1950", ""],
    ["Vertex Digital", 6300, 3, 8, "", ""],
    ["Fieldwork", 4200, 7, -8, "", ""],
  ].map((r, i) => {
    const [client, amount, n, offset, source, owner, follow] = r as [
      string,
      number,
      number,
      number,
      string,
      string,
      number?,
    ];
    const status = states[n];
    return {
      ...blank(),
      client,
      amount: String(amount),
      status,
      source,
      owner,
      block: owner ? "Confirmed" : "None",
      buyer: owner
        ? "Invoice rejected. Please include a signed timesheet."
        : "",
      demo: true,
      id: "sample" + i,
      logo: i,
      ref: "INV-" + (1048 - i),
      due: day(offset),
      issued: day(offset - 30),
      terms: "Net 30",
      work: [
        "Brand strategy",
        "Prototype development",
        "Infrastructure audit",
        "Design consultation",
        "Project management",
        "IT support",
        "Site inspection",
        "Software implementation",
        "Research",
      ][i],
      follow: follow === undefined ? "" : day(follow),
      history: [`${date(day(offset - 30))} · Sample case created · ${status}`],
    };
  });
}
export const messages = [
  "Receipt and acceptance",
  "Purchase order or billing entity",
  "Documents or approval",
  "Promised payment",
  "Overdue reminder",
];
export function draft(b: Bill, index: number) {
  const ref = b.ref || "our invoice";
  return `Subject: ${messages[index]} — ${ref}\n\nHello ${b.client} team,\n\nI’m writing about ${ref}${b.amount ? " for " + money(+b.amount, b.currency) : ""}${b.work ? " (" + b.work + ")" : ""}.\n\n${["Could you confirm whether you received the invoice and whether it has been accepted for processing?", "Could you confirm the correct purchase order number" + (b.po ? " (currently " + b.po + ")" : "") + " and the legal name to use for billing?", "Could you let me know which supporting documents or approvals are still needed and where to send them?", b.promise ? "Could you confirm whether payment is on track for the agreed date of " + date(b.promise) + " or share an updated date?" : "Could you confirm the expected payment date?", (b.due ? "The due date on the invoice is " + date(b.due) + ". " : "") + "Could you share a payment update and let me know if anything is holding up processing?"][index]}\n\nMany thanks,`;
}
