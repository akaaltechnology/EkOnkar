/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import {
  clearParentPin,
  hasParentPin,
  isMainProfile,
  setParentPin,
  deleteMemberData,
  FamilyMember,
  getActiveProfileId,
  loadMembers,
  saveMembers,
  switchProfile,
} from "../utils/familyProfiles";
import {
  ACCENTS,
  Accent,
  Look,
  Motion,
  getAccent,
  getLook,
  getMotion,
  setAccent,
  setLook,
  setMotion,
  Density,
  GameLayout,
  GameSize,
  Hand,
  TextSize,
  ThemeChoice,
  getDensity,
  getGameLayout,
  getGameSize,
  getHand,
  getTextSize,
  getThemeChoice,
  resetLayoutSettings,
  setDensity,
  setGameLayout,
  setGameSize,
  setHand,
  setTextSize,
  setThemeChoice,
} from "../utils/settings";
import IntegrationsPanel from "./IntegrationsPanel";
import { CertificatesPanel } from "./CoursesView";
import { BRAND, telHref } from "../config/brand";

export type AccountTab =
  | "profile"
  | "family"
  | "certificates"
  | "settings"
  | "security"
  | "integrations"
  | "plan"
  | "help";

const TABS: { id: AccountTab; label: string; icon: string }[] = [
  { id: "profile", label: "My profile", icon: "🙂" },
  { id: "family", label: "Family & kids", icon: "👨‍👩‍👧" },
  { id: "certificates", label: "Certificates", icon: "🎓" },
  { id: "settings", label: "Settings", icon: "⚙️" },
  { id: "security", label: "Sign-in & security", icon: "🔒" },
  { id: "integrations", label: "Schools & integrations", icon: "🏫" },
  { id: "plan", label: "Plan & billing", icon: "💳" },
  { id: "help", label: "Help & privacy", icon: "❓" },
];

interface AccountCenterProps {
  tab: AccountTab;
  onTab: (t: AccountTab) => void;
  displayName: string;
  language: LanguageCode;
  onChangeLanguage: (l: LanguageCode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  bilingualMode: boolean;
  onToggleBilingual: () => void;
  onOpenCourses: () => void;
  renderProfile: () => React.ReactNode;
  renderSecurity: () => React.ReactNode;
  renderPlans: () => React.ReactNode;
  /** Total profiles allowed by the current plan (parent included). */
  maxProfiles?: number;
  onUpgradeProfiles?: () => void;
}

const AccountCenter: React.FC<AccountCenterProps> = (props) => {
  const { tab, onTab } = props;
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[230px_minmax(0,1fr)] gap-6">
        <nav aria-label="Account sections" className="md:sticky md:top-20 self-start min-w-0">
          <div className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={`shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-left whitespace-nowrap transition-colors ${
                  tab === t.id
                    ? "bg-amber-400 text-slate-950 font-semibold"
                    : "text-slate-300 hover:bg-[#1A1E28] hover:text-white"
                }`}
              >
                <span aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="min-w-0">
          {tab === "profile" && props.renderProfile()}
          {tab === "family" && (
            <FamilyPanel displayName={props.displayName} maxProfiles={props.maxProfiles ?? 6} onUpgrade={props.onUpgradeProfiles} />
          )}
          {tab === "certificates" && <CertificatesPanel onOpenCourses={props.onOpenCourses} />}
          {tab === "settings" && <SettingsPanel {...props} />}
          {tab === "security" && props.renderSecurity()}
          {tab === "integrations" && <IntegrationsPanel language={props.language} />}
          {tab === "plan" && props.renderPlans()}
          {tab === "help" && <HelpPanel />}
        </div>
      </div>
    </main>
  );
};

// ---------------------------------------------------------------------------

const Card: React.FC<{ title: string; desc?: string; children: React.ReactNode }> = ({ title, desc, children }) => (
  <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 sm:p-6 space-y-4">
    <div>
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {desc && <p className="text-sm text-slate-400 mt-1">{desc}</p>}
    </div>
    {children}
  </section>
);

