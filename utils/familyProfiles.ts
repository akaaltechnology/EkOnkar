/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Family profiles on one device (a parent plus children).
 *
 * Each profile gets its own progress, streak, review deck, history and
 * settings by giving that profile's localStorage keys a suffix. The parent
 * ("main") profile uses the plain keys, so existing progress is untouched.
 * Only the main profile syncs to the signed-in cloud account.
 */

export interface FamilyMember {
  id: string;
  name: string;
  avatar: string;
  kind: "parent" | "child";
  birthYear?: number;
  createdAt: number;
}

const MEMBERS_KEY = "ekonkar_family_v1";
const ACTIVE_KEY = "ekonkar_active_profile_v1";
/** Keys shared by the whole device, never per-profile. */
const PIN_KEY = "ekonkar_parent_pin_v1";
const GLOBAL_KEYS = new Set([
  MEMBERS_KEY, ACTIVE_KEY, PIN_KEY, "ekonkar_device_theme_v1",
  // Downloaded app settings and content, the same for every profile
  "glyphi_payments_config_v1", "glyphi_live_content_v1",
]);

let installed = false;
let activeId = "main";

/** The original, un-scoped storage functions (captured before any patching). */
const ORIG =
  typeof Storage !== "undefined"
    ? {
        get: Storage.prototype.getItem,
        set: Storage.prototype.setItem,
        remove: Storage.prototype.removeItem,
      }
    : null;

function rawGet(key: string): string | null {
  try {
    return ORIG ? ORIG.get.call(window.localStorage, key) : null;
  } catch {
    return null;
  }
}

function rawSet(key: string, value: string): void {
  try {
    ORIG?.set.call(window.localStorage, key, value);
  } catch {
    // ignore
  }
}

/** Call once, before the app first reads localStorage. */
export function installProfileStorage(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;
  activeId = rawGet(ACTIVE_KEY) || "main";
  if (activeId === "main") return;
  if (!ORIG) return;
  const proto = Storage.prototype;
  const origGet = ORIG.get;
  const origSet = ORIG.set;
  const origRemove = ORIG.remove;
  const scoped = function (this: Storage, key: string) {
    return this === window.localStorage && !GLOBAL_KEYS.has(key) ? `${key}::${activeId}` : key;
  };
  proto.getItem = function (key: string) {
    return origGet.call(this, scoped.call(this, key));
  };
  proto.setItem = function (key: string, value: string) {
    return origSet.call(this, scoped.call(this, key), value);
  };
  proto.removeItem = function (key: string) {
    return origRemove.call(this, scoped.call(this, key));
  };
}

export function getActiveProfileId(): string {
  return activeId;
}

export function isMainProfile(): boolean {
  return activeId === "main";
}

export function loadMembers(mainName = "Me"): FamilyMember[] {
  try {
    const list = JSON.parse(rawGet(MEMBERS_KEY) || "[]") as FamilyMember[];
    if (list.some((m) => m.id === "main")) return list;
    return [{ id: "main", name: mainName, avatar: "🦁", kind: "parent", createdAt: Date.now() }, ...list];
  } catch {
    return [{ id: "main", name: mainName, avatar: "🦁", kind: "parent", createdAt: Date.now() }];
  }
}

export function saveMembers(list: FamilyMember[]): void {
  rawSet(MEMBERS_KEY, JSON.stringify(list));
}

export function getActiveMember(): FamilyMember | undefined {
  return loadMembers().find((m) => m.id === activeId);
}

/** Switches profile and reloads so every screen picks up that profile's data. */
export function switchProfile(id: string): void {
  rawSet(ACTIVE_KEY, id);
  window.location.reload();
}

/** Removes all of a child profile's saved data on this device. */
export function deleteMemberData(id: string): void {
  if (id === "main" || !ORIG) return;
  try {
    const ls = window.localStorage;
    const doomed: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.endsWith(`::${id}`)) doomed.push(k);
    }
    doomed.forEach((k) => ORIG.remove.call(ls, k));
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Parent PIN: stops a child switching to the parent profile or opening
// billing, security and family settings. Stored as a salted hash.
// ---------------------------------------------------------------------------

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function hasParentPin(): boolean {
  return Boolean(rawGet(PIN_KEY));
}

export async function setParentPin(pin: string): Promise<void> {
  const salt = Math.random().toString(36).slice(2, 10);
  rawSet(PIN_KEY, `${salt}:${await sha256(`${salt}:${pin}`)}`);
}

export function clearParentPin(): void {
  try {
    ORIG?.remove.call(window.localStorage, PIN_KEY);
  } catch {
    // ignore
  }
}

export async function checkParentPin(pin: string): Promise<boolean> {
  const stored = rawGet(PIN_KEY);
  if (!stored) return true;
  const [salt, hash] = stored.split(":");
  return (await sha256(`${salt}:${pin}`)) === hash;
}

/** True when a child is playing and a PIN is set, so parent areas need the PIN. */
export function parentAreasLocked(): boolean {
  return !isMainProfile() && hasParentPin();
}
