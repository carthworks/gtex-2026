"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { OUTREACH_TEMPLATES, STATUS_META } from "@/lib/outreach-templates";
import type {
  CompanyWithOutreach,
  OutreachRecord,
  OutreachStatus,
  SenderProfile,
} from "@/types/company";

interface CompanyDrawerProps {
  company: CompanyWithOutreach | null;
  senderProfile: SenderProfile;
  onClose: () => void;
  onOutreachUpdated: (companyId: string, record: OutreachRecord) => void;
  onOpenSenderSettings: () => void;
}

const ALL_STATUSES: OutreachStatus[] = [
  "new",
  "shortlisted",
  "contacted",
  "replied",
  "meeting_booked",
  "not_interested",
];

export function CompanyDrawer({
  company,
  senderProfile,
  onClose,
  onOutreachUpdated,
  onOpenSenderSettings,
}: CompanyDrawerProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "communicate" | "history">(
    "communicate"
  );
  const [status, setStatus] = useState<OutreachStatus>("new");
  const [contactPerson, setContactPerson] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [templateId, setTemplateId] = useState(OUTREACH_TEMPLATES[0].id);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [loggingOutreach, setLoggingOutreach] = useState(false);

  useEffect(() => {
    if (!company) return;
    setStatus(company.outreach.status || "new");
    setContactPerson(company.outreach.contactPerson || "");
    setContactEmail(company.outreach.contactEmail || "");
    setNotes(company.outreach.notes || "");

    const tpl =
      OUTREACH_TEMPLATES.find((t) => t.id === templateId) || OUTREACH_TEMPLATES[0];
    setSubject(tpl.subject(company, senderProfile));
    setMessage(tpl.body(company, senderProfile));
  }, [company, templateId, senderProfile]);

  if (!company) return null;

  const currentTemplate =
    OUTREACH_TEMPLATES.find((t) => t.id === templateId) || OUTREACH_TEMPLATES[0];

  async function saveMeta(overrideStatus?: OutreachStatus) {
    if (!company) return;
    setSavingMeta(true);
    try {
      const nextStatus = overrideStatus ?? status;
      const res = await fetch(apiUrl("/api/outreach"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: company.id,
          status: nextStatus,
          contactPerson,
          contactEmail,
          notes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data.record.status);
        onOutreachUpdated(company.id, data.record);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 1800);
      }
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(
      subject ? `Subject: ${subject}\n\n${message}` : message
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleLogAndMarkContacted(
    channel: "linkedin" | "email" | "website" | "instagram" | "facebook"
  ) {
    if (!company) return;
    setLoggingOutreach(true);
    try {
      const res = await fetch(apiUrl("/api/outreach"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: company.id,
          status: status === "new" || status === "shortlisted" ? "contacted" : status,
          contactPerson,
          contactEmail,
          notes,
          logEntry: {
            channel,
            message: `${subject ? `[${subject}] ` : ""}${message}`,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data.record.status);
        onOutreachUpdated(company.id, data.record);
        setActiveTab("history");
      }
    } finally {
      setLoggingOutreach(false);
    }
  }

  function handleLaunchChannel(url: string, copyFirst = false) {
    if (copyFirst) {
      navigator.clipboard.writeText(message).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const mailtoHref = contactEmail
    ? `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(message)}`
    : "";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  <MapPin className="h-3 w-3" />
                  {company.country}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {company.region}
                </span>
                {company.standNo && (
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-600">
                    Stand {company.standNo}
                    {company.hall ? ` · Hall ${company.hall}` : ""}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                {company.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Direct Channels Bar */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {company.website && (
              <button
                type="button"
                onClick={() => handleLaunchChannel(company.website)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:border-indigo-300 hover:text-indigo-700"
              >
                <Globe className="h-3.5 w-3.5 text-indigo-600" />
                Website
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </button>
            )}
            {company.linkedin && (
              <button
                type="button"
                onClick={() => handleLaunchChannel(company.linkedin, true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                title="Copies your message & opens LinkedIn"
              >
                <Linkedin className="h-3.5 w-3.5" />
                LinkedIn (Copy &amp; Open)
              </button>
            )}
            {company.instagram && (
              <button
                type="button"
                onClick={() => handleLaunchChannel(company.instagram)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-pink-50/70 px-3 py-1.5 text-xs font-medium text-pink-700 hover:bg-pink-100"
              >
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </button>
            )}
            {company.facebook && (
              <button
                type="button"
                onClick={() => handleLaunchChannel(company.facebook)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100"
              >
                <Facebook className="h-3.5 w-3.5" />
                Facebook
              </button>
            )}
            {company.detailUrl && (
              <button
                type="button"
                onClick={() => handleLaunchChannel(company.detailUrl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <Building2 className="h-3.5 w-3.5" />
                Source Listing
              </button>
            )}
          </div>

          {/* Pipeline Status Quick Switcher */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {ALL_STATUSES.map((st) => {
              const active = status === st;
              const meta = STATUS_META[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => saveMeta(st)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? `${meta.badgeClass} ring-2 ring-indigo-500/30`
                      : "border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </button>
              );
            })}
            {savedNotice && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            )}
          </div>
        </div>

        {/* Drawer Sub-tabs */}
        <div className="flex border-b border-slate-200 px-6">
          {[
            { id: "communicate", label: "Communicate & Pitch", icon: MessageSquare },
            { id: "overview", label: "Company Profile & Tags", icon: Building2 },
            {
              id: "history",
              label: `Outreach Log (${company.outreach.logs?.length || 0})`,
              icon: Clock,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(tab.id as "overview" | "communicate" | "history")
                }
                className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
                  active
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "communicate" && (
            <div className="space-y-5">
              {/* Contact Details */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase">
                    Contact Person (Optional)
                  </label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="e.g., Sarah Jenkins, VP Sales"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 uppercase">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="partnerships@company.com"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Message Composer */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    Smart Outreach Composer
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSenderSettings}
                    className="text-xs font-medium text-indigo-600 underline hover:text-indigo-800"
                  >
                    Edit Sender Profile ({senderProfile.senderCompany})
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {OUTREACH_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        templateId === tpl.id
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 space-y-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Subject Line
                    </label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Personalized Message
                    </label>
                    <textarea
                      rows={9}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy Message
                      </>
                    )}
                  </button>

                  {mailtoHref && (
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Mail className="h-3.5 w-3.5" /> Open Email Client
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={loggingOutreach}
                    onClick={() =>
                      handleLogAndMarkContacted(currentTemplate.channel)
                    }
                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {loggingOutreach ? "Logging..." : "Log & Mark Contacted"}
                  </button>
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Internal CRM Notes
                  </label>
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={() => saveMeta()}
                    className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingMeta ? "Saving..." : "Save Contact & Notes"}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about decision makers, pricing fit, follow-up date..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Company Profile
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {company.profile || "No company profile provided in dataset."}
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <Tag className="h-3.5 w-3.5" />
                  Industry Sectors ({company.sectors.length})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {company.sectors.length > 0 ? (
                    company.sectors.map((s) => (
                      <span
                        key={s}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None listed</span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Sub-classes &amp; Specialties ({company.subClasses.length})
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {company.subClasses.length > 0 ? (
                    company.subClasses.map((sc) => (
                      <span
                        key={sc}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
                      >
                        {sc}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None listed</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-3">
              {(!company.outreach.logs || company.outreach.logs.length === 0) ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <Clock className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    No outreach logged yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Use the Communicate &amp; Pitch tab to craft a personalized message
                    and log your outreach.
                  </p>
                </div>
              ) : (
                company.outreach.logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-700 uppercase">
                        {entry.channel}
                      </span>
                      <span className="text-slate-400">
                        {new Date(entry.createdAt).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                      {entry.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
