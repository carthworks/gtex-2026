"use client";

import { useState } from "react";
import { Check, Save, UserCog, X } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import type { SenderProfile } from "@/types/company";

interface SenderSettingsModalProps {
  profile: SenderProfile;
  onClose: () => void;
  onSaved: (profile: SenderProfile) => void;
}

export function SenderSettingsModal({
  profile,
  onClose,
  onSaved,
}: SenderSettingsModalProps) {
  const [form, setForm] = useState<SenderProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(apiUrl("/api/outreach"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = await res.json();
        onSaved(data.senderProfile);
        setSavedOk(true);
        setTimeout(() => {
          onClose();
        }, 500);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Outreach Sender Profile
              </h2>
              <p className="text-xs text-slate-500">
                Personalizes your LinkedIn, email, and partnership message templates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Your Name
              </label>
              <input
                type="text"
                required
                value={form.senderName}
                onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Your Role / Title
              </label>
              <input
                type="text"
                required
                value={form.senderRole}
                onChange={(e) => setForm({ ...form, senderRole: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Company / Brand Name
              </label>
              <input
                type="text"
                required
                value={form.senderCompany}
                onChange={(e) =>
                  setForm({ ...form, senderCompany: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Your Website / Calendar Link
              </label>
              <input
                type="text"
                value={form.senderWebsite}
                onChange={(e) =>
                  setForm({ ...form, senderWebsite: e.target.value })
                }
                placeholder="https://yourcompany.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Value Proposition (What you offer global clients)
            </label>
            <textarea
              rows={3}
              required
              value={form.valueProposition}
              onChange={(e) =>
                setForm({ ...form, valueProposition: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Call To Action
            </label>
            <input
              type="text"
              required
              value={form.callToAction}
              onChange={(e) => setForm({ ...form, callToAction: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {savedOk ? (
                <>
                  <Check className="h-4 w-4" /> Saved
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Profile"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
