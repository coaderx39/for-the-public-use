import { FormEvent, useEffect, useState } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth";
import { doc, getFirestore, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDZIEDwRpOOtYHqwpRlVsgC2AHYMojwoZM",
  authDomain: "realitytracker-3939393939.firebaseapp.com",
  projectId: "realitytracker-3939393939",
  storageBucket: "realitytracker-3939393939.firebasestorage.app",
  messagingSenderId: "522487820920",
  appId: "1:522487820920:web:bbaa9259c1e0694edcb38d",
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const statusRef = doc(db, "serviceControl", "global");

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [paused, setPaused] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser);
    setLoading(false);
  }), []);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(statusRef, (snapshot) => {
      setPaused(snapshot.exists() ? snapshot.data().paused !== false : true);
      setError("");
    }, (err) => {
      console.error(err);
      setError("Access denied. Check that this account is listed as the admin in Firestore Rules.");
    });
  }, [user]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError("Login failed. Check your email and password, and make sure the account exists in Firebase Authentication.");
    }
  }

  async function toggleService() {
    setSaving(true);
    setError("");
    try {
      await setDoc(statusRef, { paused: !paused, updatedAt: serverTimestamp() }, { merge: true });
    } catch (err) {
      console.error(err);
      setError("Could not update service status. Confirm this account is authorized in Firestore Rules.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="screen"><div className="panel">Loading secure admin session…</div></main>;

  if (!user) return (
    <main className="screen">
      <form className="panel login" onSubmit={handleLogin}>
        <div className="eyebrow">PRIVATE ADMIN ACCESS</div>
        <div className="brand-mark">SC</div>
        <h1>Service Control</h1>
        <p className="muted">Sign in to manage platform availability.</p>
        <label>Email address</label>
        <input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
        <label>Password</label>
        <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit">Sign in securely</button>
        <p className="footnote">Admin accounts are created by the project owner in Firebase Authentication.</p>
      </form>
    </main>
  );

  return (
    <main className="screen">
      <section className="panel dashboard">
        <header className="topline">
          <div><div className="eyebrow">CONTROL CENTER</div><h1>Service Control</h1></div>
          <button className="quiet" onClick={() => signOut(auth)}>Sign out</button>
        </header>
        <p className="muted">Signed in as {user.email}</p>
        <div className={`status-card ${paused ? "is-off" : "is-on"}`}>
          <span className="status-dot" />
          <div><div className="status-label">CURRENT SERVICE STATUS</div><strong>{paused ? "SERVICE PAUSED" : "SERVICE ACTIVE"}</strong></div>
        </div>
        <button className={`toggle ${paused ? "turn-on" : "turn-off"}`} onClick={toggleService} disabled={saving}>
          {saving ? "Updating…" : paused ? "TURN SERVICE ON" : "TURN SERVICE OFF"}
        </button>
        <p className="hint">{paused ? "Visitors see the maintenance notice. Your app data remains unchanged." : "The main app is available to visitors."}</p>
        {error && <p className="error">{error}</p>}
        <div className="divider" />
        <p className="footnote">Changes are saved remotely and appear in the main app automatically. No code edit or redeployment is needed.</p>
      </section>
    </main>
  );
}
