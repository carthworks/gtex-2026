"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Cpu,
  Globe,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SurveyInsightsData } from "@/lib/insights";

interface InsightsViewProps {
  insights: SurveyInsightsData;
  onFilterByDomain: (domain: string) => void;
  onFilterByCountry: (country: string) => void;
  onFilterByTech: (tech: string) => void;
  onFilterByCountryAndDomain: (country: string, domain: string) => void;
}

type SurveySection =
  | "overview"
  | "domains"
  | "countries"
  | "technologies"
  | "matrix";

const REGION_BAR_COLORS: Record<string, string> = {
  "Middle East": "bg-amber-500",
  "Asia-Pacific": "bg-emerald-500",
  Europe: "bg-indigo-500",
  "North America": "bg-violet-500",
  Africa: "bg-rose-500",
  "Latin America": "bg-teal-500",
  Other: "bg-slate-400",
};

export function InsightsView({
  insights,
  onFilterByDomain,
  onFilterByCountry,
  onFilterByTech,
  onFilterByCountryAndDomain,
}: InsightsViewProps) {
  const [section, setSection] = useState<SurveySection>("overview");
  const [domainQuery, setDomainQuery] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [countryRegionFilter, setCountryRegionFilter] = useState("");
  const [techQuery, setTechQuery] = useState("");

  const { summary } = insights;

  const filteredDomains = useMemo(() => {
    const q = domainQuery.trim().toLowerCase();
    if (!q) return insights.domains;
    return insights.domains.filter(
      (d) =>
        d.domain.toLowerCase().includes(q) ||
        d.topTechnologies.some((t) => t.tech.toLowerCase().includes(q)) ||
        d.topCountries.some((c) => c.country.toLowerCase().includes(q))
    );
  }, [insights.domains, domainQuery]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    return insights.countries.filter((c) => {
      if (countryRegionFilter && c.region !== countryRegionFilter) return false;
      if (!q) return true;
      return (
        c.country.toLowerCase().includes(q) ||
        c.topDomains.some((d) => d.domain.toLowerCase().includes(q)) ||
        c.topTechnologies.some((t) => t.tech.toLowerCase().includes(q))
      );
    });
  }, [insights.countries, countryQuery, countryRegionFilter]);

  const filteredTechs = useMemo(() => {
    const q = techQuery.trim().toLowerCase();
    if (!q) return insights.topTechnologies;
    return insights.topTechnologies.filter(
      (t) =>
        t.tech.toLowerCase().includes(q) ||
        t.topDomains.some((d) => d.toLowerCase().includes(q)) ||
        t.topCountries.some((c) => c.toLowerCase().includes(q))
    );
  }, [insights.topTechnologies, techQuery]);

  const maxHeatmapVal = useMemo(() => {
    let max = 1;
    for (const row of insights.heatmapRows) {
      for (const cell of row.cells) {
        if (cell.count > max) max = cell.count;
      }
    }
    return max;
  }, [insights.heatmapRows]);

  return (
    <div className="space-y-5">
      {/* Executive Survey Banner */}
      <div className="overflow-hidden rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Global Market Survey &amp; Business Intelligence
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
              How Current Global Tech Business Works
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Comprehensive survey of{" "}
              <strong className="text-white">
                {summary.totalCompanies.toLocaleString("en-US")} companies
              </strong>{" "}
              across{" "}
              <strong className="text-white">{summary.totalCountries} countries</strong>,{" "}
              <strong className="text-white">{summary.totalDomains} domains</strong>, and{" "}
              <strong className="text-white">
                {summary.totalTechnologies.toLocaleString("en-US")} technologies
              </strong>
              . Click any domain, country, technology, or heatmap cell to jump directly
              to those leads.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              {
                label: "Avg Domains / Co.",
                value: summary.avgDomainsPerCompany,
              },
              {
                label: "Avg Tech / Co.",
                value: summary.avgTechPerCompany,
              },
              {
                label: "Multi-Domain",
                value: `${summary.multiDomainPct}%`,
              },
              {
                label: "LinkedIn Active",
                value: `${summary.linkedinPct}%`,
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 backdrop-blur-xs"
              >
                <div className="text-[10px] font-medium text-indigo-200 uppercase">
                  {m.label}
                </div>
                <div className="mt-1 text-lg font-bold text-white tabular-nums">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Key Executive Takeaways */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {insights.takeaways.map((point, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
            >
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{point}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Section Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
        {[
          { id: "overview" as const, label: "Survey Overview", icon: BarChart3 },
          {
            id: "domains" as const,
            label: `All Domains (${insights.domains.length})`,
            icon: Layers,
          },
          {
            id: "countries" as const,
            label: `All Countries (${insights.countries.length})`,
            icon: Globe,
          },
          {
            id: "technologies" as const,
            label: `Technologies Served (${insights.topTechnologies.length})`,
            icon: Cpu,
          },
          {
            id: "matrix" as const,
            label: "Country × Domain Matrix",
            icon: TrendingUp,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: SURVEY OVERVIEW */}
      {section === "overview" && (
        <div className="space-y-5">
          {/* Regional Share Stacked Bar + Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Global Business Distribution by Region
                </h3>
                <p className="text-xs text-slate-500">
                  Share of participating companies, country diversity, and #1 domain per
                  region
                </p>
              </div>
            </div>

            {/* Stacked Share Bar */}
            <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
              {insights.regions.map((r) => (
                <div
                  key={r.region}
                  style={{ width: `${Math.max(1.5, r.sharePct)}%` }}
                  className={`${REGION_BAR_COLORS[r.region] || "bg-slate-400"} transition-all`}
                  title={`${r.region}: ${r.count} companies (${r.sharePct}%)`}
                />
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {insights.regions.map((r) => (
                <div
                  key={r.region}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          REGION_BAR_COLORS[r.region] || "bg-slate-400"
                        }`}
                      />
                      {r.region}
                    </span>
                    <span className="text-xs font-bold text-indigo-700 tabular-nums">
                      {r.sharePct}%
                    </span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
                    {r.count.toLocaleString("en-US")}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      ({r.countryCount} countries)
                    </span>
                  </div>
                  <div className="mt-2 truncate text-[11px] text-slate-500">
                    Top domain:{" "}
                    <strong className="text-slate-700">{r.topDomain}</strong>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    LinkedIn reachability: {r.linkedinPct}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Business Model Breadth + Digital Channel Maturity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Specialist vs Platform */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="text-base font-bold text-slate-900">
                Business Model Scope: Specialists vs Multi-Domain Platforms
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                How many industry domains each company serves simultaneously
              </p>
              <div className="mt-4 space-y-3.5">
                {insights.breadthDistribution.map((b) => (
                  <div key={b.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{b.label}</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {b.count.toLocaleString("en-US")} ({b.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.max(2, b.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Digital Communication Channels */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="text-base font-bold text-slate-900">
                Global Outreach &amp; Digital Channel Readiness
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Percentage of companies reachable via each communication channel
              </p>
              <div className="mt-4 space-y-3.5">
                {[
                  {
                    label: "Company Website",
                    pct: summary.websitePct,
                    color: "bg-indigo-500",
                  },
                  {
                    label: "LinkedIn Company Page (Best for B2B)",
                    pct: summary.linkedinPct,
                    color: "bg-blue-500",
                  },
                  {
                    label: "Instagram",
                    pct: summary.instagramPct,
                    color: "bg-pink-500",
                  },
                  {
                    label: "Facebook",
                    pct: summary.facebookPct,
                    color: "bg-sky-500",
                  },
                  {
                    label: "All 4 Channels Active (Omnichannel)",
                    pct: summary.fullChannelPct,
                    color: "bg-emerald-500",
                  },
                ].map((ch) => (
                  <div key={ch.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{ch.label}</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {ch.pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${ch.color}`}
                        style={{ width: `${Math.max(2, ch.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Top 10 Domains + Top 10 Technologies Side-by-Side */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Top 10 Business Domains
                </h3>
                <button
                  type="button"
                  onClick={() => setSection("domains")}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View all {insights.domains.length} →
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {insights.domains.slice(0, 10).map((d, idx) => (
                  <button
                    key={d.domain}
                    type="button"
                    onClick={() => onFilterByDomain(d.domain)}
                    className="group block w-full rounded-lg p-1.5 text-left hover:bg-slate-50"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 group-hover:text-indigo-700">
                        <span className="mr-1.5 text-slate-400">#{idx + 1}</span>
                        {d.domain}
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {d.count.toLocaleString("en-US")} ({d.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500 group-hover:bg-indigo-600"
                        style={{
                          width: `${Math.max(
                            4,
                            (d.count / Math.max(1, insights.domains[0].count)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Top 10 Technologies &amp; Capabilities Served
                </h3>
                <button
                  type="button"
                  onClick={() => setSection("technologies")}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View top {insights.topTechnologies.length} →
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {insights.topTechnologies.slice(0, 10).map((t, idx) => (
                  <button
                    key={t.tech}
                    type="button"
                    onClick={() => onFilterByTech(t.tech)}
                    className="group block w-full rounded-lg p-1.5 text-left hover:bg-slate-50"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-800 group-hover:text-emerald-700">
                        <span className="mr-1.5 text-slate-400">#{idx + 1}</span>
                        {t.tech}
                      </span>
                      <span className="ml-2 shrink-0 font-semibold text-slate-700 tabular-nums">
                        {t.count.toLocaleString("en-US")} ({t.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 group-hover:bg-emerald-600"
                        style={{
                          width: `${Math.max(
                            4,
                            (t.count /
                              Math.max(1, insights.topTechnologies[0].count)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ALL DOMAINS DEEP-DIVE */}
      {section === "domains" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Complete Domain Survey ({filteredDomains.length} Domains)
              </h3>
              <p className="text-xs text-slate-500">
                Market size, leading countries, bundled technologies, and B2B
                reachability for every domain
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={domainQuery}
                onChange={(e) => setDomainQuery(e.target.value)}
                placeholder="Search domains, countries, tech..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Domain</th>
                  <th className="px-3 py-3">Companies / Share</th>
                  <th className="px-3 py-3">Leading Countries</th>
                  <th className="px-3 py-3">Top Technologies Served</th>
                  <th className="px-3 py-3">LinkedIn / Web</th>
                  <th className="px-5 py-3 text-right">Explore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDomains.map((d) => (
                  <tr key={d.domain} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {d.domain}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-indigo-700 tabular-nums">
                        {d.count.toLocaleString("en-US")}{" "}
                        <span className="font-normal text-slate-400">
                          ({d.sharePct}%)
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {d.topCountries.map((c) => (
                          <button
                            key={c.country}
                            type="button"
                            onClick={() =>
                              onFilterByCountryAndDomain(c.country, d.domain)
                            }
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-indigo-100 hover:text-indigo-700"
                          >
                            {c.country} ({c.count})
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="max-w-xs px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {d.topTechnologies.slice(0, 3).map((t) => (
                          <span
                            key={t.tech}
                            className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700"
                          >
                            {t.tech}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-slate-600 tabular-nums">
                      {d.linkedinPct}% / {d.websitePct}%
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onFilterByDomain(d.domain)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white"
                      >
                        Leads <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: ALL COUNTRIES SURVEY */}
      {section === "countries" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Country-by-Country Business Survey ({filteredCountries.length}{" "}
                Countries)
              </h3>
              <p className="text-xs text-slate-500">
                Discover what domains &amp; technologies companies from each country
                specialize in
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={countryRegionFilter}
                onChange={(e) => setCountryRegionFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Regions</option>
                {insights.regions.map((r) => (
                  <option key={r.region} value={r.region}>
                    {r.region} ({r.count})
                  </option>
                ))}
              </select>
              <div className="relative w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={countryQuery}
                  onChange={(e) => setCountryQuery(e.target.value)}
                  placeholder="Search country or tech..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Country / Region</th>
                  <th className="px-3 py-3">Companies</th>
                  <th className="px-3 py-3">Primary Domains Served</th>
                  <th className="px-3 py-3">Core Technologies</th>
                  <th className="px-3 py-3">Web / LinkedIn</th>
                  <th className="px-5 py-3 text-right">Explore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCountries.map((c) => (
                  <tr key={c.country} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {c.country}
                      </div>
                      <div className="text-[11px] text-slate-400">{c.region}</div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className="font-bold text-slate-900 tabular-nums">
                        {c.count.toLocaleString("en-US")}
                      </span>{" "}
                      <span className="text-slate-400">({c.sharePct}%)</span>
                    </td>
                    <td className="max-w-xs px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {c.topDomains.map((d) => (
                          <button
                            key={d.domain}
                            type="button"
                            onClick={() =>
                              onFilterByCountryAndDomain(c.country, d.domain)
                            }
                            className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white"
                          >
                            {d.domain} ({d.count})
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="max-w-xs px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {c.topTechnologies.slice(0, 3).map((t) => (
                          <span
                            key={t.tech}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-700"
                          >
                            {t.tech}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-slate-600 tabular-nums">
                      {c.websitePct}% / {c.linkedinPct}%
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onFilterByCountry(c.country)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600"
                      >
                        Clients <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 4: TECHNOLOGIES SERVED */}
      {section === "technologies" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Top {insights.topTechnologies.length} Technologies &amp; Solutions
                Served
              </h3>
              <p className="text-xs text-slate-500">
                Out of {summary.totalTechnologies.toLocaleString("en-US")} distinct
                capabilities across the directory. Click any technology to view its
                providers.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={techQuery}
                onChange={(e) => setTechQuery(e.target.value)}
                placeholder="Search technologies..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredTechs.map((t, idx) => (
              <button
                key={t.tech}
                type="button"
                onClick={() => onFilterByTech(t.tech)}
                className="group rounded-xl border border-slate-200 p-4 text-left transition-all hover:border-emerald-400 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      Rank #{idx + 1}
                    </span>
                    <h4 className="mt-0.5 text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                      {t.tech}
                    </h4>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                    {t.count} ({t.sharePct}%)
                  </span>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width: `${Math.max(
                        5,
                        (t.count / Math.max(1, insights.topTechnologies[0].count)) *
                          100
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1 text-[10px] text-slate-500">
                  {t.topDomains.map((d) => (
                    <span
                      key={d}
                      className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700"
                    >
                      {d}
                    </span>
                  ))}
                  {t.topCountries.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: COUNTRY x DOMAIN HEATMAP MATRIX */}
      {section === "matrix" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">
              Country × Domain Specialization Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Cross-tabulation of Top 10 Countries against Top 8 Business Domains.
              Darker cells indicate stronger concentration — click any cell to filter
              those exact companies.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1 text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left text-[11px] font-semibold text-slate-500 uppercase">
                    Country (Total)
                  </th>
                  {insights.heatmapDomains.map((dom) => (
                    <th
                      key={dom}
                      className="max-w-[110px] p-2 text-center text-[10px] font-semibold text-slate-600"
                    >
                      <span className="line-clamp-2">{dom}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {insights.heatmapRows.map((row) => (
                  <tr key={row.country}>
                    <td className="p-2 font-semibold text-slate-800 whitespace-nowrap">
                      {row.country}{" "}
                      <span className="font-normal text-slate-400">
                        ({row.total})
                      </span>
                    </td>
                    {row.cells.map((cell) => {
                      const ratio = cell.count / maxHeatmapVal;
                      const bgClass =
                        cell.count === 0
                          ? "bg-slate-50 text-slate-300"
                          : ratio > 0.65
                            ? "bg-indigo-600 text-white font-bold"
                            : ratio > 0.35
                              ? "bg-indigo-400 text-white font-semibold"
                              : ratio > 0.15
                                ? "bg-indigo-200 text-indigo-900 font-semibold"
                                : "bg-indigo-50 text-indigo-700 font-medium";
                      return (
                        <td key={cell.domain} className="p-0.5 text-center">
                          <button
                            type="button"
                            disabled={cell.count === 0}
                            onClick={() =>
                              onFilterByCountryAndDomain(row.country, cell.domain)
                            }
                            className={`h-10 w-full rounded-lg text-xs tabular-nums transition-transform hover:scale-105 disabled:cursor-default disabled:hover:scale-100 ${bgClass}`}
                            title={`${row.country} · ${cell.domain}: ${cell.count} companies`}
                          >
                            {cell.count}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
