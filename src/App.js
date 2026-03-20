// src/App.js
import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabaseClient";

// ─── FONT ────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=DM+Sans:wght@300;400;500;600;700&display=swap";
fontLink.rel = "stylesheet";
document.head.appendChild(fontLink);

// ─── DATA ────────────────────────────────────────────────
const CATEGORIES = [
  { key:"small-talk",   label:"Small Talk",   emoji:"☀️", color:"#FF6B35", bg:"#1a0d05" },
  { key:"professional", label:"Professional", emoji:"💼", color:"#2D6BE4", bg:"#05101a" },
  { key:"confidence",   label:"Confidence",   emoji:"🦁", color:"#8B2FC9", bg:"#10051a" },
  { key:"polite",       label:"Polite",       emoji:"🎩", color:"#1A9E6E", bg:"#051a10" },
  { key:"genz",         label:"Gen Z",        emoji:"⚡", color:"#E91E8C", bg:"#1a0510" },
];

const LESSONS = [
  { id:1, category:"small-talk",   phrase:"That went by fast, didn't it?",              meaning:"A friendly low-pressure way to start a conversation with anyone nearby.",   when:"Waiting rooms, Monday mornings, elevator rides.",      upgrade:{ before:"Hi.", after:"Hi! That went by fast — hope your day's going well!" }, color:"#FF6B35" },
  { id:2, category:"professional", phrase:"Just to make sure we're on the same page…",  meaning:"A confident way to confirm understanding without sounding confused.",        when:"After receiving instructions, during project handovers.", upgrade:{ before:"Umm, so what exactly do you need?", after:"Just to make sure we're aligned — here's what I understood…" }, color:"#2D6BE4" },
  { id:3, category:"confidence",   phrase:"I hear you — and here's my thinking on it.", meaning:"Acknowledge someone's view while confidently standing by your own.",        when:"Disagreements, feedback sessions, brainstorming.",      upgrade:{ before:"Yeah okay, I'll try…", after:"I hear you — and here's why I still think this path makes sense." }, color:"#8B2FC9" },
  { id:4, category:"polite",       phrase:"I appreciate you thinking of me — I won't be able to this time.", meaning:"A warm complete way to say no that leaves the relationship intact.", when:"Turning down invitations, extra work, favors.", upgrade:{ before:"Sorry, I can't.", after:"I appreciate you thinking of me — I won't be able to this time." }, color:"#1A9E6E" },
  { id:5, category:"small-talk",   phrase:"What's been the best part of your week?",    meaning:"An open-ended question that invites someone to share something positive.",   when:"Reconnecting, casual catch-ups, any lull in conversation.", upgrade:{ before:"So… how are you?", after:"What's been the best part of your week?" }, color:"#FF6B35" },
  { id:6, category:"confidence",   phrase:"I led that project — and here's what I learned.", meaning:"Own your achievements without deflecting. Confidence is clarity.", when:"Interviews, performance reviews, networking.", upgrade:{ before:"Oh it was really a team thing…", after:"I led that — and here's what made it work." }, color:"#8B2FC9" },
  { id:7, category:"genz",         phrase:"No, but you actually ate that.",              meaning:"Gen Z way of saying someone did something impressively well.",               when:"When a friend nails a presentation, outfit, or performance.", upgrade:{ before:"You did really well!", after:"You actually ate that — no notes." }, color:"#E91E8C" },
  { id:8, category:"genz",         phrase:"That's not really my vibe, but you do you.", meaning:"A relaxed non-judgmental way to opt out without making it awkward.",        when:"Declining plans, stepping back from drama.",            upgrade:{ before:"Ugh no I don't want to go.", after:"That's not really my vibe — but you do you!" }, color:"#E91E8C" },
  { id:9, category:"genz",         phrase:"I'm not gonna lie, that's giving mixed signals.", meaning:"'Giving' means giving off the energy of. A stylish way to call something out.", when:"When something feels off or contradictory.", upgrade:{ before:"That doesn't make sense.", after:"NGL that's giving mixed signals — what's actually going on?" }, color:"#E91E8C" },
];

const getPlant = (s) => s<=1?{icon:"🌱",label:"Seedling"}:s<=3?{icon:"🌿",label:"Sprout"}:s<=6?{icon:"🪴",label:"Growing"}:s<=10?{icon:"🌳",label:"Thriving"}:{icon:"🌲",label:"Mighty"};

