import type { CompanyRecord, OutreachStatus, SenderProfile } from "@/types/company";

export const STATUS_META: Record<
  OutreachStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  new: {
    label: "New",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotClass: "bg-slate-400",
  },
  shortlisted: {
    label: "Shortlisted",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    dotClass: "bg-amber-500",
  },
  contacted: {
    label: "Contacted",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    dotClass: "bg-blue-500",
  },
  replied: {
    label: "Replied",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    dotClass: "bg-violet-500",
  },
  meeting_booked: {
    label: "Meeting Booked",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  not_interested: {
    label: "Not Interested",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-400",
  },
};

export interface OutreachTemplate {
  id: string;
  label: string;
  channel: "linkedin" | "email" | "website";
  subject: (company: CompanyRecord, sender: SenderProfile) => string;
  body: (company: CompanyRecord, sender: SenderProfile) => string;
}

export const OUTREACH_TEMPLATES: OutreachTemplate[] = [
  {
    id: "linkedin_intro",
    label: "LinkedIn Intro DM",
    channel: "linkedin",
    subject: (c) => `Connecting with ${c.name}`,
    body: (c, s) => {
      const sector = c.sectors[0] || "technology";
      return `Hi ${c.name} team,

I came across your profile in the ${sector} space (${c.country}) and was really impressed by what you are building.

I'm ${s.senderName}, ${s.senderRole} at ${s.senderCompany} — ${s.valueProposition}.

${s.callToAction}

Best regards,
${s.senderName}
${s.senderCompany}${s.senderWebsite ? `\n${s.senderWebsite}` : ""}`;
    },
  },
  {
    id: "cold_email",
    label: "Cold Email / Contact Form",
    channel: "email",
    subject: (c, s) =>
      `Partnership opportunity with ${c.name} <> ${s.senderCompany}`,
    body: (c, s) => {
      const sector = c.sectors.slice(0, 2).join(" & ") || "your industry";
      return `Hello ${c.name} Team,

I've been following your work in ${sector} out of ${c.country} and see strong alignment with the global clients we support.

At ${s.senderCompany}, ${s.valueProposition}.

${s.callToAction}

Warm regards,
${s.senderName}
${s.senderRole}, ${s.senderCompany}${s.senderWebsite ? `\n${s.senderWebsite}` : ""}`;
    },
  },
  {
    id: "event_booth",
    label: "Event / Stand Meeting Request",
    channel: "linkedin",
    subject: (c) => `Quick hello at ${c.standNo || "the event"}?`,
    body: (c, s) => {
      const location = c.standNo
        ? `at Stand ${c.standNo}${c.hall ? ` (Hall ${c.hall})` : ""}`
        : "at the event";
      const sector = c.sectors[0] || "tech";
      return `Hi ${c.name} team,

Saw that you're exhibiting ${location} in the ${sector} track! We work with global teams from ${c.country} and beyond — at ${s.senderCompany}, ${s.valueProposition}.

Would love to stop by your stand or set up a brief 10-minute chat to explore how we could collaborate. What time works best?

Best,
${s.senderName}
${s.senderRole} | ${s.senderCompany}`;
    },
  },
  {
    id: "global_partnership",
    label: "Global Distribution / Client Pitch",
    channel: "website",
    subject: (c, s) => `Expanding ${c.name} globally — ${s.senderCompany}`,
    body: (c, s) => {
      const specialties = c.subClasses.slice(0, 3).join(", ") || c.sectors[0] || "your solutions";
      return `Dear ${c.name} Leadership,

We are reaching out to select companies specializing in ${specialties}. Your presence in ${c.country} stood out to our team.

At ${s.senderCompany}, ${s.valueProposition}. We'd love to explore a commercial or client partnership that helps both teams grow internationally.

${s.callToAction}

Sincerely,
${s.senderName}
${s.senderRole}, ${s.senderCompany}${s.senderWebsite ? `\n${s.senderWebsite}` : ""}`;
    },
  },
];
