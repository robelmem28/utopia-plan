"use client";
import { useEffect, useState } from "react";
import { loadTasks, overdue, Task } from "@/lib/db";

export default function Overview() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { loadTasks().then(setTasks, (e) => setError(e.message)); }, []);
  if (error) return <p className="error">Could not load the overview: {error}. Refresh to try again.</p>;
  if (!tasks) return <p>Loading…</p>;
  const done = tasks.filter((t) => t.done).length;
  const stats = [
    ["Total tasks", tasks.length], ["Completed", done], ["Pending", tasks.length - done],
    ["Overdue", tasks.filter(overdue).length],
    ["Completion", (tasks.length ? Math.round((done / tasks.length) * 100) : 0) + "%"],
  ];
  return (
    <div className="max-w-sm">
      <table><tbody>{stats.map(([k, v]) => <tr key={k}><th>{k}</th><td className="!px-2 text-right">{v}</td></tr>)}</tbody></table>
      {!tasks.length && <p className="mt-2">Add tasks on the Tasks page to see figures here.</p>}
    </div>
  );
}