// ─── AI CHAT (OpenRouter) ────────────────────────────────
const OPENROUTER_KEY = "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";
let lastAICall = 0;
async function askAI(messages, category) {
  const now = Date.now();
  if (now - lastAICall < 2000) throw new Error("Please wait a moment before sending again.");
  lastAICall = now;
  const cat = CATEGORIES.find(c => c.key === category);
  const systemPrompt = `You are a friendly encouraging native English conversation partner helping users practice ${cat?.label || "general"} communication. Keep responses short 2-3 sentences max. React naturally. If they use a phrase well praise it. Stay in character.`;
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENROUTER_KEY}`,
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "SayItWell"
    },
    body: JSON.stringify({
      model: "meta-llama/llama-3.3-70b-instruct:free",
      messages: [{ role:"system", content:systemPrompt }, ...messages]
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || "AI error");
  return data.choices?.[0]?.message?.content || "...";
}

// ─── SUPABASE AUTH HELPERS ───────────────────────────────
async function signUp({ email, password, username, avatar }) {
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { username, avatar } }
  });
  if (error) throw error;
  return data.user;
}

async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      queryParams: { prompt: "select_account" }
    }
  });
  if (error) throw error;
}

async function signOut() {
  await supabase.auth.signOut();
}

async function getProfile(userId) {
  console.log("[getProfile] fetching for", userId);
  try {
    const { data, error } = await supabase
      .from("profiles").select("*").eq("id", userId).single();
    console.log("[getProfile] result:", data, "error:", error);
    if (error) return null;
    return data;
  } catch(e) {
    console.log("[getProfile] exception:", e);
    return null;
  }
}

async function updateProfile(userId, updates) {
  const { error } = await supabase
    .from("profiles").update(updates).eq("id", userId);
  if (error) throw error;
}

async function isUsernameTaken(username, excludeId = null) {
  let query = supabase.from("profiles").select("id").ilike("username", username);
  if (excludeId) query = query.neq("id", excludeId);
  const { data } = await query;
  return data && data.length > 0;
}

async function getLeaderboard() {
  const { data } = await supabase
    .from("profiles")
    .select("username, avatar, streak, practiced, quiz_scores")
    .order("streak", { ascending: false })
    .limit(20);
  return data || [];
}


async function getAllUsersAdmin() {
  // Fetches all profiles (requires admin RLS policy)
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, avatar, streak, practiced, quiz_scores, is_admin, created_at, updated_at, suspended")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

async function suspendUser(userId, suspend) {
  const { error } = await supabase
    .from("profiles")
    .update({ suspended: suspend })
    .eq("id", userId);
  if (error) throw error;
}

async function deleteUserAdmin(userId) {
  // Deletes profile row; Supabase cascade will clean up auth.users
  const { error } = await supabase
    .from("profiles")
    .delete()
    .eq("id", userId);
  if (error) throw error;
}
function LoadingScreen() {
  return (
    <div style={{ minHeight:"100vh", background:"#080810", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'DM Sans', sans-serif" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:32, fontFamily:"'Playfair Display', serif", fontWeight:900, color:"#fff" }}>SayIt<span style={{ color:"#2D6BE4" }}>Well</span></div>
        <div style={{ marginTop:16, display:"flex", gap:6, justifyContent:"center" }}>
          {[0,1,2].map(i => <div key={i} style={{ width:8, height:8, borderRadius:"50%", background:"#2D6BE4", animation:"bounce 1.2s ease-in-out infinite", animationDelay:`${i*0.2}s` }} />)}
        </div>
      </div>
    </div>
  );
}
function LoginPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("🧑");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [nameAvail, setNameAvail] = useState(null);
  const [checkingName, setCheckingName] = useState(false);
  const avatars = ["🧑","👩","👨","🧑‍💼","👩‍💼","👨‍💼","🧑‍🎓","👩‍🎓","🧑‍🎤","👩‍🎤","🧑‍💻","👩‍🔬"];

  const checkUsername = async (val) => {
    setUsername(val);
    if (val.trim().length < 2) { setNameAvail(null); return; }
    setCheckingName(true);
    const taken = await isUsernameTaken(val.trim());
    setNameAvail(!taken);
    setCheckingName(false);
  };

  const handleSubmit = async () => {
    setError(""); setLoading(true);
    try {
      if (mode === "signup") {
        if (!username.trim()) { setError("Please choose a username."); setLoading(false); return; }
        if (nameAvail === false) { setError("Username already taken."); setLoading(false); return; }
        await signUp({ email: email.trim(), password: password.trim(), username: username.trim(), avatar });
        setError(""); 
        // Show confirmation message — Supabase sends a confirmation email
        setMode("confirm");
      } else {
        console.log("[LOGIN] clearing any existing session...");
        await supabase.auth.signOut().catch(() => {});
        console.log("[LOGIN] starting signIn...");
        const user = await signIn({ email: email.trim(), password: password.trim() });
        console.log("[LOGIN] signIn success, user:", user?.id);

        let p = null;
        try {
          const result = await Promise.race([
            supabase.from("profiles").select("*").eq("id", user.id).single(),
            new Promise((_, rej) => setTimeout(() => rej(new Error("profile fetch timeout")), 4000))
          ]);
          console.log("[LOGIN] profile fetch result:", result.data, result.error);
          if (!result.error) p = result.data;
        } catch(e) {
          console.log("[LOGIN] profile fetch failed:", e.message);
        }

        if (!p) {
          console.log("[LOGIN] no profile found, creating one...");
          await supabase.from("profiles").upsert({
            id: user.id,
            username: user.user_metadata?.username || email.trim().split("@")[0],
            avatar: "🧑",
            streak: 0, practiced: [], quiz_scores: [], is_admin: false, suspended: false
          }, { onConflict: "id" });
          try {
            const r2 = await supabase.from("profiles").select("*").eq("id", user.id).single();
            if (!r2.error) p = r2.data;
          } catch(e) {}
        }

        if (!p) {
          console.log("[LOGIN] using fallback profile");
          p = { id: user.id, username: email.trim().split("@")[0], avatar: "🧑", streak: 0, practiced: [], quiz_scores: [], is_admin: false, suspended: false };
        }

        console.log("[LOGIN] calling onLogin with profile:", p);
        onLogin({ authUser: user, profile: p });
      }
    } catch(err) {
      setError(err.message || "Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  const inp = { background:"#0d0d15", border:"1px solid #1e1e2e", borderRadius:10, padding:"12px 14px", color:"#fff", fontSize:14, fontFamily:"inherit", width:"100%", boxSizing:"border-box", outline:"none" };

  if (mode === "confirm") return (
    <div style={{ minHeight:"100vh", background:"#080810", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'DM Sans', sans-serif", padding:16 }}>
      <div style={{ maxWidth:400, textAlign:"center" }}>
        <div style={{ fontSize:48, marginBottom:16 }}>📧</div>
        <div style={{ fontSize:22, fontWeight:700, color:"#fff", fontFamily:"'Playfair Display', serif", marginBottom:10 }}>Check your email!</div>
        <div style={{ fontSize:14, color:"#888", lineHeight:1.7, marginBottom:24 }}>
          We've sent a confirmation link to <strong style={{ color:"#ddd" }}>{email}</strong>.<br/>
          Click it to activate your account, then come back to sign in.
        </div>
        <button onClick={() => setMode("login")} style={{ background:"#2D6BE4", color:"#fff", border:"none", borderRadius:10, padding:"12px 28px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
          Back to Sign In
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#080810", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'DM Sans', sans-serif", padding:16, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-20%", left:"-10%", width:500, height:500, background:"radial-gradient(circle, #2D6BE420 0%, transparent 70%)", borderRadius:"50%" }} />
      <div style={{ position:"absolute", bottom:"-10%", right:"-10%", width:400, height:400, background:"radial-gradient(circle, #E91E8C18 0%, transparent 70%)", borderRadius:"50%" }} />

      <div style={{ width:"100%", maxWidth:420, position:"relative", zIndex:1 }}>
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <div style={{ fontSize:38, fontFamily:"'Playfair Display', serif", fontWeight:900, color:"#fff", letterSpacing:"-1px" }}>
            SayIt<span style={{ color:"#2D6BE4" }}>Well</span>
          </div>
          <div style={{ fontSize:13, color:"#555", marginTop:4 }}>Talk better. Every day.</div>
        </div>

        <div style={{ background:"#111118", border:"1px solid #1e1e2e", borderRadius:20, padding:"32px 28px", boxShadow:"0 24px 60px rgba(0,0,0,0.5)" }}>
          <div style={{ display:"flex", background:"#0d0d15", borderRadius:12, padding:4, marginBottom:24 }}>
            {["login","signup"].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(""); }} style={{ flex:1, padding:"9px", borderRadius:9, border:"none", background:mode===m?"#1e1e2e":"transparent", color:mode===m?"#fff":"#555", fontSize:13, fontWeight:mode===m?600:400, cursor:"pointer", fontFamily:"inherit" }}>
                {m==="login"?"Sign In":"Sign Up"}
              </button>
            ))}
          </div>

          {mode === "signup" && (
            <>
              {/* Avatar picker */}
              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:11, color:"#555", marginBottom:8 }}>Choose your avatar</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {avatars.map(a => (
                    <button key={a} onClick={() => setAvatar(a)} style={{ width:36, height:36, borderRadius:"50%", border:`2px solid ${avatar===a?"#2D6BE4":"#1e1e2e"}`, background:avatar===a?"#2D6BE422":"#0d0d15", fontSize:16, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
                      {avatar===a ? <span style={{ position:"absolute", inset:0, background:"#2D6BE4", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, color:"#fff" }}>✓</span> : a}
                    </button>
                  ))}
                </div>
              </div>
              {/* Username */}
              <div style={{ marginBottom:10 }}>
                <div style={{ position:"relative" }}>
                  <input id="username" value={username} onChange={e => checkUsername(e.target.value)} placeholder="Choose a unique username" style={{ ...inp, border:`1px solid ${nameAvail===false?"#EF4444":nameAvail===true?"#22C55E":"#1e1e2e"}`, paddingRight:36 }} />
                  <span style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", fontSize:14 }}>
                    {checkingName ? "⏳" : nameAvail===true ? "✅" : nameAvail===false ? "❌" : ""}
                  </span>
                </div>
                {nameAvail===false && <div style={{ fontSize:11, color:"#EF4444", marginTop:4 }}>Username already taken</div>}
                {nameAvail===true  && <div style={{ fontSize:11, color:"#22C55E", marginTop:4 }}>Username available!</div>}
              </div>
            </>
          )}

          <input id="email" name="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" type="email" autoComplete="email" style={{ ...inp, marginBottom:10 }} />
          <input id="password" name="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleSubmit()} placeholder="Password (min. 6 characters)" type="password" autoComplete="current-password" style={{ ...inp, marginBottom:6 }} />

          {error && <div style={{ fontSize:12, color:"#EF4444", background:"#2a0d0d", padding:"8px 12px", borderRadius:8, marginBottom:10 }}>⚠️ {error}</div>}

          <button onClick={handleSubmit} disabled={loading} style={{ width:"100%", background:"#2D6BE4", color:"#fff", border:"none", borderRadius:10, padding:"13px", fontSize:15, fontWeight:700, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit", marginTop:8, opacity:loading?0.7:1 }}>
            {loading ? "Please wait…" : mode==="login" ? "Sign In →" : "Create Account →"}
          </button>

          <div style={{ display:"flex", alignItems:"center", gap:10, margin:"18px 0" }}>
            <div style={{ flex:1, height:1, background:"#1e1e2e" }} />
            <span style={{ fontSize:12, color:"#444" }}>or</span>
            <div style={{ flex:1, height:1, background:"#1e1e2e" }} />
          </div>

          <button onClick={signInWithGoogle} style={{ width:"100%", background:"#1a1a28", border:"1px solid #2a2a3e", borderRadius:10, padding:"12px", fontSize:14, color:"#ccc", cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginBottom:8 }}
            onMouseOver={e=>e.currentTarget.style.borderColor="#4285F4"} onMouseOut={e=>e.currentTarget.style.borderColor="#2a2a3e"}>
            <span style={{ fontSize:18, fontWeight:700, color:"#4285F4" }}>G</span> Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────
function Sidebar({ page, setPage, profile, T=DARK, isDark=true, toggleTheme }) {
  const nav = [
    { id:"dashboard", icon:"🏠", label:"Dashboard" },
    { id:"phrases",   icon:"📚", label:"Phrase Library" },
    { id:"practice",  icon:"🎬", label:"Daily Practice" },
    { id:"chat",      icon:"🤖", label:"AI Conversation" },
    { id:"quiz",      icon:"🧠", label:"Quiz" },
    { id:"board",     icon:"🏆", label:"Leaderboard" },
    ...(profile?.is_admin ? [{ id:"admin", icon:"🔐", label:"Admin", admin:true }] : []),
  ];
  const plant = getPlant(profile?.streak || 0);
  return (
    <div style={{ width:220, minHeight:"100vh", background:T.sidebar, borderRight:`1px solid ${T.sidebarBorder}`, display:"flex", flexDirection:"column", padding:"24px 0", fontFamily:"'DM Sans', sans-serif", position:"fixed", left:0, top:0, zIndex:100 }}>
      <div style={{ padding:"0 20px 24px", borderBottom:"1px solid #14141e" }}>
        <div style={{ fontSize:22, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>SayIt<span style={{ color:"#2D6BE4" }}>Well</span></div>
        <div style={{ fontSize:10, color:T.textMuted, marginTop:2, letterSpacing:"0.08em" }}>TALK BETTER. EVERY DAY.</div>
      </div>
      <div onClick={() => setPage("profile")} style={{ padding:"16px 20px", borderBottom:"1px solid #14141e", cursor:"pointer" }}
        onMouseOver={e=>e.currentTarget.style.background="#0d0d1a"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:"50%", background:"#1e1e2e", border:`2px solid ${page==="profile"?"#2D6BE4":"transparent"}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>{profile?.avatar || "🧑"}</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:600, color:T.text }}>{profile?.username || "..."}</div>
            <div style={{ fontSize:11, color:"#555" }}>{plant.icon} {plant.label}</div>
          </div>
          <span style={{ fontSize:11, color:"#333" }}>✏️</span>
        </div>
      </div>
      <div style={{ flex:1, padding:"12px 10px" }}>
        {nav.map(n => (
          <button key={n.id} onClick={() => setPage(n.id)} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"11px 14px", borderRadius:10, border:"none", background:page===n.id?T.navActive:"transparent", color:page===n.id?(n.admin?"#FFD700":T.text):(n.admin?"#7a6a00":T.textMuted), fontSize:13, fontWeight:page===n.id?600:400, cursor:"pointer", fontFamily:"inherit", marginBottom:2, transition:"all 0.2s", textAlign:"left" }}>
            <span style={{ fontSize:16 }}>{n.icon}</span>{n.label}
            {n.admin && <span style={{ marginLeft:"auto", fontSize:9, background:"#FFD70022", color:"#FFD700", padding:"2px 5px", borderRadius:4, fontWeight:700 }}>ADMIN</span>}
            {page===n.id && !n.admin && <div style={{ marginLeft:"auto", width:4, height:4, borderRadius:"50%", background:"#2D6BE4" }} />}
          </button>
        ))}
      </div>
      <div style={{ padding:"14px 20px", borderTop:"1px solid #14141e", marginBottom:4 }}>
        <div style={{ background:T.streakBg, borderRadius:10, padding:"10px 12px", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:22 }}>{plant.icon}</span>
          <div>
            <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{profile?.streak || 0} day streak</div>
            <div style={{ fontSize:10, color:"#555" }}>Complete all 5 categories</div>
          </div>
        </div>
      </div>
      <button onClick={signOut} style={{ margin:"0 10px 10px", padding:"9px", borderRadius:10, border:`1px solid ${T.cardBorder}`, background:"transparent", color:T.textMuted, fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>
        Sign Out
      </button>
    </div>
  );
}

