/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Glyphi admin portal: subscriptions, content, messages, payments and team.
 * Open /admin.html. Add ?demo=1 to try it with made-up data.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  BookOpenText, CreditCard, LayoutDashboard, LogOut, Megaphone, Menu, Mic, Users, UsersRound, X,
} from "lucide-react";
import { auth, signInWithEmail, signInWithGoogle, signOutUser } from "../services/firebase";
import { adminRoleFor, firebaseData } from "./firebaseData";
import { demoData } from "./demoData";
import { AdminData, AnnouncementRow, ContentWord, Role, SubscriptionRow } from "./types";
import { Badge, Button, Field, ToastHost, cx, useToast } from "./ui";
import Overview from "./sections/Overview";
import Subscriptions, { Filters } from "./sections/Subscriptions";
import Content from "./sections/Content";
import Updates from "./sections/Updates";
import Payments from "./sections/Payments";
import Team from "./sections/Team";
import VoiceStudio from "./sections/VoiceStudio";

type View = "overview" | "subscriptions" | "content" | "voice" | "updates" | "payments" | "team";
const NAV: { id: View; label: string; icon: React.ReactNode; owner?: boolean; recorder?: boolean }[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard className="w-5 h-5" /> },
  { id: "subscriptions", label: "Subscriptions", icon: <UsersRound className="w-5 h-5" /> },
  { id: "content", label: "Words & pictures", icon: <BookOpenText className="w-5 h-5" /> },
  { id: "voice", label: "Voice studio", icon: <Mic className="w-5 h-5" />, recorder: true },
  { id: "updates", label: "What's new", icon: <Megaphone className="w-5 h-5" /> },
  { id: "payments", label: "Payments", icon: <CreditCard className="w-5 h-5" />, owner: true },
  { id: "team", label: "Team & activity", icon: <Users className="w-5 h-5" /> },
];

const Logo: React.FC = () => (
  <span className="flex items-center gap-2">
    <img src="./brand/symbol-on-dark.svg" alt="" className="w-8 h-8" />
    <span className="text-xl font-extrabold text-white tracking-tight">Glyphi</span>
    <Badge tone="orange">Admin</Badge>
  </span>
);

