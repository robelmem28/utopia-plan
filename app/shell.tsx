"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { configured, db, flushAll, onStatus, unsaved } from "@/lib/db";

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [status, setStatus] = useState("");

  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", localStorage.theme === "dark"); } catch {}
    onStatus(setStatus);
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s?.user.id ?? null));
    const leave = (e: BeforeUnloadEvent) => { if (unsaved()) { flushAll(); e.preventDefault(); } };
    const hide = () => { flushAll(); };
    window.addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  function theme() {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.theme = dark ? "dark" : "light"; } catch {}
  }
  async function signOut() {
    await flushAll();
    if (unsaved() && !confirm("Some changes are not saved. Sign out anyway?")) return;
    await db.auth.signOut();
    location.reload();
  }

  if (!configured) return <p className="p-4 error">Supabase is not set up. Add the two environment variables from README.md, then redeploy.</p>;
  if (user === undefined) return <p className="p-4">Loading…</p>;
  if (!user) return <SignIn />;
  return (
    <div className="p-3">
      <nav className="bar">
        <b className="mr-2">LifeOS</b>
        {[["/", "Tasks"], ["/planner", "Planner"], ["/overview", "Overview"]].map(([href, label]) => (
          <Link key={href} href={href} className={"field " + (path === href ? "on" : "")}>{label}</Link>
        ))}
        <span className="ml-auto" />
        <button onClick={theme}>Light / dark</button>
        <button onClick={signOut}>Sign out</button>
      </nav>
      <div role="status" className={"h-5 " + (status.startsWith("Not") ? "error" : "")}>
        {status} {status.startsWith("Not") && <button onClick={() => { setStatus("Saving…"); flushAll(); }}>Retry</button>}
      </div>
      <main key={user}>{children}</main>
    </div>
  );
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function go(create: boolean) {
    setMessage("Please wait…");
    const creds = { email, password };
    const { data, error } = create
      ? await db.auth.signUp({ ...creds, options: { emailRedirectTo: location.origin } })
      : await db.auth.signInWithPassword(creds);
    setMessage(error ? error.message : create && !data.session ? "Check your email to confirm your account, then sign in." : "");
  }
  return (
    <form className="mx-auto mt-16 flex max-w-xs flex-col gap-2 p-3" onSubmit={(e) => { e.preventDefault(); go(false); }}>
      <b>Sign in to LifeOS</b>
      <input className="field" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="field" type="password" required minLength={6} placeholder="Password (6+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button>Sign in</button>
      <button type="button" onClick={(e) => { if (e.currentTarget.form!.reportValidity()) go(true); }}>Create account</button>
      <p role="status">{message}</p>
    </form>
  );
}