// ─── PROFILE PAGE ─────────────────────────────────────────
function ProfilePage({ authUser, profile, setProfile, T=DARK }) {
  const [username, setUsername] = useState(profile?.username || "");
  const [avatar, setAvatar] = useState(profile?.avatar || "🧑");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nameAvail, setNameAvail] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const avatars = ["🧑","👩","👨","🧑‍💼","👩‍💼","👨‍💼","🧑‍🎓","👩‍🎓","🧑‍🎤","👩‍🎤","🧑‍💻","👩‍🔬"];

  const checkName = async (val) => {
    setUsername(val);
    if (val.trim().toLowerCase() === profile?.username?.toLowerCase()) { setNameAvail(null); return; }
    if (val.trim().length < 2) { setNameAvail(null); return; }
    const taken = await isUsernameTaken(val.trim(), authUser.id);
    setNameAvail(!taken);
  };

  const handleSave = async () => {
    setError(""); setLoading(true);
    if (!username.trim()) { setError("Username cannot be empty."); setLoading(false); return; }
    if (nameAvail === false) { setError("Username already taken."); setLoading(false); return; }
    if (newPassword && newPassword !== confirmPassword) { setError("Passwords do not match."); setLoading(false); return; }
    if (newPassword && newPassword.length < 6) { setError("Password must be at least 6 characters."); setLoading(false); return; }
    try {
      // Update profile in Supabase
      await updateProfile(authUser.id, { username: username.trim(), avatar });
      setProfile(p => ({ ...p, username: username.trim(), avatar }));
      // Update password via Supabase Auth (handles hashing automatically)
      if (newPassword) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
      }
      setSaved(true);
      setNewPassword(""); setConfirmPassword("");
      setTimeout(() => setSaved(false), 2500);
    } catch(err) {
      setError(err.message || "Failed to save. Please try again.");
    }
    setLoading(false);
  };

  const plant = getPlant(profile?.streak || 0);
  const inp = { width:"100%", background:"#0d0d15", border:"1px solid #1e1e2e", borderRadius:10, padding:"12px 14px", color:"#fff", fontSize:14, fontFamily:"inherit", boxSizing:"border-box", outline:"none" };

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff", maxWidth:520 }}>
      {/* Avatar */}
      <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"22px 24px", marginBottom:16 }}>
        <div style={{ fontSize:12, fontWeight:600, color:"#888", marginBottom:14 }}>CHOOSE AVATAR</div>
        <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:16 }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"linear-gradient(135deg,#2D6BE422,#8B2FC922)", border:"2px solid #2D6BE4", display:"flex", alignItems:"center", justifyContent:"center", fontSize:32 }}>{avatar}</div>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:T.text }}>{username}</div>
            <div style={{ fontSize:12, color:"#555", marginTop:2 }}>{plant.icon} {plant.label} · {profile?.streak || 0} day streak</div>
          </div>
        </div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {avatars.map(a => (
            <button key={a} onClick={() => setAvatar(a)} style={{ width:44, height:44, borderRadius:"50%", border:`2px solid ${avatar===a?"#2D6BE4":"#1e1e2e"}`, background:avatar===a?"#2D6BE422":"#0d0d15", fontSize:18, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
              {avatar===a ? <span style={{ position:"absolute", inset:0, background:"#2D6BE4", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:18, fontWeight:700 }}>✓</span> : a}
            </button>
          ))}
        </div>
      </div>

      {/* Personal info */}
      <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"22px 24px", marginBottom:16 }}>
        <div style={{ fontSize:12, fontWeight:600, color:"#888", marginBottom:16 }}>PERSONAL INFO</div>
        <div style={{ marginBottom:14 }}>
          <label style={{ fontSize:12, color:"#666", display:"block", marginBottom:6 }}>Username</label>
          <div style={{ position:"relative" }}>
            <input value={username} onChange={e => checkName(e.target.value)} style={{ ...inp, border:`1px solid ${nameAvail===false?"#EF4444":nameAvail===true?"#22C55E":"#1e1e2e"}`, paddingRight:36 }}
              onFocus={e=>e.target.style.borderColor="#2D6BE4"} onBlur={e=>e.target.style.borderColor=nameAvail===false?"#EF4444":nameAvail===true?"#22C55E":"#1e1e2e"} />
            {nameAvail!==null && <span style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)" }}>{nameAvail?"✅":"❌"}</span>}
          </div>
          {nameAvail===false && <div style={{ fontSize:11, color:"#EF4444", marginTop:4 }}>Username already taken</div>}
          {nameAvail===true  && <div style={{ fontSize:11, color:"#22C55E", marginTop:4 }}>Username available!</div>}
        </div>
        <div>
          <label style={{ fontSize:12, color:"#666", display:"block", marginBottom:6 }}>Email (cannot be changed)</label>
          <input value={authUser?.email || ""} disabled style={{ ...inp, opacity:0.4, cursor:"not-allowed" }} />
        </div>
      </div>

      {/* Password — Supabase handles hashing, no old password needed */}
      <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"22px 24px", marginBottom:20 }}>
        <div style={{ fontSize:12, fontWeight:600, color:"#888", marginBottom:4 }}>CHANGE PASSWORD</div>
        <div style={{ fontSize:12, color:"#444", marginBottom:14 }}>Leave blank to keep your current password. Supabase securely handles password hashing.</div>
        <div style={{ marginBottom:12 }}>
          <label style={{ fontSize:12, color:"#666", display:"block", marginBottom:6 }}>New Password</label>
          <input id="new-password" name="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} type="password" placeholder="Min. 6 characters" autoComplete="new-password" style={inp}
            onFocus={e=>e.target.style.borderColor="#2D6BE4"} onBlur={e=>e.target.style.borderColor="#1e1e2e"} />
        </div>
        <div>
          <label style={{ fontSize:12, color:"#666", display:"block", marginBottom:6 }}>Confirm New Password</label>
          <input id="confirm-password" name="confirm-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} type="password" placeholder="Repeat new password" autoComplete="new-password" style={inp}
            onFocus={e=>e.target.style.borderColor="#2D6BE4"} onBlur={e=>e.target.style.borderColor="#1e1e2e"} />
        </div>
      </div>

      {error && <div style={{ background:"#2a0d0d", border:"1px solid #EF444433", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#EF4444", marginBottom:14 }}>⚠️ {error}</div>}
      {saved && <div style={{ background:"#0d2a0d", border:"1px solid #22C55E33", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#22C55E", marginBottom:14 }}>✅ Profile updated successfully!</div>}

      <button onClick={handleSave} disabled={loading} style={{ width:"100%", background:"#2D6BE4", color:"#fff", border:"none", borderRadius:12, padding:"14px", fontSize:15, fontWeight:700, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit", opacity:loading?0.7:1 }}>
        {loading ? "Saving…" : "Save Changes →"}
      </button>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────
function Dashboard({ profile, setPage, T=DARK }) {
  const plant = getPlant(profile?.streak || 0);
  const practiced = profile?.practiced || [];
  const todayStr = new Date().toISOString().slice(0,10);
  const todayData = profile?.practiced_dates?.[todayStr] || { levels_done:0, cats_done:[] };
  const practicedCats = todayData.cats_done || [];
  const todayPhrase = LESSONS[new Date().getDay() % LESSONS.length];
  const cat = CATEGORIES.find(c=>c.key===todayPhrase.category);

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff" }}>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>WELCOME BACK</div>
        <div style={{ fontSize:28, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Hey, {profile?.username} 👋</div>
        <div style={{ fontSize:14, color:T.textSub, marginTop:4 }}>{practicedCats.length}/5 categories done today</div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:24 }}>
        {[
          { label:"Day Streak",    value:profile?.streak||0,                                          icon:plant.icon,  color:"#FF9F45" },
          { label:"Phrases Learned", value:practiced.length,                                          icon:"📚",        color:"#2D6BE4" },
          { label:"Levels Today",    value:todayData.levels_done||0,                                    icon:"🎯",        color:"#8B2FC9" },
          { label:"Quiz Best",     value:(profile?.quiz_scores||[]).length?`${Math.max(...(profile.quiz_scores||[]))}/5`:"—", icon:"🧠", color:"#1A9E6E" },
        ].map(s => (
          <div key={s.label} style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:14, padding:"16px", textAlign:"center" }}>
            <div style={{ fontSize:24 }}>{s.icon}</div>
            <div style={{ fontSize:22, fontWeight:700, color:s.color, marginTop:4 }}>{s.value}</div>
            <div style={{ fontSize:11, color:T.textMuted, marginTop:2 }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ background:`linear-gradient(135deg,${cat.color}22,${cat.color}08)`, border:`1px solid ${cat.color}44`, borderRadius:16, padding:"20px 24px", marginBottom:24, cursor:"pointer" }} onClick={()=>setPage("practice")}>
        <div style={{ fontSize:11, color:cat.color, fontFamily:"monospace", letterSpacing:"0.1em", marginBottom:8 }}>⭐ TODAY'S PHRASE — {cat.label.toUpperCase()}</div>
        <div style={{ fontSize:20, fontWeight:700, fontFamily:"'Playfair Display', serif", color:T.text, marginBottom:8 }}>"{todayPhrase.phrase}"</div>
        <div style={{ fontSize:13, color:T.textSub, lineHeight:1.6 }}>{todayPhrase.meaning}</div>
        <div style={{ marginTop:12, fontSize:12, color:cat.color }}>Tap to practice →</div>
      </div>
      <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"20px 24px", marginBottom:24 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.textSub, marginBottom:16 }}>Today's Progress</div>
        {CATEGORIES.map(c => {
          const done = practicedCats.includes(c.key);
          return (
            <div key={c.key} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
              <span style={{ fontSize:18, width:24 }}>{done?"✅":c.emoji}</span>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ fontSize:13, color:done?c.color:T.textMuted }}>{c.label}</span>
                  <span style={{ fontSize:11, color:done?c.color:T.textMuted }}>{done?"Done":"Pending"}</span>
                </div>
                <div style={{ height:4, background:T.cardBorder, borderRadius:4 }}>
                  <div style={{ height:"100%", width:done?"100%":"0%", background:c.color, borderRadius:4, transition:"width 0.6s ease" }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        {[
          { label:"Start AI Chat", sub:"Practice with a native speaker", icon:"🤖", page:"chat", color:"#2D6BE4" },
          { label:"Take a Quiz",   sub:"Test your phrases",               icon:"🧠", page:"quiz", color:"#8B2FC9" },
        ].map(a => (
          <button key={a.page} onClick={()=>setPage(a.page)} style={{ background:T.card, border:`1px solid ${a.color}44`, borderRadius:14, padding:"18px", textAlign:"left", cursor:"pointer", fontFamily:"inherit" }}
            onMouseOver={e=>e.currentTarget.style.borderColor=a.color} onMouseOut={e=>e.currentTarget.style.borderColor=`${a.color}44`}>
            <div style={{ fontSize:24, marginBottom:8 }}>{a.icon}</div>
            <div style={{ fontSize:14, fontWeight:600, color:T.text }}>{a.label}</div>
            <div style={{ fontSize:12, color:T.textMuted, marginTop:3 }}>{a.sub}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── LEADERBOARD ──────────────────────────────────────────
function Leaderboard({ profile, authUserId, T=DARK }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeaderboard().then(data => {
      setEntries(data.map(e => ({
        name: e.username,
        avatar: e.avatar || "🧑",
        streak: e.streak || 0,
        phrases: (e.practiced || []).length,
        score: Math.round((e.streak||0)*3 + (e.practiced||[]).length*5),
        badge: getPlant(e.streak||0).icon,
      })).sort((a,b) => b.score-a.score));
      setLoading(false);
    });
  }, []);

  const userScore = Math.round((profile?.streak||0)*3 + (profile?.practiced||[]).length*5);
  const medals = ["🥇","🥈","🥉"];

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff", maxWidth:680 }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>COMMUNITY</div>
        <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Leaderboard</div>
        <div style={{ fontSize:14, color:T.textSub, marginTop:4 }}>Live rankings from Supabase — real users, real scores</div>
      </div>
      {loading ? (
        <div style={{ textAlign:"center", padding:40, color:"#555" }}>Loading leaderboard…</div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {entries.map((entry, i) => {
            const isYou = entry.name === profile?.username;
            return (
              <div key={i} style={{ display:"grid", gridTemplateColumns:"40px 1fr 80px 80px 80px", gap:8, padding:"14px 16px", background:isYou?"#2D6BE415":T.card, border:`1px solid ${isYou?"#2D6BE455":T.cardBorder}`, borderRadius:12, alignItems:"center" }}>
                <div style={{ fontSize:i<3?20:13, textAlign:"center", color:i<3?"":"#555", fontWeight:700 }}>{i<3?medals[i]:`#${i+1}`}</div>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:32, height:32, borderRadius:"50%", background:"#1e1e2e", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>{entry.avatar}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:isYou?"#2D6BE4":T.text }}>{entry.name}{isYou?" (You)":""}</div>
                    <div style={{ fontSize:11, color:T.textMuted }}>{entry.badge} {getPlant(entry.streak).label}</div>
                  </div>
                </div>
                <div style={{ fontSize:13, color:"#FF9F45", fontWeight:600, textAlign:"center" }}>{entry.streak}🔥</div>
                <div style={{ fontSize:13, color:T.textSub, textAlign:"center" }}>{entry.phrases}/9</div>
                <div style={{ fontSize:14, fontWeight:700, color:i<3?["#FFD700","#C0C0C0","#CD7F32"][i]:"#aaa", textAlign:"center" }}>{entry.score}</div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ marginTop:16, fontSize:12, color:"#444", textAlign:"center" }}>Score = (streak × 3) + (phrases × 5) — synced live from Supabase</div>
    </div>
  );
}

// ─── PHRASE LIBRARY (uses profile for practiced state) ────
function PhraseLibrary({ profile, setProfile, authUserId, T=DARK }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const filtered = activeCategory==="all" ? LESSONS : LESSONS.filter(l=>l.category===activeCategory);

  const markPracticed = async (id) => {
    const practiced = profile?.practiced || [];
    if (practiced.includes(id)) return;
    const newP = [...practiced, id];
    const cats = [...new Set(newP.map(pid=>LESSONS.find(l=>l.id===pid)?.category).filter(Boolean))];
    const allDone = CATEGORIES.every(c=>cats.includes(c.key));
    const newStreak = allDone && !profile._streakEarned ? (profile.streak||0)+1 : (profile.streak||0);
    const updates = { practiced: newP, streak: newStreak };
    await updateProfile(authUserId, updates);
    setProfile(p => ({ ...p, ...updates, _streakEarned: allDone }));
  };

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff" }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>BROWSE</div>
        <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Phrase Library</div>
      </div>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:24 }}>
        <button onClick={()=>setActiveCategory("all")} style={{ padding:"7px 14px", borderRadius:100, border:`1.5px solid ${activeCategory==="all"?"#2D6BE4":"#1e1e2e"}`, background:activeCategory==="all"?"#2D6BE420":"transparent", color:activeCategory==="all"?"#2D6BE4":"#555", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>All</button>
        {CATEGORIES.map(cat=>(
          <button key={cat.key} onClick={()=>setActiveCategory(cat.key)} style={{ padding:"7px 14px", borderRadius:100, border:`1.5px solid ${activeCategory===cat.key?cat.color:"#1e1e2e"}`, background:activeCategory===cat.key?cat.color+"22":"transparent", color:activeCategory===cat.key?cat.color:"#555", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
            {cat.emoji} {cat.label}
          </button>
        ))}
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.map(lesson => {
          const cat = CATEGORIES.find(c=>c.key===lesson.category);
          const done = (profile?.practiced||[]).includes(lesson.id);
          const isOpen = expanded===lesson.id;
          return (
            <div key={lesson.id} style={{ background:T.card, border:`1px solid ${isOpen?cat.color+"55":T.cardBorder}`, borderRadius:14, overflow:"hidden" }}>
              <div onClick={()=>setExpanded(isOpen?null:lesson.id)} style={{ padding:"16px 20px", cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:36, height:36, borderRadius:10, background:cat.color+"22", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{cat.emoji}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:11, color:cat.color, fontFamily:"monospace", marginBottom:3 }}>{cat.label.toUpperCase()}</div>
                  <div style={{ fontSize:15, fontWeight:600, color:T.text, fontFamily:"'Playfair Display', serif" }}>"{lesson.phrase}"</div>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  {done && <span>✅</span>}
                  <span style={{ color:"#444", transform:isOpen?"rotate(180deg)":"rotate(0)", transition:"transform 0.3s" }}>▼</span>
                </div>
              </div>
              {isOpen && (
                <div style={{ padding:"0 20px 20px", borderTop:"1px solid #1e1e2e" }}>
                  <div style={{ fontSize:14, color:T.textSub, lineHeight:1.7, marginTop:14, borderLeft:`3px solid ${cat.color}`, paddingLeft:12 }}>{lesson.meaning}</div>
                  <div style={{ marginTop:12, background:T.input, borderRadius:8, padding:"8px 12px", fontSize:13, color:T.textSub }}>📍 <strong style={{ color:"#888" }}>Use when:</strong> {lesson.when}</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginTop:12 }}>
                    <div style={{ background:T.input, borderRadius:10, padding:"12px", borderLeft:"3px solid #333" }}>
                      <div style={{ fontSize:10, color:"#444", fontFamily:"monospace", marginBottom:6 }}>❌ BEFORE</div>
                      <div style={{ fontSize:13, color:"#666", fontStyle:"italic" }}>"{lesson.upgrade.before}"</div>
                    </div>
                    <div style={{ background:cat.color+"10", borderRadius:10, padding:"12px", borderLeft:`3px solid ${cat.color}` }}>
                      <div style={{ fontSize:10, color:cat.color, fontFamily:"monospace", marginBottom:6 }}>✅ AFTER</div>
                      <div style={{ fontSize:13, color:"#ddd", fontWeight:600 }}>"{lesson.upgrade.after}"</div>
                    </div>
                  </div>
                  <button onClick={()=>markPracticed(lesson.id)} style={{ marginTop:14, width:"100%", background:done?"transparent":cat.color, border:done?`1px solid ${cat.color}`:"none", borderRadius:10, padding:"11px", color:done?cat.color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                    {done?"✓ Marked as Practiced":"Mark as Practiced ✅"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── AI CONVERSATION ──────────────────────────────────────
function AIConversation({ T=DARK }) {
  const [category, setCategory] = useState("small-talk");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const bottomRef = useRef(null);
  const cat = CATEGORIES.find(c=>c.key===category);
  useEffect(()=>{ bottomRef.current?.scrollIntoView({behavior:"smooth"}); },[messages]);

  const [aiError, setAiError] = useState("");
  const startChat = async () => {
    setStarted(true); setLoading(true); setAiError("");
    try {
      const opener = await askAI([{role:"user",content:`Start a natural ${cat.label} conversation with me. Keep it short.`}], category);
      setMessages([{role:"assistant",content:opener}]);
    } catch(e) {
      setAiError(e.message);
      setStarted(false);
    }
    setLoading(false);
  };
  const send = async () => {
    if (!input.trim()||loading) return;
    const userMsg = {role:"user",content:input};
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs); setInput(""); setLoading(true); setAiError("");
    try {
      const reply = await askAI(newMsgs, category);
      setMessages([...newMsgs,{role:"assistant",content:reply}]);
    } catch(e) {
      setAiError(e.message);
    }
    setLoading(false);
  };

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff", maxWidth:680, display:"flex", flexDirection:"column", height:"calc(100vh - 120px)" }}>
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>PRACTICE</div>
        <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>AI Conversation</div>
      </div>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:16 }}>
        {CATEGORIES.map(c=>(
          <button key={c.key} onClick={()=>{setCategory(c.key);setMessages([]);setStarted(false);}} style={{ padding:"7px 14px", borderRadius:100, border:`1.5px solid ${category===c.key?c.color:"#1e1e2e"}`, background:category===c.key?c.color+"22":"transparent", color:category===c.key?c.color:"#555", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>
      <div style={{ flex:1, background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, overflow:"hidden", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${T.cardBorder}`, display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:"50%", background:`${cat.color}22`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>🤖</div>
          <div>
            <div style={{ fontSize:13, fontWeight:600, color:T.text }}>SayItWell AI — {cat.label} Mode</div>
            <div style={{ fontSize:11, color:"#22C55E" }}>● Online</div>
          </div>
        </div>
        <div style={{ flex:1, overflowY:"auto", padding:"16px", display:"flex", flexDirection:"column", gap:12, background:T.card }}>
          {!started ? (
            <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center", padding:20 }}>
              <div style={{ fontSize:40, marginBottom:16 }}>🤖</div>
              <div style={{ fontSize:16, fontWeight:600, color:T.text, marginBottom:8 }}>Ready to practice {cat.label}?</div>
              <div style={{ fontSize:13, color:"#666", marginBottom:20, lineHeight:1.6 }}>Your AI will start a natural scenario. Try using today's phrases!</div>
              <button onClick={startChat} style={{ background:cat.color, color:"#fff", border:"none", borderRadius:12, padding:"12px 28px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Start Conversation →</button>
            </div>
          ) : (
            <>
              {messages.map((m,i)=>(
                <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
                  {m.role==="assistant"&&<div style={{ width:28,height:28,borderRadius:"50%",background:`${cat.color}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,marginRight:8,alignSelf:"flex-end" }}>🤖</div>}
                  <div style={{ maxWidth:"75%", background:m.role==="user"?cat.color:"#1e1e2e", borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px", padding:"11px 14px", fontSize:14, color:"#fff", lineHeight:1.6 }}>{m.content}</div>
                </div>
              ))}
              {loading&&<div style={{ display:"flex", gap:4, padding:"11px 16px", background:"#1e1e2e", borderRadius:"16px 16px 16px 4px", width:"fit-content" }}>{[0,1,2].map(i=><div key={i} style={{ width:6,height:6,borderRadius:"50%",background:"#555",animation:"bounce 1.2s ease-in-out infinite",animationDelay:`${i*0.2}s` }}/>)}</div>}
              {aiError && <div style={{ background:"#2a0d0d", border:"1px solid #EF444433", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#EF4444" }}>⚠️ {aiError}</div>}
              <div ref={bottomRef}/>
            </>
          )}
        </div>
        {started&&(
          <div style={{ padding:"12px 16px", borderTop:`1px solid ${T.cardBorder}`, display:"flex", gap:10 }}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Type your response..." style={{ flex:1, background:T.input, border:`1px solid ${T.cardBorder}`, borderRadius:10, padding:"11px 14px", color:T.text, fontSize:14, fontFamily:"inherit", outline:"none" }}/>
            <button onClick={send} disabled={loading} style={{ background:cat.color, color:"#fff", border:"none", borderRadius:10, padding:"11px 18px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit", opacity:loading?0.5:1 }}>→</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── QUIZ ─────────────────────────────────────────────────
function Quiz({ profile, setProfile, authUserId, T=DARK }) {
  const [quiz, setQuiz] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(null);
  const [finished, setFinished] = useState(false);

  const buildQuiz = () => {
    // Pick exactly one random lesson per category (5 questions total)
    const qs = CATEGORIES.map(cat => {
      const catLessons = LESSONS.filter(l => l.category === cat.key);
      const l = catLessons[Math.floor(Math.random() * catLessons.length)];
      const correct = l.phrase;
      const others = LESSONS.filter(x => x.id !== l.id).map(x => x.phrase).sort(() => Math.random()-0.5).slice(0,3);
      const opts = [correct, ...others].sort(() => Math.random()-0.5);
      return {question:l.meaning, correct, opts, cat};
    }).sort(() => Math.random()-0.5);
    setQuiz(qs);setQIdx(0);setScore(0);setAnswered(null);setFinished(false);
  };

  const answer=(opt)=>{if(answered)return;const c=opt===quiz[qIdx].correct;setAnswered(opt);if(c)setScore(s=>s+1);};

  const next=async()=>{
    if(qIdx+1>=quiz.length){
      const finalScore = score+(answered===quiz[qIdx].correct?1:0);
      setFinished(true);
      const newScores=[...(profile?.quiz_scores||[]),finalScore];
      await updateProfile(authUserId,{quiz_scores:newScores});
      setProfile(p=>({...p,quiz_scores:newScores}));
    } else {setQIdx(q=>q+1);setAnswered(null);}
  };

  const plant=getPlant(score>=5?12:score>=4?7:score>=2?4:1);
  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff", maxWidth:600 }}>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>TEST YOURSELF</div>
        <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Quiz Mode</div>
      </div>
      {!quiz?(
        <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:18, padding:"40px", textAlign:"center" }}>
          <div style={{ fontSize:48, marginBottom:16 }}>🧠</div>
          <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:8 }}>Ready to test yourself?</div>
          <div style={{ fontSize:14, color:T.textSub, marginBottom:24, lineHeight:1.6 }}>5 questions — one per category.</div>
          <button onClick={buildQuiz} style={{ background:"#8B2FC9", color:"#fff", border:"none", borderRadius:12, padding:"14px 32px", fontSize:16, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Start Quiz →</button>
          {(profile?.quiz_scores||[]).length>0&&<div style={{ marginTop:20, fontSize:13, color:"#555" }}>Best: <strong style={{ color:"#aaa" }}>{Math.max(...profile.quiz_scores)}/5</strong></div>}
        </div>
      ):finished?(
        <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:18, padding:"40px", textAlign:"center" }}>
          <div style={{ fontSize:64, marginBottom:12 }}>{plant.icon}</div>
          <div style={{ fontSize:32, fontWeight:900, fontFamily:"'Playfair Display', serif", color:T.text }}>{score}/{quiz.length}</div>
          <div style={{ fontSize:16, color:"#888", marginBottom:6 }}>{score>=5?"Perfect score! 🔥":score>=4?"Outstanding! 💪":score>=3?"Great work! 📚":score>=2?"Good start! 🌿":"Keep learning! 🌱"}</div>
          <div style={{ display:"flex", gap:10, justifyContent:"center", marginTop:24 }}>
            <button onClick={buildQuiz} style={{ background:"#8B2FC9", color:"#fff", border:"none", borderRadius:10, padding:"12px 24px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>🔄 Try Again</button>
          </div>
        </div>
      ):(
        <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:18, padding:"28px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
            <div style={{ fontSize:11, color:"#555", fontFamily:"monospace" }}>QUESTION {qIdx+1} OF {quiz.length}</div>
            <div style={{ fontSize:11, color:"#22C55E", fontFamily:"monospace", fontWeight:700 }}>✅ {score} correct</div>
          </div>
          <div style={{ height:4, background:T.cardBorder, borderRadius:4, marginBottom:20 }}>
            <div style={{ height:"100%", width:`${(qIdx/quiz.length)*100}%`, background:quiz[qIdx].cat.color, borderRadius:4, transition:"width 0.4s" }}/>
          </div>
          <div style={{ fontSize:11, color:quiz[qIdx].cat.color, fontFamily:"monospace", marginBottom:10 }}>{quiz[qIdx].cat.emoji} {quiz[qIdx].cat.label.toUpperCase()}</div>
          <div style={{ fontSize:15, color:T.text, lineHeight:1.7, marginBottom:22, background:T.input, borderRadius:12, padding:"14px 16px", borderLeft:`3px solid ${quiz[qIdx].cat.color}` }}>
            Which phrase matches this meaning?<br/><span style={{ color:"#888", fontStyle:"italic", fontSize:14 }}>"{quiz[qIdx].question}"</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {quiz[qIdx].opts.map((opt,i)=>{
              const isCorrect=opt===quiz[qIdx].correct,isSelected=opt===answered,ans=answered!==null;
              let bg="#1e1e2e",bc="#2a2a3e",tc="#ccc";
              if(ans&&isCorrect){bg="#0d2a0d";bc="#22C55E";tc="#22C55E";}
              else if(ans&&isSelected){bg="#2a0d0d";bc="#EF4444";tc="#EF4444";}
              return <button key={i} onClick={()=>answer(opt)} style={{ background:bg, border:`1.5px solid ${bc}`, borderRadius:12, padding:"13px 16px", color:tc, fontSize:13, textAlign:"left", cursor:ans?"default":"pointer", fontFamily:"inherit", lineHeight:1.4, display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:16, minWidth:24 }}>{ans?(isCorrect?"✅":isSelected?"❌":"○"):["A","B","C","D"][i]}</span>{opt}
              </button>;
            })}
          </div>
          {answered&&<button onClick={next} style={{ marginTop:16, width:"100%", background:quiz[qIdx].cat.color, color:"#fff", border:"none", borderRadius:12, padding:"14px", fontSize:15, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>{qIdx+1>=quiz.length?"See Results 🎉":"Next →"}</button>}
        </div>
      )}
    </div>
  );
}

// ─── DAILY PRACTICE (Duolingo-style levels) ─────────────
const today = () => new Date().toISOString().slice(0,10);

// Build a level: 5 exercises mixing all 3 types, one per category
function buildLevel(levelNum) {
  const types = ["flashcard","selfrate","multiple-choice","flashcard","multiple-choice"];
  // Shuffle categories so order varies per level
  const cats = [...CATEGORIES].sort(() => Math.sin(levelNum * 7 + 1) - 0.5);
  return cats.map((cat, i) => {
    const catLessons = LESSONS.filter(l => l.category === cat.key);
    const lesson = catLessons[levelNum % catLessons.length];
    const type = types[i];
    if (type === "flashcard") {
      return { type:"flashcard", lesson, cat };
    } else if (type === "typing") {
      return { type:"typing", lesson, cat, answer: lesson.phrase };
    } else {
      const correct = lesson.phrase;
      const others = LESSONS.filter(x => x.id !== lesson.id).map(x => x.phrase).sort(() => Math.sin(levelNum*3+i)-0.5).slice(0,3);
      const opts = [correct, ...others].sort(() => Math.sin(levelNum*5+i)-0.5);
      return { type:"multiple-choice", lesson, cat, correct, opts };
    }
  });
}

function DailyPractice({ profile, setProfile, authUserId, T=DARK }) {
  // practiced_dates: { "2026-03-10": { levels_done: 2, cats_done: [...] } }
  const practicedDates = profile?.practiced_dates || {};
  const todayStr = today();
  const todayData = practicedDates[todayStr] || { levels_done: 0, cats_done: [] };
  const levelsToday = todayData.levels_done || 0;
  const streakEarned = levelsToday >= 1;

  const [levelNum, setLevelNum] = useState(levelsToday);
  const [exercises, setExercises] = useState(null);
  const [exIdx, setExIdx] = useState(0);
  const [phase, setPhase] = useState("hub"); // hub | playing | complete
  const [result, setResult] = useState(null); // null | "correct" | "wrong"
  const [typedAnswer, setTypedAnswer] = useState("");
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const startLevel = (num) => {
    setLevelNum(num);
    setExercises(buildLevel(num));
    setExIdx(0); setResult(null); setTypedAnswer(""); setHearts(3); setScore(0); setRevealed(false);
    setPhase("playing");
  };

  const currentEx = exercises?.[exIdx];

  const checkAnswer = (given) => {
    const correct = currentEx.answer || currentEx.correct;
    const isRight = given.trim().toLowerCase() === correct.trim().toLowerCase();
    setResult(isRight ? "correct" : "wrong");
    if (isRight) setScore(s => s+1);
    else setHearts(h => h-1);
  };

  const nextExercise = async (currentHearts) => {
    const h = currentHearts !== undefined ? currentHearts : hearts;
    if (h <= 0) { setPhase("failed"); return; }
    if (exIdx + 1 >= exercises.length) {
      // Level complete! Save progress
      const newLevels = levelNum + 1;
      const cats = exercises.map(e => e.cat.key);
      const allCatsDone = [...new Set([...(todayData.cats_done || []), ...cats])];
      const newPracticedDates = {
        ...practicedDates,
        [todayStr]: { levels_done: newLevels, cats_done: allCatsDone }
      };
      // Update streak: if first level today and yesterday had a level
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
      const yStr = yesterday.toISOString().slice(0,10);
      const hadYesterday = practicedDates[yStr]?.levels_done >= 1;
      const currentStreak = profile?.streak || 0;
      let newStreak = currentStreak;
      if (newLevels === 1) {
        // First level today
        if (hadYesterday) newStreak = currentStreak + 1;
        else if (currentStreak === 0) newStreak = 1;
        else newStreak = 1; // broke streak, restart
      }
      // Keep backward compat: also save flat practiced array
      const practicedIds = [...new Set([...(profile?.practiced||[]), ...exercises.map(e=>e.lesson.id)])];
      await updateProfile(authUserId, {
        practiced_dates: newPracticedDates,
        practiced: practicedIds,
        streak: newStreak
      });
      setProfile(p => ({ ...p, practiced_dates: newPracticedDates, practiced: practicedIds, streak: newStreak }));
      setPhase("complete");
    } else {
      setExIdx(i => i+1);
      setResult(null); setTypedAnswer(""); setRevealed(false);
    }
  };

  // ── HUB VIEW ──
  if (phase === "hub") {
    return (
      <div style={{ fontFamily:"'DM Sans', sans-serif", color:T.text, maxWidth:640 }}>
        <div style={{ marginBottom:24 }}>
          <div style={{ fontSize:11, color:T.textMuted, letterSpacing:"0.12em", marginBottom:6 }}>DAILY PRACTICE</div>
          <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Today's Levels</div>
          <div style={{ fontSize:14, color:T.textSub, marginTop:4 }}>
            {streakEarned ? "🔥 Streak earned today! Keep going for bonus XP." : "Complete 1 level to earn today's streak."}
          </div>
        </div>
        {/* Level cards */}
        <div style={{ display:"flex", flexDirection:"column", gap:12, marginBottom:28 }}>
          {Array.from({ length: Math.max(levelsToday + 2, 3) }, (_, i) => {
            const done = i < levelsToday;
            const current = i === levelsToday;
            const locked = i > levelsToday;
            const levelCats = buildLevel(i).map(e => e.cat);
            return (
              <div key={i} style={{ background: current ? "linear-gradient(135deg,#2D6BE422,#8B2FC922)" : T.card, border:`1.5px solid ${current?"#2D6BE4":done?"#22C55E44":T.cardBorder}`, borderRadius:16, padding:"18px 20px", display:"flex", alignItems:"center", gap:16, opacity:locked?0.4:1 }}>
                <div style={{ width:48, height:48, borderRadius:14, background:done?"#22C55E22":current?"#2D6BE422":"#ffffff08", border:`2px solid ${done?"#22C55E":current?"#2D6BE4":"#333"}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, flexShrink:0 }}>
                  {done ? "✅" : locked ? "🔒" : `${i+1}`}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:15, fontWeight:700, color:T.text, marginBottom:4 }}>
                    {done ? `Level ${i+1} Complete` : current ? `Level ${i+1} — Ready!` : `Level ${i+1}`}
                  </div>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {levelCats.map(c => (
                      <span key={c.key} style={{ fontSize:11, background:`${c.color}22`, color:c.color, padding:"2px 8px", borderRadius:100, fontWeight:600 }}>{c.emoji} {c.label}</span>
                    ))}
                  </div>
                </div>
                {!locked && (
                  <button onClick={() => startLevel(i)} style={{ background:done?"transparent":current?"#2D6BE4":"#333", border:done?`1px solid #22C55E`:"none", color:done?"#22C55E":"#fff", borderRadius:10, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit", flexShrink:0 }}>
                    {done ? "Redo" : "Start →"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:14, padding:"14px 18px", fontSize:13, color:T.textSub, textAlign:"center" }}>
          {levelsToday === 0 ? "🌱 Start Level 1 to earn your streak today!" : `✨ ${levelsToday} level${levelsToday>1?"s":""} done today — streak: ${profile?.streak||0} 🔥`}
        </div>
      </div>
    );
  }

  // ── LEVEL COMPLETE VIEW ──
  if (phase === "complete") {
    return (
      <div style={{ fontFamily:"'DM Sans', sans-serif", color:T.text, maxWidth:560, textAlign:"center" }}>
        <div style={{ background:T.card, border:`1px solid #22C55E44`, borderRadius:20, padding:"40px 32px" }}>
          <div style={{ fontSize:64, marginBottom:12 }}>🎉</div>
          <div style={{ fontSize:28, fontWeight:900, fontFamily:"'Playfair Display', serif", color:T.text, marginBottom:8 }}>Level {levelNum + 1} Complete!</div>
          <div style={{ fontSize:15, color:T.textSub, marginBottom:24 }}>You scored {score}/{exercises.length} · {hearts > 0 ? `${hearts} ❤️ left` : "No hearts left"}</div>
          <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
            <button onClick={() => setPhase("hub")} style={{ background:"#22C55E", color:"#fff", border:"none", borderRadius:12, padding:"13px 28px", fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Back to Levels</button>
            <button onClick={() => startLevel(levelNum + 1)} style={{ background:"#2D6BE4", color:"#fff", border:"none", borderRadius:12, padding:"13px 28px", fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Next Level →</button>
          </div>
        </div>
      </div>
    );
  }

  // ── FAILED VIEW ──
  if (phase === "failed") {
    return (
      <div style={{ fontFamily:"'DM Sans', sans-serif", color:T.text, maxWidth:560, textAlign:"center" }}>
        <div style={{ background:T.card, border:`1px solid #EF444444`, borderRadius:20, padding:"40px 32px" }}>
          <div style={{ fontSize:64, marginBottom:12 }}>💔</div>
          <div style={{ fontSize:28, fontWeight:900, fontFamily:"'Playfair Display', serif", color:T.text, marginBottom:8 }}>Out of Hearts!</div>
          <div style={{ fontSize:15, color:T.textSub, marginBottom:24 }}>No worries — practice makes perfect. Try this level again!</div>
          <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
            <button onClick={() => setPhase("hub")} style={{ background:T.card, border:`1px solid ${T.cardBorder}`, color:T.text, borderRadius:12, padding:"13px 24px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Back to Levels</button>
            <button onClick={() => startLevel(levelNum)} style={{ background:"#EF4444", color:"#fff", border:"none", borderRadius:12, padding:"13px 28px", fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Try Again 🔄</button>
          </div>
        </div>
      </div>
    );
  }

  // ── PLAYING VIEW ──
  if (!currentEx) return null;
  const progressPct = (exIdx / exercises.length) * 100;

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:T.text, maxWidth:600 }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:20 }}>
        <button onClick={() => setPhase("hub")} style={{ background:"transparent", border:"none", color:T.textMuted, fontSize:20, cursor:"pointer", padding:0 }}>✕</button>
        <div style={{ flex:1, height:8, background:T.cardBorder, borderRadius:8 }}>
          <div style={{ height:"100%", width:`${progressPct}%`, background:`linear-gradient(90deg,#2D6BE4,#8B2FC9)`, borderRadius:8, transition:"width 0.4s" }}/>
        </div>
        <div style={{ display:"flex", gap:2 }}>
          {[1,2,3].map(h => <span key={h} style={{ fontSize:18, opacity:h<=hearts?1:0.2 }}>❤️</span>)}
        </div>
      </div>

      {/* Exercise counter */}
      <div style={{ fontSize:11, color:T.textMuted, fontFamily:"monospace", marginBottom:16 }}>
        {currentEx.cat.emoji} {currentEx.cat.label.toUpperCase()} · QUESTION {exIdx+1} OF {exercises.length}
      </div>

      {/* ── FLASHCARD ── */}
      {currentEx.type === "flashcard" && (
        <div style={{ background:T.card, border:`1px solid ${currentEx.cat.color}44`, borderRadius:18, padding:"28px 24px" }}>
          <div style={{ fontSize:13, color:currentEx.cat.color, fontWeight:600, marginBottom:12 }}>📖 Read & remember this phrase:</div>
          <div style={{ fontSize:22, fontFamily:"'Playfair Display', serif", fontWeight:800, color:T.text, marginBottom:16, lineHeight:1.4 }}>"{currentEx.lesson.phrase}"</div>
          <div style={{ fontSize:14, color:T.textSub, lineHeight:1.7, borderLeft:`3px solid ${currentEx.cat.color}`, paddingLeft:12, marginBottom:16 }}>{currentEx.lesson.meaning}</div>
          <div style={{ fontSize:13, color:T.textSub, background:T.input, borderRadius:8, padding:"8px 12px", marginBottom:20 }}>📍 {currentEx.lesson.when}</div>
          {!revealed ? (
            <button onClick={() => setRevealed(true)} style={{ width:"100%", background:currentEx.cat.color, color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              Got it, continue →
            </button>
          ) : (
            <button onClick={() => { setResult("correct"); setScore(s=>s+1); setTimeout(nextExercise, 400); }} style={{ width:"100%", background:"#22C55E", color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              ✅ I remembered it!
            </button>
          )}
        </div>
      )}

      {/* ── SELF-RATE (write your own version, then compare) ── */}
      {currentEx.type === "selfrate" && (
        <div style={{ background:T.card, border:`1px solid ${result?"#22C55E44":currentEx.cat.color+"44"}`, borderRadius:18, padding:"28px 24px" }}>
          <div style={{ fontSize:13, color:currentEx.cat.color, fontWeight:600, marginBottom:12 }}>✍️ How would YOU say this?</div>
          <div style={{ fontSize:15, color:T.text, lineHeight:1.7, background:T.input, borderRadius:10, padding:"14px 16px", marginBottom:16, borderLeft:`3px solid ${currentEx.cat.color}`, fontStyle:"italic" }}>"{currentEx.lesson.meaning}"</div>
          {!result ? (
            <>
              <textarea
                value={typedAnswer}
                onChange={e => setTypedAnswer(e.target.value)}
                placeholder="Write your own version of this phrase..."
                rows={3}
                style={{ width:"100%", background:T.input, border:`1.5px solid ${T.cardBorder}`, borderRadius:10, padding:"13px 14px", color:T.text, fontSize:14, fontFamily:"inherit", outline:"none", boxSizing:"border-box", marginBottom:12, resize:"vertical", lineHeight:1.6 }}
              />
              <button onClick={() => setResult("reveal")} disabled={!typedAnswer.trim()} style={{ width:"100%", background:currentEx.cat.color, color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit", opacity:typedAnswer.trim()?1:0.5 }}>
                Compare with suggested phrase →
              </button>
            </>
          ) : (
            <>
              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:11, color:T.textMuted, marginBottom:6, fontFamily:"monospace" }}>YOUR VERSION</div>
                <div style={{ background:T.input, borderRadius:10, padding:"12px 14px", fontSize:14, color:T.text, lineHeight:1.6, borderLeft:"3px solid #888" }}>"{typedAnswer}"</div>
              </div>
              <div style={{ marginBottom:20 }}>
                <div style={{ fontSize:11, color:currentEx.cat.color, marginBottom:6, fontFamily:"monospace" }}>SUGGESTED PHRASE</div>
                <div style={{ background:`${currentEx.cat.color}11`, borderRadius:10, padding:"12px 14px", fontSize:14, color:T.text, lineHeight:1.6, borderLeft:`3px solid ${currentEx.cat.color}`, fontFamily:"'Playfair Display', serif", fontWeight:600 }}>"{currentEx.lesson.phrase}"</div>
              </div>
              <div style={{ fontSize:13, color:T.textSub, marginBottom:14, textAlign:"center" }}>How close was your answer?</div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => { const nh=hearts-1; setResult("wrong"); setHearts(nh); setTimeout(()=>nextExercise(nh),400); }} style={{ flex:1, background:"#EF444422", border:"1px solid #EF444444", color:"#EF4444", borderRadius:12, padding:"12px", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                  😅 Not quite
                </button>
                <button onClick={() => { setResult("correct"); setScore(s=>s+1); setTimeout(nextExercise,400); }} style={{ flex:1, background:"#22C55E22", border:"1px solid #22C55E44", color:"#22C55E", borderRadius:12, padding:"12px", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                  ✅ Close enough!
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── MULTIPLE CHOICE ── */}
      {currentEx.type === "multiple-choice" && (
        <div style={{ background:T.card, border:`1px solid ${currentEx.cat.color}44`, borderRadius:18, padding:"28px 24px" }}>
          <div style={{ fontSize:13, color:currentEx.cat.color, fontWeight:600, marginBottom:12 }}>🎯 Pick the right phrase for this situation:</div>
          <div style={{ fontSize:15, color:T.text, lineHeight:1.7, background:T.input, borderRadius:10, padding:"14px 16px", marginBottom:20, borderLeft:`3px solid ${currentEx.cat.color}`, fontStyle:"italic" }}>"{currentEx.lesson.meaning}"</div>
          <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:12 }}>
            {currentEx.opts.map((opt, i) => {
              const isCorrect = opt === currentEx.correct;
              const isSelected = result && opt === (result==="correct"?currentEx.correct:typedAnswer);
              let bg=T.input, bc=T.cardBorder, tc=T.text;
              if (result) {
                if (isCorrect) { bg="#0d2a0d"; bc="#22C55E"; tc="#22C55E"; }
                else if (opt===typedAnswer && !isCorrect) { bg="#2a0d0d"; bc="#EF4444"; tc="#EF4444"; }
              }
              return (
                <button key={i} onClick={() => { if (!result) { setTypedAnswer(opt); const c=opt===currentEx.correct; const nh=c?hearts:hearts-1; setResult(c?"correct":"wrong"); if(c)setScore(s=>s+1); else setHearts(nh); } }}
                  style={{ background:bg, border:`1.5px solid ${bc}`, borderRadius:12, padding:"13px 16px", color:tc, fontSize:13, textAlign:"left", cursor:result?"default":"pointer", fontFamily:"inherit", lineHeight:1.4, display:"flex", alignItems:"center", gap:10, transition:"all 0.2s" }}>
                  <span style={{ fontSize:16, minWidth:24, textAlign:"center" }}>{result?(isCorrect?"✅":opt===typedAnswer?"❌":"○"):["A","B","C","D"][i]}</span>
                  {opt}
                </button>
              );
            })}
          </div>
          {result && (
            <button onClick={()=>nextExercise(hearts)} style={{ width:"100%", background:result==="correct"?"#22C55E":"#EF4444", color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              {exIdx+1>=exercises.length ? "Finish Level 🎉" : "Continue →"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
// ─── ADMIN DASHBOARD ─────────────────────────────────────
function AdminDashboard({ currentAdminId, T=DARK }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [tab, setTab] = useState("users"); // users | stats

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAllUsersAdmin();
      setUsers(data);
    } catch(e) {
      setError("Could not load users. Make sure your admin SQL policies are set up.");
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSuspend = async (userId, suspend) => {
    setActionLoading(userId + "_suspend");
    try {
      await suspendUser(userId, suspend);
      setUsers(u => u.map(x => x.id === userId ? { ...x, suspended: suspend } : x));
    } catch(e) { setError(e.message); }
    setActionLoading(null);
  };

  const handleDelete = async (userId) => {
    setActionLoading(userId + "_delete");
    try {
      await deleteUserAdmin(userId);
      setUsers(u => u.filter(x => x.id !== userId));
      setConfirmDelete(null);
    } catch(e) { setError(e.message); }
    setActionLoading(null);
  };

  const filtered = users
    .filter(u => u.username?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "streak")    return (b.streak||0) - (a.streak||0);
      if (sortBy === "phrases")   return (b.practiced||[]).length - (a.practiced||[]).length;
      if (sortBy === "username")  return (a.username||"").localeCompare(b.username||"");
      return new Date(b.created_at) - new Date(a.created_at);
    });

  // Stats calculations
  const totalUsers    = users.length;
  const activeUsers   = users.filter(u => (u.practiced||[]).length > 0).length;
  const avgStreak     = totalUsers ? (users.reduce((s,u) => s+(u.streak||0), 0) / totalUsers).toFixed(1) : 0;
  const totalPhrases  = users.reduce((s,u) => s+(u.practiced||[]).length, 0);
  const suspended     = users.filter(u => u.suspended).length;
  const signupsByDay  = users.reduce((acc, u) => {
    const day = u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"short"}) : "Unknown";
    acc[day] = (acc[day]||0)+1; return acc;
  }, {});
  const topDay = Object.entries(signupsByDay).sort((a,b)=>b[1]-a[1])[0];

  const card = (icon, label, value, color) => (
    <div style={{ background:T.card, border:`1px solid ${color}33`, borderRadius:14, padding:"18px 20px", flex:1, minWidth:140 }}>
      <div style={{ fontSize:22 }}>{icon}</div>
      <div style={{ fontSize:26, fontWeight:800, color, marginTop:6 }}>{value}</div>
      <div style={{ fontSize:12, color:"#555", marginTop:2 }}>{label}</div>
    </div>
  );

  return (
    <div style={{ fontFamily:"'DM Sans', sans-serif", color:"#fff", maxWidth:900 }}>
      {/* Header */}
      <div style={{ marginBottom:24 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
          <div style={{ background:"#FFD70022", border:"1px solid #FFD70055", borderRadius:8, padding:"3px 10px", fontSize:11, color:"#FFD700", fontWeight:700, fontFamily:"monospace" }}>🔐 ADMIN ONLY</div>
        </div>
        <div style={{ fontSize:26, fontFamily:"'Playfair Display', serif", fontWeight:900, color:T.text }}>Admin Dashboard</div>
        <div style={{ fontSize:14, color:"#666", marginTop:4 }}>Manage all users, view stats, suspend or remove accounts</div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:4, background:"#0d0d15", borderRadius:12, padding:4, marginBottom:24, width:"fit-content" }}>
        {[["users","👥 Users"],["stats","📊 Stats"]].map(([id,label]) => (
          <button key={id} onClick={()=>setTab(id)} style={{ padding:"8px 20px", borderRadius:9, border:"none", background:tab===id?"#1e1e2e":"transparent", color:tab===id?"#fff":"#555", fontSize:13, fontWeight:tab===id?600:400, cursor:"pointer", fontFamily:"inherit" }}>{label}</button>
        ))}
      </div>

      {error && <div style={{ background:"#2a0d0d", border:"1px solid #EF444433", borderRadius:10, padding:"10px 14px", fontSize:13, color:"#EF4444", marginBottom:16 }}>⚠️ {error}</div>}

      {tab === "stats" ? (
        <div>
          {/* Stat cards */}
          <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginBottom:28 }}>
            {card("👥","Total Users",       totalUsers,   "#2D6BE4")}
            {card("🔥","Active Learners",   activeUsers,  "#FF6B35")}
            {card("📚","Phrases Practiced", totalPhrases, "#8B2FC9")}
            {card("⭐","Avg Streak (days)", avgStreak,    "#1A9E6E")}
            {card("🚫","Suspended",         suspended,    "#EF4444")}
          </div>

          {/* Signups per day */}
          <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"22px 24px", marginBottom:20 }}>
            <div style={{ fontSize:13, fontWeight:600, color:"#aaa", marginBottom:16 }}>📅 Signups by Day</div>
            {Object.keys(signupsByDay).length === 0 ? (
              <div style={{ color:"#444", fontSize:13 }}>No signup data yet.</div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {Object.entries(signupsByDay).sort((a,b)=>new Date(a[0])-new Date(b[0])).map(([day, count]) => (
                  <div key={day} style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <div style={{ width:90, fontSize:12, color:"#666", flexShrink:0 }}>{day}</div>
                    <div style={{ flex:1, height:20, background:"#1e1e2e", borderRadius:6, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${Math.min(100,(count/Math.max(...Object.values(signupsByDay)))*100)}%`, background:"#2D6BE4", borderRadius:6, display:"flex", alignItems:"center", paddingLeft:8, transition:"width 0.6s" }}>
                        <span style={{ fontSize:11, color:"#fff", fontWeight:600 }}>{count}</span>
                      </div>
                    </div>
                    <div style={{ fontSize:12, color:"#555", width:30, textAlign:"right" }}>{count}</div>
                  </div>
                ))}
              </div>
            )}
            {topDay && <div style={{ marginTop:14, fontSize:12, color:"#555" }}>🏆 Busiest day: <strong style={{ color:"#aaa" }}>{topDay[0]}</strong> with {topDay[1]} signup{topDay[1]!==1?"s":""}</div>}
          </div>

          {/* Category popularity */}
          <div style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:16, padding:"22px 24px" }}>
            <div style={{ fontSize:13, fontWeight:600, color:"#aaa", marginBottom:16 }}>🎯 Phrase Popularity (by lessons practiced)</div>
            {CATEGORIES.map(cat => {
              const count = users.reduce((s,u) => s + (u.practiced||[]).filter(id => LESSONS.find(l=>l.id===id&&l.category===cat.key)).length, 0);
              const max = Math.max(...CATEGORIES.map(c => users.reduce((s,u)=>s+(u.practiced||[]).filter(id=>LESSONS.find(l=>l.id===id&&l.category===c.key)).length,0)));
              return (
                <div key={cat.key} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:10 }}>
                  <span style={{ fontSize:18, width:24 }}>{cat.emoji}</span>
                  <div style={{ width:100, fontSize:12, color:cat.color }}>{cat.label}</div>
                  <div style={{ flex:1, height:18, background:"#1e1e2e", borderRadius:6, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:max?`${(count/max)*100}%`:"0%", background:cat.color, borderRadius:6, transition:"width 0.6s" }} />
                  </div>
                  <div style={{ fontSize:12, color:"#555", width:30, textAlign:"right" }}>{count}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          {/* Search + sort bar */}
          <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap" }}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search by username…" style={{ flex:1, minWidth:200, background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:10, padding:"10px 14px", color:"#fff", fontSize:13, fontFamily:"inherit", outline:"none" }}
              onFocus={e=>e.target.style.borderColor="#2D6BE4"} onBlur={e=>e.target.style.borderColor="#1e1e2e"} />
            <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={{ background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:10, padding:"10px 14px", color:T.textSub, fontSize:13, fontFamily:"inherit", outline:"none", cursor:"pointer" }}>
              <option value="created_at">Sort: Newest first</option>
              <option value="streak">Sort: Top streak</option>
              <option value="phrases">Sort: Most phrases</option>
              <option value="username">Sort: Username A-Z</option>
            </select>
            <button onClick={load} style={{ background:"#1e1e2e", border:"1px solid #2a2a3e", borderRadius:10, padding:"10px 16px", color:"#aaa", fontSize:13, cursor:"pointer", fontFamily:"inherit" }}>🔄 Refresh</button>
          </div>

          {/* Summary */}
          <div style={{ fontSize:12, color:"#444", marginBottom:12 }}>{filtered.length} of {totalUsers} users</div>

          {/* Table header */}
          <div style={{ display:"grid", gridTemplateColumns:"36px 1fr 80px 80px 80px 90px 130px", gap:8, padding:"8px 14px", marginBottom:4 }}>
            {["","User","Streak","Phrases","Quiz","Joined","Actions"].map(h=>(
              <div key={h} style={{ fontSize:10, color:"#444", fontFamily:"monospace", letterSpacing:"0.06em" }}>{h}</div>
            ))}
          </div>

          {loading ? (
            <div style={{ textAlign:"center", padding:40, color:"#555" }}>Loading users…</div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              {filtered.map(u => {
                const isYou = u.id === currentAdminId;
                const plant = getPlant(u.streak||0);
                const score = Math.round((u.streak||0)*3+(u.practiced||[]).length*5);
                const joined = u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"2-digit"}) : "—";
                const bestQuiz = (u.quiz_scores||[]).length ? Math.max(...u.quiz_scores) : null;
                return (
                  <div key={u.id} style={{ display:"grid", gridTemplateColumns:"36px 1fr 80px 80px 80px 90px 130px", gap:8, padding:"12px 14px", background:u.suspended?"#1a0505":isYou?"#051020":"#111118", border:`1px solid ${u.suspended?"#EF444422":isYou?"#2D6BE433":"#1e1e2e"}`, borderRadius:12, alignItems:"center" }}>
                    <div style={{ width:32, height:32, borderRadius:"50%", background:"#1e1e2e", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>{u.avatar||"🧑"}</div>
                    <div>
                      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <span style={{ fontSize:13, fontWeight:600, color:u.suspended?"#EF4444":isYou?"#2D6BE4":"#ddd" }}>{u.username||"—"}</span>
                        {isYou && <span style={{ fontSize:10, background:"#2D6BE422", color:"#2D6BE4", padding:"1px 6px", borderRadius:4, fontWeight:700 }}>YOU</span>}
                        {u.is_admin && <span style={{ fontSize:10, background:"#FFD70022", color:"#FFD700", padding:"1px 6px", borderRadius:4, fontWeight:700 }}>ADMIN</span>}
                        {u.suspended && <span style={{ fontSize:10, background:"#EF444422", color:"#EF4444", padding:"1px 6px", borderRadius:4, fontWeight:700 }}>SUSPENDED</span>}
                      </div>
                      <div style={{ fontSize:11, color:"#444", marginTop:1 }}>{plant.icon} Score: {score}</div>
                    </div>
                    <div style={{ fontSize:13, color:"#FF9F45", fontWeight:600, textAlign:"center" }}>{u.streak||0}🔥</div>
                    <div style={{ fontSize:13, color:"#888", textAlign:"center" }}>{(u.practiced||[]).length}/9</div>
                    <div style={{ fontSize:13, color:"#1A9E6E", textAlign:"center" }}>{bestQuiz!==null?`${bestQuiz}/5`:"—"}</div>
                    <div style={{ fontSize:11, color:"#555" }}>{joined}</div>
                    <div style={{ display:"flex", gap:5 }}>
                      {!isYou && !u.is_admin && (
                        <>
                          <button onClick={()=>handleSuspend(u.id, !u.suspended)} disabled={actionLoading===u.id+"_suspend"} style={{ flex:1, padding:"5px 0", borderRadius:7, border:`1px solid ${u.suspended?"#22C55E33":"#FF9F4533"}`, background:u.suspended?"#22C55E11":"#FF9F4511", color:u.suspended?"#22C55E":"#FF9F45", fontSize:10, cursor:"pointer", fontFamily:"inherit", fontWeight:600 }}>
                            {actionLoading===u.id+"_suspend"?"…":u.suspended?"Restore":"Suspend"}
                          </button>
                          <button onClick={()=>setConfirmDelete(u)} disabled={actionLoading===u.id+"_delete"} style={{ flex:1, padding:"5px 0", borderRadius:7, border:"1px solid #EF444433", background:"#EF444411", color:"#EF4444", fontSize:10, cursor:"pointer", fontFamily:"inherit", fontWeight:600 }}>
                            {actionLoading===u.id+"_delete"?"…":"Delete"}
                          </button>
                        </>
                      )}
                      {(isYou || u.is_admin) && <div style={{ fontSize:11, color:"#333", padding:"0 4px" }}>Protected</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div style={{ position:"fixed", inset:0, background:"#000000aa", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }}>
          <div style={{ background:"#111118", border:"1px solid #EF444433", borderRadius:18, padding:"32px", maxWidth:380, width:"90%", textAlign:"center" }}>
            <div style={{ fontSize:40, marginBottom:14 }}>⚠️</div>
            <div style={{ fontSize:17, fontWeight:700, color:"#fff", marginBottom:8 }}>Delete {confirmDelete.username}?</div>
            <div style={{ fontSize:13, color:"#888", marginBottom:24, lineHeight:1.6 }}>This will permanently delete their account, progress, and all data. This cannot be undone.</div>
            <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
              <button onClick={()=>setConfirmDelete(null)} style={{ padding:"11px 24px", borderRadius:10, border:"1px solid #2a2a3e", background:"#1e1e2e", color:"#aaa", fontSize:14, cursor:"pointer", fontFamily:"inherit" }}>Cancel</button>
              <button onClick={()=>handleDelete(confirmDelete.id)} style={{ padding:"11px 24px", borderRadius:10, border:"none", background:"#EF4444", color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════
// ─── THEME COLORS ─────────────────────────────────────────
const DARK = {
  bg:"#080810", sidebar:"#0a0a12", card:"#111118", cardBorder:"#1e1e2e",
  input:"#0d0d15", inputBorder:"#1e1e2e", text:"#fff", textSub:"#aaa",
  textMuted:"#555", topbar:"#080810cc", sidebarBorder:"#14141e",
  navActive:"#1e1e2e", streakBg:"#0d0d1a", scrollThumb:"#1e1e2e",
};
const LIGHT = {
  bg:"#f0f2f8", sidebar:"#ffffff", card:"#ffffff", cardBorder:"#e2e8f0",
  input:"#f8fafc", inputBorder:"#cbd5e1", text:"#0f172a", textSub:"#475569",
  textMuted:"#94a3b8", topbar:"#f0f2f8cc", sidebarBorder:"#e2e8f0",
  navActive:"#e2e8f0", streakBg:"#f1f5f9", scrollThumb:"#cbd5e1",
};

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [appLoading, setAppLoading] = useState(true);
  const [page, setPage] = useState("dashboard");
  const [history, setHistory] = useState([]);
  const [isDark, setIsDark] = useState(() => localStorage.getItem("sayitwell-theme") !== "light");
  const T = isDark ? DARK : LIGHT;
  const toggleTheme = () => { const next = !isDark; setIsDark(next); localStorage.setItem("sayitwell-theme", next?"dark":"light"); };

  // Listen to Supabase auth state changes
  useEffect(() => {
    const timeout = setTimeout(() => setAppLoading(false), 4000);

    const handleSession = async (session) => {
      if (!session?.user) return;
      setAuthUser(session.user);
      // Try to get profile, create if missing (needed for first Google login)
      let p = await getProfile(session.user.id);
      if (!p) {
        const uname = session.user.user_metadata?.full_name?.split(" ")[0]
          || session.user.email?.split("@")[0]
          || "user";
        await supabase.from("profiles").upsert({
          id: session.user.id,
          username: uname,
          avatar: "🧑",
          streak: 0, practiced: [], quiz_scores: [],
          is_admin: false, suspended: false
        }, { onConflict: "id" });
        p = await getProfile(session.user.id);
      }
      if (!p) p = { id: session.user.id, username: session.user.email?.split("@")[0] || "user", avatar: "🧑", streak: 0, practiced: [], quiz_scores: [], is_admin: false, suspended: false };
      setProfile(p);
      setAppLoading(false);
    };

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      clearTimeout(timeout);
      await handleSession(session);
      if (!session?.user) setAppLoading(false);
    }).catch(() => { clearTimeout(timeout); setAppLoading(false); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        await handleSession(session);
      } else if (event === "SIGNED_OUT") {
        setAuthUser(null); setProfile(null);
      }
    });
    return () => { subscription.unsubscribe(); clearTimeout(timeout); };
  }, []);

  const navigate = (p) => { setHistory(h=>[...h,page]); setPage(p); };
  const goBack   = () => { if(history.length===0)return; setPage(history[history.length-1]); setHistory(h=>h.slice(0,-1)); };

  const pageLabels = { dashboard:"Dashboard", phrases:"Phrase Library", practice:"Daily Practice", chat:"AI Conversation", quiz:"Quiz", board:"Leaderboard", profile:"My Profile", admin:"Admin Dashboard" };

  if (appLoading) return <LoadingScreen />;
  if (!authUser || !profile) return <LoginPage onLogin={({ authUser: u, profile: p }) => { setAuthUser(u); setProfile(p); }} />;

  const pages = {
    dashboard: <Dashboard profile={profile} setPage={navigate} T={T} />,
    phrases:   <PhraseLibrary profile={profile} setProfile={setProfile} authUserId={authUser.id} T={T} />,
    practice:  <DailyPractice profile={profile} setProfile={setProfile} authUserId={authUser.id} T={T} />,
    chat:      <AIConversation T={T} />,
    quiz:      <Quiz profile={profile} setProfile={setProfile} authUserId={authUser.id} T={T} />,
    board:     <Leaderboard profile={profile} authUserId={authUser.id} T={T} />,
    profile:   <ProfilePage authUser={authUser} profile={profile} setProfile={setProfile} T={T} />,
    ...(profile?.is_admin ? { admin: <AdminDashboard currentAdminId={authUser.id} T={T} /> } : {}),
  };

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:T.bg, fontFamily:"'DM Sans', sans-serif", transition:"background 0.3s" }}>
      <Sidebar page={page} setPage={navigate} profile={profile} T={T} isDark={isDark} toggleTheme={toggleTheme} />
      <main style={{ marginLeft:220, flex:1, overflowY:"auto" }}>
        <div style={{ position:"sticky", top:0, zIndex:50, background:T.topbar, borderBottom:`1px solid ${T.sidebarBorder}`, padding:"14px 40px", display:"flex", alignItems:"center", gap:14, backdropFilter:"blur(10px)" }}>
          {history.length>0?(
            <button onClick={goBack} style={{ display:"flex", alignItems:"center", gap:6, background:T.card, border:`1px solid ${T.cardBorder}`, borderRadius:10, padding:"7px 14px", color:T.textSub, fontSize:13, cursor:"pointer", fontFamily:"inherit" }}
              onMouseOver={e=>{e.currentTarget.style.background=T.navActive;e.currentTarget.style.color=T.text;}}
              onMouseOut={e=>{e.currentTarget.style.background=T.card;e.currentTarget.style.color=T.textSub;}}>
              ← Back
            </button>
          ):<div style={{ width:74 }}/>}
          <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:13, color:T.textMuted }}>
            {history.length>0&&<><span style={{ cursor:"pointer", color:T.textMuted }} onClick={goBack}>{pageLabels[history[history.length-1]]}</span><span style={{ color:T.cardBorder }}>›</span></>}
            <span style={{ color:T.text, fontWeight:600 }}>{pageLabels[page]}</span>
          </div>
          <div style={{ marginLeft:"auto" }}>
            <button onClick={toggleTheme} title={isDark?"Switch to Light Mode":"Switch to Dark Mode"} style={{ width:44, height:24, borderRadius:12, border:"none", background:isDark?"#2D6BE4":"#e2e8f0", cursor:"pointer", position:"relative", transition:"background 0.3s", display:"flex", alignItems:"center", padding:"0 3px" }}>
              <div style={{ width:18, height:18, borderRadius:"50%", background:"#fff", position:"absolute", left:isDark?22:3, transition:"left 0.3s", boxShadow:"0 1px 4px rgba(0,0,0,0.3)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10 }}>
                {isDark?"🌙":"☀️"}
              </div>
            </button>
          </div>
        </div>
        <div style={{ padding:"32px 40px", color:T.text }}>{pages[page]||pages.dashboard}</div>
      </main>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        @keyframes float0{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes float1{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
        @keyframes float2{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
        input::placeholder{color:#333}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#1e1e2e;border-radius:4px}
      `}</style>
    </div>
  );
}