const Portal: React.FC<{ data: AdminData; role: Role; who: string; onSignOut: () => void }> = ({ data, role, who, onSignOut }) => {
  const toast = useToast();
  const [view, setView] = useState<View>(() => {
    const h = location.hash.slice(1) as View;
    if (role === "recorder") return "voice";
    return NAV.some((n) => n.id === h) ? h : "overview";
  });
  const [menu, setMenu] = useState(false);
  const [rows, setRows] = useState<SubscriptionRow[]>([]);
  const [words, setWords] = useState<ContentWord[]>([]);
  const [notes, setNotes] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [subFilter, setSubFilter] = useState<Partial<Filters> | undefined>(undefined);

  const loadSubs = useCallback(() => {
    setLoading(true);
    data.listSubscriptions().then(setRows, (e) => toast(e?.message || "Couldn't load subscriptions", "err")).finally(() => setLoading(false));
  }, [data, toast]);
  const loadWords = useCallback(() => {
    data.listWords().then(setWords, (e) => toast(e?.message || "Couldn't load words", "err"));
  }, [data, toast]);
  const loadNotes = useCallback(() => {
    data.listAnnouncements().then(setNotes, (e) => toast(e?.message || "Couldn't load messages", "err"));
  }, [data, toast]);
  useEffect(() => {
    if (role === "recorder") {
      setLoading(false);
      return;
    }
    loadSubs();
    loadWords();
    loadNotes();
  }, [loadSubs, loadWords, loadNotes, role]);
  const extraWords = useMemo(() => words.filter((w) => w.status === "live").map((w) => ({ lang: w.lang, word: w.word, translit: w.translit, meaningEn: w.meaningEn })), [words]);

  const go = (v: View, filter?: Record<string, string>) => {
    if (v === "subscriptions") setSubFilter(filter ? { ...filter } : undefined);
    setView(v);
    setMenu(false);
    history.replaceState(null, "", `#${v}`);
    window.scrollTo({ top: 0 });
  };
  const nav = role === "recorder" ? NAV.filter((n) => n.recorder) : NAV.filter((n) => !n.owner || role === "owner");
  const current = NAV.find((n) => n.id === view)!;

  const sidebar = (
    <nav aria-label="Admin sections" className="space-y-1">
      {nav.map((n) => (
        <button
          key={n.id}
          type="button"
          onClick={() => go(n.id)}
          aria-current={view === n.id ? "page" : undefined}
          className={cx(
            "w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-semibold transition",
            view === n.id ? "bg-[#FF7A2F] text-white shadow-[0_3px_0_#C9500F]" : "text-[#CFC9EE] hover:bg-white/8 hover:text-white"
          )}
        >
          {n.icon}
          {n.label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="hidden lg:flex flex-col gap-6 p-5 sticky top-0 h-dvh border-r border-white/8 bg-black/10">
        <Logo />
        {sidebar}
        <div className="mt-auto space-y-2 text-xs text-[#ADA5D6]">
          <p className="truncate">{who}</p>
          <p>{role === "owner" ? "Owner" : role === "recorder" ? "Recorder" : "Editor"}{data.demo ? " · demo data" : ""}</p>
          <Button kind="ghost" icon={<LogOut className="w-4 h-4" />} onClick={onSignOut}>{data.demo ? "Leave demo" : "Sign out"}</Button>
        </div>
      </aside>

      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-[#1B1640]/85 backdrop-blur-xl border-b border-white/10">
        <Logo />
        <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="p-2 rounded-xl text-white hover:bg-white/10">
          <Menu className="w-6 h-6" />
        </button>
      </header>
      {menu && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMenu(false)}>
          <div className="absolute right-0 top-0 h-full w-[280px] bg-[#1B1640] p-4 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <span className="text-sm text-[#ADA5D6] truncate">{who}</span>
              <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className="p-2 rounded-xl text-white hover:bg-white/10"><X className="w-5 h-5" /></button>
            </div>
            {sidebar}
            <Button kind="ghost" icon={<LogOut className="w-4 h-4" />} onClick={onSignOut}>{data.demo ? "Leave demo" : "Sign out"}</Button>
          </div>
        </div>
      )}

      <main className="p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full">
        {data.demo && role !== "recorder" && (
          <div className="mb-4 rounded-xl border border-amber-300/40 bg-amber-400/10 px-4 py-2.5 text-sm text-amber-100">
            <b>Demo:</b> made-up families and payments, so you can try every screen. Nothing is saved.
          </div>
        )}
        <h1 className={cx("text-2xl sm:text-3xl font-extrabold text-white mb-5", view === "voice" && "max-sm:sr-only")}>{current.label}</h1>
        {view === "overview" && role !== "recorder" && <Overview rows={rows} onOpen={(v, f) => go(v as View, f)} />}
        {view === "subscriptions" && role !== "recorder" && <Subscriptions rows={rows} data={data} initial={subFilter} onReload={loadSubs} loading={loading} />}
        {view === "content" && role !== "recorder" && <Content data={data} words={words} reload={loadWords} />}
        {view === "voice" && <VoiceStudio data={data} role={role} extraWords={extraWords} />}
        {view === "updates" && role !== "recorder" && <Updates data={data} notes={notes} reload={loadNotes} />}
        {view === "payments" && role === "owner" && <Payments data={data} />}
        {view === "team" && role !== "recorder" && <Team data={data} role={role} onSynced={loadSubs} />}
      </main>
    </div>
  );
};

const SignIn: React.FC<{ onDemo: () => void; notAdmin: User | null }> = ({ onDemo, notAdmin }) => {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast((e as Error).message?.replace("Firebase: ", "") || "Couldn't sign in", "err");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <div className="adm-glass rounded-3xl p-6 sm:p-8 w-full max-w-[420px] space-y-5">
        <Logo />
        {notAdmin ? (
          <>
            <h1 className="text-xl font-bold text-white">This account isn't an admin</h1>
            <p className="text-sm text-[#CFC9EE]">
              Signed in as <b>{notAdmin.email}</b>. Ask an owner to add you in Team &amp; activity. Setting up the first owner? Add this ID in Firebase (see ADMIN.md):
            </p>
            <code className="block text-xs bg-black/30 rounded-xl p-3 break-all text-[#FFC3A0]">{notAdmin.uid}</code>
            <Button kind="soft" className="w-full" onClick={() => signOutUser()}>Sign out</Button>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-white">Sign in to manage Glyphi</h1>
            <Button kind="primary" className="w-full" disabled={busy} onClick={() => run(signInWithGoogle)}>Continue with Google</Button>
            <div className="flex items-center gap-3 text-xs text-[#8F88BD]"><span className="flex-1 h-px bg-white/10" />or<span className="flex-1 h-px bg-white/10" /></div>
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => signInWithEmail(email, pw)); }}>
              <Field label="Email"><input className="adm-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Password"><input className="adm-input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
              <Button kind="soft" className="w-full" disabled={busy || !email || !pw} onClick={() => run(() => signInWithEmail(email, pw))}>Sign in</Button>
            </form>
          </>
        )}
        <button type="button" onClick={onDemo} className="w-full text-sm font-semibold text-[#FFAA70] hover:underline">Try the demo with sample data</button>
      </div>
    </div>
  );
};

const AdminApp: React.FC = () => {
  const demoBuild = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ADMIN_DEMO === "1";
  const [demo, setDemo] = useState(() => demoBuild || new URLSearchParams(location.search).has("demo"));
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [role, setRole] = useState<Role | null | undefined>(undefined);
  const live = useMemo(() => (demo ? null : firebaseData()), [demo]);
  const demoSet = useMemo(() => (demo ? demoData() : null), [demo]);

  useEffect(() => {
    if (demo) return;
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setRole(undefined);
      if (u) setRole(await adminRoleFor(u.uid).catch(() => null));
    });
  }, [demo]);

  const leaveDemo = () => {
    setDemo(false);
    history.replaceState(null, "", location.pathname);
  };

  let body: React.ReactNode;
  const demoRole: Role = new URLSearchParams(location.search).get("role") === "recorder" ? "recorder" : "owner";
  if (demo && demoSet) body = <Portal data={demoSet} role={demoRole} who={demoRole === "recorder" ? "Demo recorder" : "Demo owner"} onSignOut={leaveDemo} />;
  else if (user === undefined || (user && role === undefined)) body = <div className="min-h-dvh grid place-items-center text-[#ADA5D6]">Loading…</div>;
  else if (!user || !role) body = <SignIn onDemo={() => setDemo(true)} notAdmin={user && !role ? user : null} />;
  else body = <Portal data={live!} role={role} who={user.email || user.uid} onSignOut={() => signOutUser()} />;

  return <ToastHost>{body}</ToastHost>;
};

export default AdminApp;
