"use client";
import { useEffect, useState } from "react";
import { cancel, db, flushAll, loadTasks, overdue, save, Task } from "@/lib/db";

const PRIORITY = ["High", "Medium", "Low"];
const STATUS = ["Not started", "In progress", "Done"];

export default function Tasks() {
  const [rows, setRows] = useState<Task[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const load = () => { setError(""); loadTasks().then(setRows, (e) => setError(e.message)); };
  useEffect(load, []);

  function edit(task: Task, patch: Partial<Task>) {
    const next = { ...task, ...patch };
    if (patch.done !== undefined) next.status = patch.done ? "Done" : "Not started";
    else if (patch.status !== undefined) next.done = patch.status === "Done";
    setRows((r) => r!.map((t) => (t.id === next.id ? next : t)));
    const { id, ...values } = next;
    save(id, () => db.from("tasks").update(values).eq("id", id));
  }
  async function add() {
    setError("");
    const { data, error } = await db.from("tasks").insert({}).select().single();
    if (error) return setError("Could not add the task: " + error.message);
    setQuery(""); setFilter("All");
    setRows((r) => [...r!, data as Task]);
  }
  async function remove(task: Task) {
    if (!confirm(`Delete "${task.name || "this task"}"?`)) return;
    cancel(task.id);
    await flushAll();
    const { error } = await db.from("tasks").delete().eq("id", task.id);
    if (error) return setError("Could not delete the task: " + error.message);
    setRows((r) => r!.filter((t) => t.id !== task.id));
  }
  function sort(by: string) {
    const value = (t: Task) =>
      by === "priority" ? String(PRIORITY.indexOf(t.priority))
      : by === "status" ? String(STATUS.indexOf(t.status))
      : t[by as "due_date" | "start_date"] || "9999";
    setRows((r) => [...r!].sort((a, b) => value(a).localeCompare(value(b))));
  }

  if (!rows) return error ? <p className="error">Could not load tasks: {error} <button onClick={load}>Try again</button></p> : <p>Loading tasks…</p>;
  const shown = rows.filter((t) =>
    (filter === "All" || t.done === (filter === "Completed")) &&
    `${t.name} ${t.category} ${t.notes}`.toLowerCase().includes(query.toLowerCase()));

  const cell = (t: Task, k: "name" | "category" | "notes" | "start_date" | "due_date", label: string, type = "text") => (
    <td><input type={type} aria-label={label} value={t[k] ?? ""}
      onChange={(e) => edit(t, { [k]: type === "date" ? e.target.value || null : e.target.value })} /></td>
  );
  const choice = (t: Task, k: "priority" | "status", options: string[]) => (
    <td><select aria-label={k} value={t[k]} onChange={(e) => edit(t, { [k]: e.target.value })}>
      {options.map((o) => <option key={o}>{o}</option>)}</select></td>
  );

  return (
    <>
      <div className="bar">
        <button onClick={add}>+ Add task</button>
        <input className="field" type="search" placeholder="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label="Filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All</option><option>Pending</option><option>Completed</option>
        </select>
        <select className="field" aria-label="Sort" value="" onChange={(e) => sort(e.target.value)}>
          <option value="" disabled>Sort by…</option>
          <option value="due_date">Due date</option><option value="start_date">Start date</option>
          <option value="priority">Priority</option><option value="status">Status</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="scroll">
        <table style={{ minWidth: 1000 }}>
          <thead><tr>{["✓", "Task name", "Category", "Start date", "Due date", "Priority", "Status", "Notes", ""].map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t.id} className={overdue(t) ? "late" : ""} title={overdue(t) ? "Overdue" : undefined}>
                <td style={{ width: 34 }}><input type="checkbox" aria-label="Completed" checked={t.done} onChange={(e) => edit(t, { done: e.target.checked })} /></td>
                {cell(t, "name", "Task name")}
                {cell(t, "category", "Category")}
                {cell(t, "start_date", "Start date", "date")}
                {cell(t, "due_date", "Due date", "date")}
                {choice(t, "priority", PRIORITY)}
                {choice(t, "status", STATUS)}
                {cell(t, "notes", "Notes")}
                <td style={{ width: 60 }}><button onClick={() => remove(t)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p>{rows.length ? "No tasks match your search or filter." : "No tasks yet. Select “+ Add task” to start."}</p>}
    </>
  );
}
