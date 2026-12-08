import { FormEvent, useEffect, useState } from "react";

const API = "/api/service-control";

export default function App() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [paused, setPaused] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function refreshStatus() {
    try {
      const response = await fetch(API, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load current status.");
      const data = await response.json();
      setPaused(data.paused !== false);
      setError("");
    } catch {
      setError("Could not connect to the control server. Check its configuration.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refreshStatus(); }, []);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    // Password is verified by the server; no password is stored in the browser.
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, paused }),
      });
      if (response.status === 401) {
        setError("Incorrect password. Please try again.");
        return;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Admin server is not configured yet.");
      }
      setAuthenticated(true);
      setPassword("");
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    }
  }

  async function toggleService() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: sessionPassword, paused: !paused }),
      });
      if (response.status === 401) {
        setAuthenticated(false);
        throw new Error("Admin session expired. Please sign in again.");
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update service status.");
      setPaused(data.paused);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update service status.");
    } finally {
      setSaving(false);
    }
  }

  const [sessionPassword, setSessionPassword] = useState("");
  // Keep the credential only in component memory while this tab is open.
  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, paused }),
      });
      if (response.status === 401) throw new Error("Incorrect password.");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Admin server is not configured yet.");
      setSessionPassword(password);
      setPassword("");
      setAuthenticated(true);
      setPaused(data.paused);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    }
  }

  if (loading) return <main className="screen"><div className="panel">Connecting to service control…</div></main>;

  if (!authenticated) return (
    <main className="screen">
      <form className="panel login" onSubmit={login}>
        <div className="eyebrow">PRIVATE ADMIN ACCESS</div>
        <div className="brand-mark">SC</div>
        <h1>Service Control</h1>
        <p className="muted">Enter your admin password to manage platform availability.</p>
        <label>Admin password</label>
        <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit">Unlock control panel</button>
        <p className="footnote">Private access • Secure server-side verification</p>
      </form>
    </main>
  );

  return (
    <main className="screen">
      <section className="panel dashboard">
        <header className="topline">
          <div><div className="eyebrow">CONTROL CENTER</div><h1>Service Control</h1></div>
          <button className="quiet" onClick={() => { setAuthenticated(false); setSessionPassword(""); }}>Lock panel</button>
        </header>
        <div className={`status-card ${paused ? "is-off" : "is-on"}`}>
          <span className="status-dot" />
          <div><div className="status-label">CURRENT SERVICE STATUS</div><strong>{paused ? "SERVICE PAUSED" : "SERVICE ACTIVE"}</strong></div>
        </div>
        <button className={`toggle ${paused ? "turn-on" : "turn-off"}`} onClick={toggleService} disabled={saving}>
          {saving ? "Updating…" : paused ? "TURN SERVICE ON" : "TURN SERVICE OFF"}
        </button>
        <p className="hint">{paused ? "Visitors see the maintenance notice. App data remains unchanged." : "The main app is available to visitors."}</p>
        {error && <p className="error">{error}</p>}
        <div className="divider" />
        <p className="footnote">Status is saved remotely. No code edits or redeployment are needed for ON/OFF changes.</p>
      </section>
    </main>
  );
}
