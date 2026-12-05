import { useEffect, useState } from "react";
import { Activity, Cloud, Database, LogOut, ShieldCheck, UserRound, ImagePlus } from "lucide-react";

const api = async (path, options = {}) => {
  const response = await fetch(path, {
    credentials: "include",
    ...options,
    headers: options.body instanceof FormData
      ? options.headers
      : { "Content-Type": "application/json", ...options.headers }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "Something went wrong");
  return payload;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [profile, setProfile] = useState({ name: "", phone: "", bio: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = async () => {
    try {
      const result = await api("/api/users/me");
      setUser(result.user);
      setProfile({ name: result.user.name || "", phone: result.user.phone || "", bio: result.user.bio || "" });
    } catch { setUser(null); }
  };

  useEffect(() => { refresh(); }, []);

  const run = async (fn) => {
    setBusy(true); setError(""); setMessage("");
    try { await fn(); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const submitAuth = (event) => {
    event.preventDefault();
    run(async () => {
      const result = await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST", body: JSON.stringify(form)
      });
      setUser(result.user);
      setProfile({ name: result.user.name || "", phone: "", bio: "" });
      await refresh();
      setMessage(mode === "login" ? "Welcome back." : "Account created successfully.");
    });
  };

  const saveProfile = (event) => {
    event.preventDefault();
    run(async () => {
      const result = await api("/api/users/me", { method: "PUT", body: JSON.stringify(profile) });
      setUser(result.user); setMessage("Profile updated.");
    });
  };

  const uploadAvatar = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    run(async () => {
      const data = new FormData(); data.append("avatar", file);
      const result = await api("/api/users/me/avatar", { method: "POST", body: data });
      setUser(result.user); setMessage("Profile picture uploaded to private S3 storage.");
    });
    event.target.value = "";
  };

  const logout = () => run(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null); setMessage("You have logged out.");
  });

  const deleteAccount = () => {
    if (!window.confirm("Permanently delete your account and profile picture?")) return;
    run(async () => {
      await api("/api/users/me", { method: "DELETE" });
      setUser(null); setMessage("Account deleted.");
    });
  };

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">E</span><span>ETL <b>CRUD</b></span></a>
        <span className="status"><i /> AWS learning project</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> FULL-STACK CLOUD WORKFLOW</div>
        <h1>Build. Store.<br /><em>Move data.</em></h1>
        <p>A simple account-management app connected to the AWS services behind a real ETL pipeline.</p>
      </section>

      <section className="service-strip">
        <div><Database /><span><b>Amazon RDS</b><small>Structured user data</small></span></div>
        <div><Cloud /><span><b>Amazon S3</b><small>Private profile images</small></span></div>
        <div><Activity /><span><b>CloudWatch</b><small>Application monitoring</small></span></div>
        <div><ShieldCheck /><span><b>Protected API</b><small>Airflow-only extraction</small></span></div>
      </section>

      <section className="workspace">
        {!user ? (
          <div className="auth-card">
            <div className="card-kicker">YOUR WORKSPACE</div>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="muted">{mode === "login" ? "Log in to manage your profile." : "Start with a name, email, and password."}</p>
            <form onSubmit={submitAuth}>
              {mode === "register" && <label>Full name<input required minLength="2" maxLength="80" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>}
              <label>Email address<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
              <label>Password<input required minLength="8" maxLength="72" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
              <button className="primary" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
            </form>
            <p className="switch">{mode === "login" ? "New here?" : "Already registered?"} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}> {mode === "login" ? "Create an account" : "Log in"}</button></p>
          </div>
        ) : (
          <div className="profile-card">
            <div className="profile-head">
              <div className="avatar">{user.profile_image_url ? <img src={user.profile_image_url} alt="Profile" /> : <UserRound />}</div>
              <div className="profile-title"><div className="card-kicker">SIGNED IN</div><h2>{user.name}</h2><p className="muted">{user.email}</p></div>
              <button className="ghost logout" onClick={logout}><LogOut size={16} /> Log out</button>
            </div>
            <form onSubmit={saveProfile} className="profile-form">
              <label>Full name<input required minLength="2" maxLength="80" value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></label>
              <label>Phone<input maxLength="25" value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="Optional" /></label>
              <label className="wide">Bio<textarea maxLength="500" rows="3" value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} placeholder="A little about you…" /></label>
              <button className="primary">Save profile</button>
              <label className="upload"><ImagePlus size={17} /> Upload profile picture<input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadAvatar} /></label>
              <button type="button" className="danger" onClick={deleteAccount}>Delete account</button>
            </form>
            <div className="record-meta"><span>Record ID <b>#{user.id}</b></span><span>Created {new Date(user.created_at).toLocaleDateString()}</span></div>
          </div>
        )}
        <aside className="side-note">
          <div className="note-icon"><ShieldCheck /></div>
          <h3>Private by design.</h3>
          <p>Your session uses an HTTP-only cookie. Password hashes are never sent to the browser or ETL export.</p>
          <div className="note-line" />
          <h3>ETL endpoint</h3>
          <code>GET /api/etl/users</code>
          <p>Protected by a separate service token. Only your Airflow task should hold that secret.</p>
        </aside>
      </section>

      {(error || message) && <div className={error ? "toast error" : "toast"}>{error || message}</div>}
      <footer>ETL CRUD APP <span>•</span> LEARN THE FLOW FROM APPLICATION DATA TO ANALYTICS</footer>
    </main>
  );
}
