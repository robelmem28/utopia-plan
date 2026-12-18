"use client";
import { useEffect, useState } from "react";
import { db, flushAll, iso, save } from "@/lib/db";

type Row = { id: string; done?: boolean; time?: string; date?: string; text?: string; notes?: string };
type Data = Record<string, Row[] | string | undefined>;
type Field = "done" | "time" | "date" | "text" | "notes";
const LABEL = { done: "✓", time: "Time", date: "Date", text: "Item", notes: "Notes" };

export default function Planner() {
  const [view, setView] = useState("Daily");
  const [date, setDate] = useState(iso(new Date()));
  const d = new Date(date + "T12:00");
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const key = view === "Daily" ? "day:" + date : view === "Weekly" ? "week:" + iso(monday) : "month:" + date.slice(0, 7);

  function step(n: number) {
    const x = new Date(d);
    if (view === "Monthly") x.setMonth(x.getMonth() + n, 1);
    else x.setDate(x.getDate() + n * (view === "Weekly" ? 7 : 1));
    setDate(iso(x));
  }
  return (
    <>
      <div className="bar">
        {["Daily", "Weekly", "Monthly"].map((v) => <button key={v} className={v === view ? "on" : ""} onClick={() => setView(v)}>{v}</button>)}
        <button aria-label="Previous" onClick={() => step(-1)}>‹</button>
        <input className="field" type="date" aria-label="Date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button aria-label="Next" onClick={() => step(1)}>›</button>
        <button onClick={() => setDate(iso(new Date()))}>Today</button>
      </div>
      <Sheet key={key} id={key} view={view} monday={monday} />
    </>
  );
}

function Sheet({ id, view, monday }: { id: string; view: string; monday: Date }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    flushAll().then(() => db.from("planner").select("data").eq("key", id).maybeSingle()).then(({ data, error }) => {
      if (!live) return;
      if (error) setError(error.message);
      else setData((data?.data as Data) ?? {});
    });
    return () => { live = false; };
  }, [id, tries]);

  if (!data) return error ? <p className="error">Could not load this plan: {error} <button onClick={() => setTries(tries + 1)}>Try again</button></p> : <p>Loading…</p>;

  function set(name: string, value: Row[] | string) {
    const next = { ...data, [name]: value };
    setData(next);
    save(id, () => db.from("planner").upsert({ key: id, data: next }, { onConflict: "user_id,key" }));
  }

  const list = (name: string, title: string, fields: Field[]) => {
    const rows = (data[name] as Row[]) ?? [];
    const change = (row: Row, patch: Partial<Row>) => set(name, rows.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
    return (
      <section key={name}>
        <h2>{title}</h2>
        <div className="scroll">
          <table style={{ minWidth: fields.length > 3 ? 560 : undefined }}>
            <thead><tr>{fields.map((f) => <th key={f}>{LABEL[f]}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {fields.map((f) => (
                    <td key={f} style={{ width: f === "done" ? 34 : f === "time" || f === "date" ? 130 : undefined }}>
                      {f === "done"
                        ? <input type="checkbox" aria-label="Done" checked={!!r.done} onChange={(e) => change(r, { done: e.target.checked })} />
                        : <input type={f === "time" || f === "date" ? f : "text"} aria-label={LABEL[f]} value={r[f] ?? ""} onChange={(e) => change(r, { [f]: e.target.value })} />}
                    </td>
                  ))}
                  <td style={{ width: 60 }}><button onClick={() => set(name, rows.filter((x) => x.id !== r.id))}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p>Nothing here yet.</p>}
          <button onClick={() => set(name, [...rows, { id: crypto.randomUUID() }])}>+ Add row</button>
        </div>
      </section>
    );
  };
  const area = (name: string, title: string) => (
    <section>
      <h2>{title}</h2>
      <textarea className="field w-full" rows={4} aria-label={title} value={(data[name] as string) ?? ""} onChange={(e) => set(name, e.target.value)} />
    </section>
  );

  if (view === "Daily") return (<>
    {list("schedule", "Schedule", ["time", "text", "notes"])}
    {list("checklist", "Checklist", ["done", "text"])}
    {area("notes", "Notes")}
  </>);
  if (view === "Weekly") return (<>
    {list("goals", "Weekly goals", ["done", "text"])}
    <div className="grid gap-x-4 lg:grid-cols-2">
      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day, i) => {
        const x = new Date(monday);
        x.setDate(x.getDate() + i);
        return list("day" + i, `${day}, ${x.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`, ["done", "text"]);
      })}
    </div>
    {area("review", "Weekly review")}
  </>);
  return (<>
    {list("goals", "Monthly goals", ["done", "text"])}
    {list("dates", "Important dates", ["date", "text"])}
    {list("checklist", "Monthly checklist", ["done", "text"])}
    {area("notes", "Notes")}
  </>);
}
