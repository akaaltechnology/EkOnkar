/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from "react";
import { RefreshCw, UserPlus } from "lucide-react";
import { AdminData, AdminRow, LogRow, Role } from "../types";
import { Badge, Button, Card, Empty, Field, dateTimeStr, useToast } from "../ui";

const ACTION_LABEL: Record<string, string> = {
  setPlan: "Changed a plan", saveWord: "Saved a word", deleteWord: "Deleted a word", saveAnnouncement: "Saved a message",
  deleteAnnouncement: "Deleted a message", savePayments: "Changed payment settings", setAdmin: "Changed the team", syncUsers: "Synced all accounts",
};

const Team: React.FC<{ data: AdminData; role: Role; onSynced: () => void }> = ({ data, role, onSynced }) => {
  const toast = useToast();
  const [admins, setAdmins] = useState<AdminRow[] | null>(null);
  const [log, setLog] = useState<LogRow[] | null>(null);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("editor");
  const [busy, setBusy] = useState(false);
  const load = () => {
    data.listAdmins().then(setAdmins, () => setAdmins([]));
    data.listLog().then(setLog, () => setLog([]));
  };
  useEffect(load, [data]);
  const who = (uid: string) => admins?.find((a) => a.uid === uid)?.email || uid.slice(0, 8);

  const change = async (mail: string, r: Role | "none") => {
    setBusy(true);
    try {
      await data.setAdmin(mail, r);
      toast(r === "none" ? `Removed ${mail}` : `${mail} is now ${r === "owner" ? "an owner" : r === "recorder" ? "a recorder" : "an editor"}`);
      setEmail("");
      load();
    } catch (e) {
      toast((e as Error).message || "Couldn't change the team", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <Card title="Admin team" desc="Owners can do everything, including payments and the team. Editors manage words, pictures, messages and plans. Recorders only see the Voice studio, and a parent approves their recordings.">
        {admins === null ? (
          <p className="text-sm text-[#ADA5D6]">Loading…</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {admins.map((a) => (
              <li key={a.uid} className="flex items-center gap-3 py-2.5">
                <span className="flex-1 text-sm text-white truncate">{a.email || a.uid}</span>
                <Badge tone={a.role === "owner" ? "orange" : a.role === "recorder" ? "blue" : "purple"}>{a.role === "owner" ? "Owner" : a.role === "recorder" ? "Recorder" : "Editor"}</Badge>
                {role === "owner" && a.email && (
                  <Button kind="ghost" disabled={busy} onClick={() => confirm(`Remove ${a.email} from the admin team?`) && change(a.email!, "none")}>Remove</Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {role === "owner" && (
          <div className="mt-4 grid sm:grid-cols-[1fr_auto_auto] gap-2 items-end">
            <Field label="Add by email" hint="They must have signed in to Glyphi once.">
              <input className="adm-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </Field>
            <Field label="Role">
              <select className="adm-input" value={newRole} onChange={(e) => setNewRole(e.target.value as Role)}>
                <option value="editor">Editor</option>
                <option value="recorder">Recorder (voice only)</option>
                <option value="owner">Owner</option>
              </select>
            </Field>
            <Button kind="primary" icon={<UserPlus className="w-4 h-4" />} disabled={busy || !/^\S+@\S+\.\S+$/.test(email)} onClick={() => change(email.trim(), newRole)}>Add</Button>
          </div>
        )}
        {role === "owner" && (
          <div className="mt-5 pt-4 border-t border-white/10">
            <p className="text-sm text-white font-semibold">Sync all accounts</p>
            <p className="text-xs text-[#ADA5D6] mb-2">Adds any account that isn't in the subscriptions database yet (run once after setup; new accounts are added automatically).</p>
            <Button
              kind="soft"
              icon={<RefreshCw className="w-4 h-4" />}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const n = await data.syncUsers();
                  toast(`Added ${n} accounts`);
                  onSynced();
                } catch (e) {
                  toast((e as Error).message || "Sync failed", "err");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Sync now
            </Button>
          </div>
        )}
      </Card>

      <Card title="Activity" desc="The last 100 changes made in this portal.">
        {log === null ? (
          <p className="text-sm text-[#ADA5D6]">Loading…</p>
        ) : log.length === 0 ? (
          <Empty>No activity yet.</Empty>
        ) : (
          <ul className="space-y-2.5 max-h-[520px] overflow-y-auto adm-scroll pr-1">
            {log.map((l) => (
              <li key={l.id} className="text-sm">
                <span className="text-white font-semibold">{ACTION_LABEL[l.action] || l.action}</span>
                <span className="text-[#ADA5D6]"> · {who(l.by)} · {dateTimeStr(l.at)}</span>
                {Object.keys(l.details || {}).length > 0 && (
                  <span className="block text-xs text-[#8F88BD] truncate">
                    {Object.entries(l.details).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default Team;
