import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);
export const db = createClient(url || "http://localhost", key || "missing");

export type Task = {
  id: string; done: boolean; name: string; category: string;
  start_date: string | null; due_date: string | null;
  priority: string; status: string; notes: string;
};

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const overdue = (t: Task) => !t.done && !!t.due_date && t.due_date < iso(new Date());

// Supabase returns at most 1000 rows per request, so read in pages.
export async function loadTasks() {
  await flushAll();
  const all: Task[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("tasks").select("*")
      .order("created_at").order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    all.push(...(data as Task[]));
    if (data.length < 1000) return all;
  }
}

// Autosave: waits briefly after typing, then writes one change at a time, in order.
type Job = () => PromiseLike<{ error: { message: string } | null }>;
const jobs = new Map<string, Job>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const failed = new Set<string>();
let chain: Promise<void> = Promise.resolve();
let running = 0;
let listener: (s: string) => void = () => {};
export const onStatus = (f: (s: string) => void) => { listener = f; };
export const unsaved = () => jobs.size + running > 0;

export function save(id: string, job: Job) {
  jobs.set(id, job);
  failed.delete(id);
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(() => flush(id), 500));
  listener("Saving…");
}
export function cancel(id: string) {
  clearTimeout(timers.get(id));
  jobs.delete(id);
  failed.delete(id);
}
function flush(id: string) {
  clearTimeout(timers.get(id));
  const job = jobs.get(id);
  if (!job) return;
  jobs.delete(id);
  running++;
  chain = chain.then(async () => {
    let message = "";
    try { message = (await job()).error?.message ?? ""; }
    catch (e) { message = String(e); }
    running--;
    if (message) {
      if (!jobs.has(id)) { jobs.set(id, job); failed.add(id); }
      listener("Not saved: " + message);
    } else if (!unsaved()) listener("Saved");
  });
}
export function flushAll() {
  [...jobs.keys()].forEach(flush);
  return chain;
}