const AVATARS = ["🦁", "🐯", "🐼", "🦊", "🐨", "🐸", "🦄", "🦜", "🐘", "🚀", "⭐", "🌻", "👧", "👦", "🧒"];

const FamilyPanel: React.FC<{ displayName: string; maxProfiles: number; onUpgrade?: () => void }> = ({
  displayName,
  maxProfiles,
  onUpgrade,
}) => {
  const [members, setMembers] = useState<FamilyMember[]>(() => loadMembers(displayName));
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🐼");
  const [year, setYear] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const activeId = getActiveProfileId();

  const update = (list: FamilyMember[]) => {
    setMembers(list);
    saveMembers(list);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (members.length >= maxProfiles) {
      onUpgrade?.();
      return;
    }
    const by = Number(year);
    update([
      ...members,
      {
        id: `kid_${Date.now().toString(36)}`,
        name: n.slice(0, 24),
        avatar,
        kind: "child",
        birthYear: by > 1990 && by <= new Date().getFullYear() ? by : undefined,
        createdAt: Date.now(),
      },
    ]);
    setName("");
    setYear("");
  };

  return (
    <div className="space-y-5">
      <Card
        title="Family & kids"
        desc="Add a profile for each child. Every profile has its own levels, streak, words and certificates. Children's profiles stay on this device and are never shared."
      >
        <ul className="grid sm:grid-cols-2 gap-3">
          {members.map((m) => (
            <li key={m.id} className="rounded-xl bg-[#171B24] border border-slate-800 p-4 flex items-center gap-3">
              <span className="text-4xl" aria-hidden="true">{m.avatar}</span>
              <div className="flex-1 min-w-0">
                <div className="text-white font-semibold truncate">
                  {m.id === "main" ? `${m.name === "Me" ? displayName : m.name}` : m.name}
                </div>
                <div className="text-xs text-slate-400">
                  {m.kind === "parent" ? "Parent (main account)" : `Child${m.birthYear ? ` · born ${m.birthYear}` : ""}`}
                  {m.id === activeId && " · playing now"}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                {m.id !== activeId && (
                  <button
                    type="button"
                    onClick={() => switchProfile(m.id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold"
                  >
                    Switch
                  </button>
                )}
                {m.kind === "child" && m.id !== activeId && (
                  confirmDelete === m.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        deleteMemberData(m.id);
                        update(members.filter((x) => x.id !== m.id));
                        setConfirmDelete(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(m.id)}
                      className="px-3 py-1.5 rounded-lg text-rose-300 hover:bg-rose-500/10 text-xs"
                    >
                      Remove
                    </button>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {isMainProfile() && <ParentPinCard />}

      <Card
        title="Add a child"
        desc={`Only a first name or nickname is needed. No email for children. ${members.length} of ${maxProfiles} profiles used.`}
      >
        <form onSubmit={add} className="space-y-4">
          <div className="grid sm:grid-cols-[1fr_140px] gap-3">
            <label className="text-sm text-slate-300">
              Name or nickname
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                required
                className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white text-base"
              />
            </label>
            <label className="text-sm text-slate-300">
              Birth year (optional)
              <input
                value={year}
                onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="2018"
                className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white text-base"
              />
            </label>
          </div>
          <div>
            <div className="text-sm text-slate-300 mb-2">Avatar</div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={avatar === a}
                  onClick={() => setAvatar(a)}
                  className={`w-11 h-11 rounded-full text-2xl ${avatar === a ? "bg-amber-400 ring-2 ring-amber-200" : "bg-[#171B24]"}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
            Add child
          </button>
        </form>
      </Card>
    </div>
  );
};

const ParentPinCard: React.FC = () => {
  const [has, setHas] = useState(hasParentPin());
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [msg, setMsg] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) return setMsg("Use 4 to 6 digits.");
    if (pin !== pin2) return setMsg("The two PINs don't match.");
    await setParentPin(pin);
    setHas(true);
    setPin("");
    setPin2("");
    setMsg("Parent PIN saved.");
  };
  return (
    <Card
      title="Parent PIN"
      desc="When a child is playing, the PIN is needed to switch back to your profile or open billing, sign-in and family settings."
    >
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        {[
          ["New PIN", pin, setPin],
          ["Repeat PIN", pin2, setPin2],
        ].map(([label, val, set]) => (
          <label key={label as string} className="text-sm text-slate-300">
            {label as string}
            <input
              type="password"
              inputMode="numeric"
              value={val as string}
              onChange={(e) => (set as (v: string) => void)(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1 block w-32 text-center tracking-[0.4em] bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white text-base"
            />
          </label>
        ))}
        <button type="submit" className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
          {has ? "Change PIN" : "Set PIN"}
        </button>
        {has && (
          <button
            type="button"
            onClick={() => {
              clearParentPin();
              setHas(false);
              setMsg("PIN removed.");
            }}
            className="px-4 py-2.5 rounded-xl text-rose-300 hover:bg-rose-500/10 text-sm"
          >
            Remove PIN
          </button>
        )}
      </form>
      {msg && <p className="text-sm text-emerald-300" role="status">{msg}</p>}
      {has && <p className="text-xs text-slate-500">🔒 A PIN is set.</p>}
    </Card>
  );
};

const Segmented = <T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) => (
  <div className="inline-flex flex-wrap bg-[#171B24] border border-slate-700 rounded-xl p-1" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button
        key={o.id}
        type="button"
        role="radio"
        aria-checked={value === o.id}
        onClick={() => onChange(o.id)}
        className={`ek-tap px-4 py-2 rounded-lg text-sm ${value === o.id ? "bg-amber-400 text-slate-950 font-semibold" : "text-slate-300 hover:text-white"}`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const Row: React.FC<{ title: string; desc: string; children: React.ReactNode }> = ({ title, desc, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-slate-800 last:border-b-0">
    <div className="min-w-[200px] flex-1">
      <div className="text-white font-medium">{title}</div>
      <div className="text-sm text-slate-400">{desc}</div>
    </div>
    {children}
  </div>
);

const Toggle: React.FC<{ on: boolean; onClick: () => void; label: string }> = ({ on, onClick, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={onClick}
    className={`relative w-12 h-7 rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-slate-600"}`}
  >
    <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
  </button>
);

const SettingsPanel: React.FC<AccountCenterProps> = ({
  language,
  onChangeLanguage,
  soundEnabled,
  onToggleSound,
  bilingualMode,
  onToggleBilingual,
}) => {
  const [theme, setTheme] = useState<ThemeChoice>(getThemeChoice());
  const [text, setText] = useState<TextSize>(getTextSize());
  const [layout, setLayoutState] = useState<GameLayout>(getGameLayout());
  const [gameSize, setGameSizeState] = useState<GameSize>(getGameSize());
  const [density, setDensityState] = useState<Density>(getDensity());
  const [hand, setHandState] = useState<Hand>(getHand());
  const [accent, setAccentState] = useState<Accent>(getAccent());
  const [look, setLookState] = useState<Look>(getLook());
  const [motion, setMotionState] = useState<Motion>(getMotion());
  const [notif, setNotif] = useState<string>(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  return (
    <Card title="Settings" desc="These settings apply to the profile that is playing now.">
      <div>
        <Row title="Appearance" desc="Follow your phone, or always use light or dark.">
          <Segmented
            label="Theme"
            value={theme}
            onChange={(v) => {
              setTheme(v);
              setThemeChoice(v);
            }}
            options={[
              { id: "system", label: "📱 Auto" },
              { id: "light", label: "☀️ Light" },
              { id: "dark", label: "🌙 Dark" },
            ]}
          />
        </Row>
        <Row title="Colour theme" desc="Pick the colours for buttons, highlights and the background glow.">
          <div role="radiogroup" aria-label="Colour theme" className="flex flex-wrap gap-2">
            {ACCENTS.map((c) => {
              const on = accent === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setAccentState(c.id);
                    setAccent(c.id);
                  }}
                  className={`ek-tap flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-semibold ${
                    on ? "border-white/60 text-white" : "border-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  <span
                    className="w-9 h-9 rounded-full grid place-items-center shadow-md"
                    style={{ background: `linear-gradient(135deg, ${c.a} 0%, ${c.a} 50%, ${c.b} 50%, ${c.b} 100%)` }}
                  >
                    {on && <span className="text-white text-base font-bold drop-shadow">✓</span>}
                  </span>
                  {c.name}
                </button>
              );
            })}
          </div>
        </Row>
        <Row title="Look" desc="Glass gives frosted cards over a softly moving colour glow. Solid is plainer and saves battery.">
          <Segmented
            label="Look"
            value={look}
            onChange={(v) => {
              setLookState(v);
              setLook(v);
            }}
            options={[
              { id: "glass", label: "🫧 Glass" },
              { id: "solid", label: "▭ Solid" },
            ]}
          />
        </Row>
        <Row title="Motion effects" desc="Moving background and gentle card animations. Turn off if motion bothers you.">
          <Segmented
            label="Motion effects"
            value={motion}
            onChange={(v) => {
              setMotionState(v);
              setMotion(v);
            }}
            options={[
              { id: "on", label: "✨ On" },
              { id: "off", label: "Off" },
            ]}
          />
        </Row>
        <Row title="Text size" desc="Larger text is easier for young readers and grandparents. The whole app scales.">
          <Segmented
            label="Text size"
            value={text}
            onChange={(v) => {
              setText(v);
              setTextSize(v);
            }}
            options={[
              { id: "small", label: "A Small" },
              { id: "normal", label: "A Normal" },
              { id: "large", label: "A Large" },
              { id: "xlarge", label: "A Extra large" },
            ]}
          />
        </Row>
        <Row title="Game layout" desc="Auto puts the wheel beside the crossword on big screens and phones held sideways, and below it on phones held upright.">
          <Segmented
            label="Game layout"
            value={layout}
            onChange={(v) => {
              setLayoutState(v);
              setGameLayout(v);
            }}
            options={[
              { id: "auto", label: "✨ Auto" },
              { id: "side", label: "◧ Side by side" },
              { id: "stacked", label: "⬓ Stacked" },
            ]}
          />
        </Row>
        <Row title="Game size" desc="Make the letter wheel and crossword smaller or bigger.">
          <Segmented
            label="Game size"
            value={gameSize}
            onChange={(v) => {
              setGameSizeState(v);
              setGameSize(v);
            }}
            options={[
              { id: "small", label: "Small" },
              { id: "medium", label: "Medium" },
              { id: "large", label: "Large" },
            ]}
          />
        </Row>
        <Row title="Spacing" desc="Compact fits more on small screens.">
          <Segmented
            label="Spacing"
            value={density}
            onChange={(v) => {
              setDensityState(v);
              setDensity(v);
            }}
            options={[
              { id: "comfortable", label: "Comfortable" },
              { id: "compact", label: "Compact" },
            ]}
          />
        </Row>
        <Row title="Wheel side" desc="Left-handed puts the letter wheel on the left when it sits beside the crossword.">
          <Segmented
            label="Wheel side"
            value={hand}
            onChange={(v) => {
              setHandState(v);
              setHand(v);
            }}
            options={[
              { id: "right", label: "✋ Right-handed" },
              { id: "left", label: "🤚 Left-handed" },
            ]}
          />
        </Row>
        <Row title="Reset display" desc="Go back to the standard look and layout.">
          <button
            type="button"
            onClick={() => {
              resetLayoutSettings();
              setText(getTextSize());
              setLayoutState(getGameLayout());
              setGameSizeState(getGameSize());
              setDensityState(getDensity());
              setHandState(getHand());
              setAccentState(getAccent());
              setLookState(getLook());
              setMotionState(getMotion());
            }}
            className="ek-tap px-4 py-2 rounded-xl text-sm font-semibold bg-[#171B24] border border-slate-700 text-slate-200 hover:text-white"
          >
            Reset to default
          </button>
        </Row>
        <Row title="Learning language" desc="The language for puzzles, review and the Kids corner.">
          <select
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white text-sm"
            aria-label="Learning language"
          >
            {(Object.keys(LANGUAGE_PACKS) as LanguageCode[]).map((l) => (
              <option key={l} value={l}>
                {LANGUAGE_PACKS[l].nameNative} · {LANGUAGE_PACKS[l].nameEn}
              </option>
            ))}
          </select>
        </Row>
        <Row title="English meanings" desc="Show English meanings and pronunciation next to words.">
          <Toggle on={bilingualMode} onClick={onToggleBilingual} label="English meanings" />
        </Row>
        <Row title="Sound effects" desc="Clicks, cheers and celebration sounds.">
          <Toggle on={soundEnabled} onClick={onToggleSound} label="Sound effects" />
        </Row>
        <Row title="Reminders" desc="Allow notifications so we can remind you to keep your streak.">
          {notif === "granted" ? (
            <span className="text-sm text-emerald-300">✓ Allowed</span>
          ) : notif === "unsupported" ? (
            <span className="text-sm text-slate-400">Not available on this device</span>
          ) : notif === "denied" ? (
            <span className="text-sm text-slate-400">Blocked in your browser settings</span>
          ) : (
            <button
              type="button"
              onClick={async () => setNotif(await Notification.requestPermission())}
              className="px-4 py-2 rounded-lg bg-[#1E222D] hover:bg-slate-700 text-amber-300 text-sm font-semibold"
            >
              Allow reminders
            </button>
          )}
        </Row>
      </div>
    </Card>
  );
};

const HelpPanel: React.FC = () => (
  <div className="space-y-5">
    <Card title="Help">
      <ul className="space-y-3 text-sm text-slate-300">
        <li>🧩 <b className="text-white">How to play:</b> drag across the letters on the wheel to make a word, then let go (or tap letters and press Submit).</li>
        <li>🔥 <b className="text-white">Streaks:</b> solve at least one word a day. Every 7 days in a row earns a streak freeze.</li>
        <li>👨‍👩‍👧 <b className="text-white">Kids:</b> add each child under Family & kids so their progress stays separate.</li>
        <li>🏫 <b className="text-white">Teachers:</b> see Schools & integrations to share levels with your class.</li>
      </ul>
    </Card>
    <Card title="Privacy">
      <ul className="space-y-2 text-sm text-slate-300 list-disc ps-5">
        <li>Children's profiles are stored only on this device. We do not collect children's names or emails.</li>
        <li>No advertising and no third-party tracking in the Kids corner.</li>
        <li>Signed-in accounts sync progress for the main profile only.</li>
        <li>You can delete a child's profile and all its data at any time under Family & kids.</li>
      </ul>
    </Card>
    <Card title="Contact">
      <p className="text-sm text-slate-300">
        {BRAND.name} is made by {BRAND.company}, {BRAND.location}.
        <br />
        Phone:{" "}
        <a href={telHref(BRAND.phone)} className="text-white font-semibold underline decoration-slate-600">
          {BRAND.phone}
        </a>
        {BRAND.email && (
          <>
            <br />
            Email:{" "}
            <a href={`mailto:${BRAND.email}`} className="text-white font-semibold underline decoration-slate-600">
              {BRAND.email}
            </a>
          </>
        )}
      </p>
    </Card>
    <Card title="Open-source credits">
      <p className="text-sm text-slate-300 mb-2">This app is built with free and open-source design tools. Thank you to their makers.</p>
      <ul className="space-y-1.5 text-sm text-slate-300 list-disc ps-5">
        <li><b className="text-white">Fluent Emoji</b> pictures by Microsoft (MIT licence)</li>
        <li><b className="text-white">Baloo 2, Baloo Paaji 2, Baloo Bhai 2</b> fonts by Ek Type (SIL Open Font License)</li>
        <li><b className="text-white">Noto Sans</b> CJK fonts by Google (SIL Open Font License)</li>
        <li><b className="text-white">Lucide</b> icons (ISC licence)</li>
        <li><b className="text-white">Motion</b> animations (MIT licence) and <b className="text-white">canvas-confetti</b> (ISC licence)</li>
        <li><b className="text-white">React</b>, <b className="text-white">Vite</b> and <b className="text-white">Tailwind CSS</b> (MIT licence)</li>
      </ul>
    </Card>
  </div>
);

export default AccountCenter;
