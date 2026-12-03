"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Facebook,
  Filter,
  Globe,
  Grid,
  Instagram,
  Layers,
  LayoutGrid,
  Linkedin,
  List,
  LogOut,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { CompanyDrawer } from "@/components/CompanyDrawer";
import { FacetFilterSection } from "@/components/FacetFilterSection";
import { InsightsView } from "@/components/InsightsView";
import { LoginModal } from "@/components/LoginModal";
import { SenderSettingsModal } from "@/components/SenderSettingsModal";
import { WorldMapView } from "@/components/WorldMapView";
import { apiUrl } from "@/lib/api-url";
import { STATUS_META } from "@/lib/outreach-templates";
import type { MapCompanyDot } from "@/lib/data-store";
import type { SurveyInsightsData } from "@/lib/insights";
import type {
  CompanyWithOutreach,
  DirectoryResponse,
  OutreachRecord,
  OutreachStatus,
  SenderProfile,
} from "@/types/company";

interface DirectoryClientProps {
  initialData: DirectoryResponse;
  initialMapDots: MapCompanyDot[];
  initialInsights: SurveyInsightsData;
  initialSenderProfile: SenderProfile;
}

type MainTab = "directory" | "categories" | "global" | "insights" | "pipeline";

interface FilterState {
  q: string;
  sectors: string[];
  sectorMode: "any" | "all";
  subClasses: string[];
  countries: string[];
  regions: string[];
  halls: string[];
  statuses: OutreachStatus[];
  hasWebsite: boolean;
  hasLinkedin: boolean;
  hasInstagram: boolean;
  hasFacebook: boolean;
  hasProfile: boolean;
  minChannels: number;
  sort: "name_asc" | "name_desc" | "country_asc" | "channels_desc" | "updated_desc";
  page: number;
  pageSize: number;
}

const DEFAULT_FILTERS: FilterState = {
  q: "",
  sectors: [],
  sectorMode: "any",
  subClasses: [],
  countries: [],
  regions: [],
  halls: [],
  statuses: [],
  hasWebsite: false,
  hasLinkedin: false,
  hasInstagram: false,
  hasFacebook: false,
  hasProfile: false,
  minChannels: 0,
  sort: "name_asc",
  page: 1,
  pageSize: 24,
};

function buildQueryString(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.sectors.length) params.set("sectors", filters.sectors.join("||"));
  if (filters.sectorMode === "all") params.set("sectorMode", "all");
  if (filters.subClasses.length)
    params.set("subClasses", filters.subClasses.join("||"));
  if (filters.countries.length)
    params.set("countries", filters.countries.join("||"));
  if (filters.regions.length) params.set("regions", filters.regions.join("||"));
  if (filters.halls.length) params.set("halls", filters.halls.join("||"));
  if (filters.statuses.length)
    params.set("statuses", filters.statuses.join("||"));
  if (filters.hasWebsite) params.set("hasWebsite", "true");
  if (filters.hasLinkedin) params.set("hasLinkedin", "true");
  if (filters.hasInstagram) params.set("hasInstagram", "true");
  if (filters.hasFacebook) params.set("hasFacebook", "true");
  if (filters.hasProfile) params.set("hasProfile", "true");
  if (filters.minChannels > 0)
    params.set("minChannels", String(filters.minChannels));
  if (filters.sort !== "name_asc") params.set("sort", filters.sort);
  params.set("page", String(filters.page));
  params.set("pageSize", String(filters.pageSize));
  return params.toString();
}

export function DirectoryClient({
  initialData,
  initialMapDots,
  initialInsights,
  initialSenderProfile,
}: DirectoryClientProps) {
  const [activeTab, setActiveTab] = useState<MainTab>("directory");
  const [data, setData] = useState<DirectoryResponse>(initialData);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [loading, setLoading] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [selectedCompany, setSelectedCompany] =
    useState<CompanyWithOutreach | null>(null);
  const [senderProfile, setSenderProfile] =
    useState<SenderProfile>(initialSenderProfile);
  const [showSenderModal, setShowSenderModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [countrySearch, setCountrySearch] = useState("");
  const [mapRefreshKey, setMapRefreshKey] = useState(0);
  const [authUser, setAuthUser] = useState<{
    displayName: string;
    identifier: string;
  } | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("globalconnect_auth_user");
      if (saved) {
        setAuthUser(JSON.parse(saved));
      }
    } catch {
      // ignore
    } finally {
      setAuthReady(true);
    }
  }, []);

  function handleLogout() {
    try {
      sessionStorage.removeItem("globalconnect_auth_user");
    } catch {
      // ignore
    }
    setAuthUser(null);
  }

  const isFirstRender = useRef(true);

  // Debounce search input -> filters.q
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.q === searchInput ? prev : { ...prev, q: searchInput, page: 1 }
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchDirectory = useCallback(async (currentFilters: FilterState) => {
    setLoading(true);
    try {
      const qs = buildQueryString(currentFilters);
      const res = await fetch(apiUrl(`/api/companies?${qs}`), { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as DirectoryResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchDirectory(filters);
  }, [filters, fetchDirectory]);

  function toggleArrayFilter<K extends "sectors" | "subClasses" | "countries" | "regions" | "halls" | "statuses">(
    key: K,
    value: FilterState[K][number]
  ) {
    setFilters((prev) => {
      const arr = prev[key] as string[];
      const next = arr.includes(value)
        ? arr.filter((v) => v !== value)
        : [...arr, value];
      return { ...prev, [key]: next, page: 1 };
    });
  }

  function resetAllFilters() {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
    setSelectedIds([]);
  }

  function jumpToSector(sector: string) {
    setFilters({ ...DEFAULT_FILTERS, sectors: [sector] });
    setSearchInput("");
    setActiveTab("directory");
  }

  function jumpToRegion(region: string) {
    setFilters({ ...DEFAULT_FILTERS, regions: [region] });
    setSearchInput("");
    setActiveTab("directory");
  }

  function jumpToCountry(country: string) {
    setFilters({ ...DEFAULT_FILTERS, countries: [country] });
    setSearchInput("");
    setActiveTab("directory");
  }

  function jumpToTech(tech: string) {
    setFilters({ ...DEFAULT_FILTERS, subClasses: [tech] });
    setSearchInput("");
    setActiveTab("directory");
  }

  function jumpToCountryAndDomain(country: string, domain: string) {
    setFilters({
      ...DEFAULT_FILTERS,
      countries: [country],
      sectors: [domain],
    });
    setSearchInput("");
    setActiveTab("directory");
  }

  function openPipelineTab() {
    setActiveTab("pipeline");
    setFilters((prev) => ({
      ...prev,
      statuses: ["shortlisted", "contacted", "replied", "meeting_booked"],
      page: 1,
    }));
  }

  function handleOutreachUpdated(companyId: string, record: OutreachRecord) {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === companyId ? { ...item, outreach: record } : item
      ),
    }));
    setSelectedCompany((prev) =>
      prev && prev.id === companyId ? { ...prev, outreach: record } : prev
    );
    setMapRefreshKey((k) => k + 1);
    // Refresh counts/facets in background
    fetchDirectory(filters);
  }

  async function handleSelectCompanyById(companyId: string) {
    const existing = data.items.find((c) => c.id === companyId);
    if (existing) {
      setSelectedCompany(existing);
      return;
    }
    try {
      const res = await fetch(
        apiUrl(`/api/companies?id=${encodeURIComponent(companyId)}`),
        {
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.company) setSelectedCompany(json.company);
      }
    } catch {
      // ignore
    }
  }

  async function handleBulkStatus(status: OutreachStatus) {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch(apiUrl("/api/outreach"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyIds: selectedIds, status }),
      });
      if (res.ok) {
        setSelectedIds([]);
        fetchDirectory(filters);
      }
    } finally {
      setBulkBusy(false);
    }
  }

  function toggleSelectId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAllVisible() {
    const visibleIds = data.items.map((i) => i.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  const activeFilterCount = useMemo(() => {
    return (
      (filters.q.trim() ? 1 : 0) +
      filters.sectors.length +
      filters.subClasses.length +
      filters.countries.length +
      filters.regions.length +
      filters.halls.length +
      filters.statuses.length +
      (filters.hasWebsite ? 1 : 0) +
      (filters.hasLinkedin ? 1 : 0) +
      (filters.hasInstagram ? 1 : 0) +
      (filters.hasFacebook ? 1 : 0) +
      (filters.hasProfile ? 1 : 0) +
      (filters.minChannels > 0 ? 1 : 0)
    );
  }, [filters]);

  const filterQueryString = useMemo(() => buildQueryString(filters), [filters]);

  const exportUrl = useMemo(() => {
    return apiUrl(`/api/companies/export?${filterQueryString}`);
  }, [filterQueryString]);

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return data.facets.sectors;
    return data.facets.sectors.filter((s) => s.value.toLowerCase().includes(q));
  }, [data.facets.sectors, categorySearch]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return data.facets.countries;
    return data.facets.countries.filter((c) => c.value.toLowerCase().includes(q));
  }, [data.facets.countries, countrySearch]);

  const filterSidebarContent = (
    <div className="space-y-1">
      {/* Outreach Status */}
      <div className="border-b border-slate-200/80 pb-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
            Outreach Status
          </span>
          {filters.statuses.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setFilters((p) => ({ ...p, statuses: [], page: 1 }))
              }
              className="text-[11px] font-medium text-slate-400 hover:text-rose-600"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {data.facets.statuses.map((st) => {
            const key = st.value as OutreachStatus;
            const meta = STATUS_META[key];
            if (!meta) return null;
            const active = filters.statuses.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleArrayFilter("statuses", key)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? `${meta.badgeClass} ring-2 ring-indigo-500/25`
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                {meta.label}
                <span className="opacity-65">({st.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Regions */}
      <FacetFilterSection
        title="World Regions"
        items={data.facets.regions}
        selected={filters.regions}
        onToggle={(val) => toggleArrayFilter("regions", val)}
        onClear={() => setFilters((p) => ({ ...p, regions: [], page: 1 }))}
        searchable={false}
        defaultOpen={true}
      />

      {/* Categories / Sectors */}
      <FacetFilterSection
        title="Categories / Sectors"
        items={data.facets.sectors}
        selected={filters.sectors}
        onToggle={(val) => toggleArrayFilter("sectors", val)}
        onClear={() => setFilters((p) => ({ ...p, sectors: [], page: 1 }))}
        placeholder="Search 41 sectors..."
        defaultOpen={true}
        extraHeader={
          filters.sectors.length > 1 ? (
            <div className="flex items-center justify-between rounded-lg bg-slate-100 p-1 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  setFilters((p) => ({ ...p, sectorMode: "any", page: 1 }))
                }
                className={`flex-1 rounded-md py-1 font-medium ${
                  filters.sectorMode === "any"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                Match ANY
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilters((p) => ({ ...p, sectorMode: "all", page: 1 }))
                }
                className={`flex-1 rounded-md py-1 font-medium ${
                  filters.sectorMode === "all"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                Match ALL
              </button>
            </div>
          ) : null
        }
      />

      {/* Countries */}
      <FacetFilterSection
        title="Countries"
        items={data.facets.countries}
        selected={filters.countries}
        onToggle={(val) => toggleArrayFilter("countries", val)}
        onClear={() => setFilters((p) => ({ ...p, countries: [], page: 1 }))}
        placeholder="Search 64 countries..."
        defaultOpen={true}
      />

      {/* Sub-classes */}
      <FacetFilterSection
        title="Sub-classes / Specialties"
        items={data.facets.subClasses}
        selected={filters.subClasses}
        onToggle={(val) => toggleArrayFilter("subClasses", val)}
        onClear={() => setFilters((p) => ({ ...p, subClasses: [], page: 1 }))}
        placeholder="Search 888 specialties..."
        defaultOpen={false}
      />

      {/* Halls */}
      <FacetFilterSection
        title="Hall / Zone"
        items={data.facets.halls}
        selected={filters.halls}
        onToggle={(val) => toggleArrayFilter("halls", val)}
        onClear={() => setFilters((p) => ({ ...p, halls: [], page: 1 }))}
        placeholder="Filter halls..."
        defaultOpen={false}
      />

      {/* Contact Channels */}
      <div className="pt-3.5">
        <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
          Contact Channels
        </span>
        <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          {[
            {
              key: "hasWebsite" as const,
              label: "Has Website",
              count: data.facets.channels.website,
            },
            {
              key: "hasLinkedin" as const,
              label: "Has LinkedIn",
              count: data.facets.channels.linkedin,
            },
            {
              key: "hasInstagram" as const,
              label: "Has Instagram",
              count: data.facets.channels.instagram,
            },
            {
              key: "hasFacebook" as const,
              label: "Has Facebook",
              count: data.facets.channels.facebook,
            },
            {
              key: "hasProfile" as const,
              label: "Has Company Bio",
              count: null,
            },
          ].map((ch) => (
            <label
              key={ch.key}
              className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1 hover:bg-slate-100/80"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters[ch.key]}
                  onChange={(e) =>
                    setFilters((p) => ({
                      ...p,
                      [ch.key]: e.target.checked,
                      page: 1,
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                {ch.label}
              </span>
              {ch.count !== null && (
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {ch.count}
                </span>
              )}
            </label>
          ))}
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">
            Min. Reachable Channels
          </label>
          <div className="grid grid-cols-5 gap-1">
            {[0, 1, 2, 3, 4].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() =>
                  setFilters((p) => ({ ...p, minChannels: num, page: 1 }))
                }
                className={`rounded-md py-1 text-xs font-medium ${
                  filters.minChannels === num
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {num === 0 ? "Any" : `${num}+`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                GlobalConnect
              </h1>
              <p className="text-[11px] text-slate-500">
                Worldwide B2B Directory &amp; Client Outreach Hub
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: "directory" as const, label: "Directory", icon: Building2 },
              { id: "categories" as const, label: "Categories", icon: Layers },
              { id: "global" as const, label: "World Map", icon: Globe },
              { id: "insights" as const, label: "Insights", icon: BarChart3 },
              { id: "pipeline" as const, label: "Outreach Pipeline", icon: Send },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === "pipeline") {
                      openPipelineTab();
                    } else {
                      if (activeTab === "pipeline") {
                        setFilters((p) => ({ ...p, statuses: [], page: 1 }));
                      }
                      setActiveTab(tab.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSenderModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              <UserCog className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sender Profile</span>
            </button>
            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV ({data.total})</span>
            </a>
            {authUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                title={`Signed in as ${authUser.identifier} — Click to log out`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        {/* Global KPI Strip */}
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: "Total Companies",
              value: data.stats.totalCompanies.toLocaleString("en-US"),
              sub: `${data.stats.withWebsite.toLocaleString("en-US")} with websites`,
              icon: Building2,
              accent: "text-indigo-600 bg-indigo-50",
            },
            {
              label: "Countries",
              value: data.stats.totalCountries,
              sub: `${data.facets.regions.length} world regions`,
              icon: Globe,
              accent: "text-sky-600 bg-sky-50",
            },
            {
              label: "Industry Sectors",
              value: data.stats.totalSectors,
              sub: `${data.stats.totalSubClasses} sub-classes`,
              icon: Layers,
              accent: "text-violet-600 bg-violet-50",
            },
            {
              label: "LinkedIn Reachable",
              value: data.stats.withLinkedIn.toLocaleString("en-US"),
              sub: "Direct decision-maker access",
              icon: Linkedin,
              accent: "text-blue-600 bg-blue-50",
            },
            {
              label: "Shortlisted",
              value: data.stats.shortlistedCount,
              sub: "Ready for outreach",
              icon: Sparkles,
              accent: "text-amber-600 bg-amber-50",
            },
            {
              label: "Active Outreach",
              value:
                data.stats.contactedCount +
                data.stats.repliedCount +
                data.stats.meetingCount,
              sub: `${data.stats.repliedCount} replied · ${data.stats.meetingCount} meetings`,
              icon: Users,
              accent: "text-emerald-600 bg-emerald-50",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">
                    {stat.label}
                  </span>
                  <div className={`rounded-lg p-1.5 ${stat.accent}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
                  {stat.value}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                  {stat.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* CATEGORIES EXPLORER VIEW */}
        {activeTab === "categories" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Explore All {data.facets.sectors.length} Industry Categories
                </h2>
                <p className="text-xs text-slate-500">
                  Click any category to immediately filter companies and start
                  global client outreach.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder="Search categories..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredCategories.map((sector) => {
                const pct = Math.round(
                  (sector.count / Math.max(1, data.stats.totalCompanies)) * 100
                );
                return (
                  <button
                    key={sector.value}
                    type="button"
                    onClick={() => jumpToSector(sector.value)}
                    className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-indigo-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700">
                        {sector.value}
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 tabular-nums">
                        {sector.count}
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all group-hover:bg-indigo-600"
                        style={{ width: `${Math.max(4, Math.min(100, pct * 2.5))}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {pct}% of directory · Click to filter
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* GLOBAL MARKETS & WORLD MAP VIEW */}
        {activeTab === "global" && (
          <section className="space-y-5">
            {/* Interactive Dotted World Map */}
            <WorldMapView
              initialDots={initialMapDots}
              queryString={filterQueryString}
              hasActiveFilters={activeFilterCount > 0}
              sectors={data.facets.sectors}
              onSelectCompanyId={handleSelectCompanyById}
              onJumpToCountry={jumpToCountry}
              refreshKey={mapRefreshKey}
            />

            {/* Regions Grid */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">
                Target Clients by World Region
              </h2>
              <p className="text-xs text-slate-500">
                Select a geographic region to browse companies and launch localized
                outreach.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
                {data.facets.regions.map((reg) => (
                  <button
                    key={reg.value}
                    type="button"
                    onClick={() => jumpToRegion(reg.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition-all hover:border-indigo-400 hover:bg-indigo-50/40"
                  >
                    <div className="text-xs font-semibold text-slate-600">
                      {reg.value}
                    </div>
                    <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                      {reg.count}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-indigo-600">
                      Explore clients →
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* All Countries Grid */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    All {data.facets.countries.length} Countries Represented
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click any country to filter leads from that market.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    placeholder="Search countries..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {filteredCountries.map((country) => (
                  <button
                    key={country.value}
                    type="button"
                    onClick={() => jumpToCountry(country.value)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs transition-all hover:border-indigo-300 hover:bg-indigo-50/40"
                  >
                    <span className="truncate font-medium text-slate-800">
                      {country.value}
                    </span>
                    <span className="ml-2 shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                      {country.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* MARKET INSIGHTS & SURVEY VIEW */}
        {activeTab === "insights" && (
          <InsightsView
            insights={initialInsights}
            onFilterByDomain={jumpToSector}
            onFilterByCountry={jumpToCountry}
            onFilterByTech={jumpToTech}
            onFilterByCountryAndDomain={jumpToCountryAndDomain}
          />
        )}

        {/* DIRECTORY & PIPELINE VIEWS */}
        {(activeTab === "directory" || activeTab === "pipeline") && (
          <div className="flex flex-col gap-5 lg:flex-row">
            {/* Desktop Sticky Filter Sidebar */}
            <aside className="hidden w-72 shrink-0 lg:block">
              <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                    All Filters
                    {activeFilterCount > 0 && (
                      <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </div>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  )}
                </div>
                {filterSidebarContent}
              </div>
            </aside>

            {/* Mobile Filter Drawer */}
            {mobileFiltersOpen && (
              <div className="fixed inset-0 z-40 flex lg:hidden">
                <div
                  className="fixed inset-0 bg-slate-900/40"
                  onClick={() => setMobileFiltersOpen(false)}
                />
                <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white p-4 shadow-2xl">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-bold text-slate-900">
                      Filters ({activeFilterCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    {filterSidebarContent}
                  </div>
                </div>
              </div>
            )}

            {/* Main Results Column */}
            <div className="min-w-0 flex-1 space-y-4">
              {/* Search, Sort & Controls Toolbar */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 lg:hidden"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="rounded-full bg-indigo-600 px-1.5 text-[10px] text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  {/* Main Full-Text Search */}
                  <div className="relative min-w-[220px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search by company name, bio, sector, specialty, country, stand, or notes..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => setSearchInput("")}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Sort Select */}
                  <select
                    value={filters.sort}
                    onChange={(e) =>
                      setFilters((p) => ({
                        ...p,
                        sort: e.target.value as FilterState["sort"],
                        page: 1,
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="name_asc">Sort: Name (A → Z)</option>
                    <option value="name_desc">Sort: Name (Z → A)</option>
                    <option value="country_asc">Sort: Country (A → Z)</option>
                    <option value="channels_desc">
                      Sort: Most Contact Channels
                    </option>
                    <option value="updated_desc">
                      Sort: Recently Contacted/Updated
                    </option>
                  </select>

                  {/* View Mode Toggle */}
                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`rounded-lg p-2 ${
                        viewMode === "grid"
                          ? "bg-white text-indigo-600 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Card Grid View"
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("table")}
                      className={`rounded-lg p-2 ${
                        viewMode === "table"
                          ? "bg-white text-indigo-600 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Compact Table View"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Active Filter Chips + Result Count */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-700">
                      {loading ? "Filtering..." : `${data.total.toLocaleString("en-US")} companies found`}
                    </span>
                    {filters.regions.map((r) => (
                      <span
                        key={`reg-${r}`}
                        className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700"
                      >
                        Region: {r}
                        <button
                          type="button"
                          onClick={() => toggleArrayFilter("regions", r)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {filters.countries.map((c) => (
                      <span
                        key={`cty-${c}`}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
                      >
                        {c}
                        <button
                          type="button"
                          onClick={() => toggleArrayFilter("countries", c)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {filters.sectors.map((s) => (
                      <span
                        key={`sec-${s}`}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() => toggleArrayFilter("sectors", s)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {filters.subClasses.map((sc) => (
                      <span
                        key={`sub-${sc}`}
                        className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700"
                      >
                        {sc}
                        <button
                          type="button"
                          onClick={() => toggleArrayFilter("subClasses", sc)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="ml-1 text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {/* Select Visible for Bulk Actions */}
                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    {data.items.length > 0 &&
                    data.items.every((i) => selectedIds.includes(i.id))
                      ? "Deselect page"
                      : "Select page"}
                  </button>
                </div>

                {/* Bulk Action Bar */}
                {selectedIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs text-indigo-900">
                    <span className="font-semibold">
                      {selectedIds.length} companies selected
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => handleBulkStatus("shortlisted")}
                        className="rounded-lg bg-amber-500 px-2.5 py-1 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                      >
                        Bulk Shortlist
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => handleBulkStatus("contacted")}
                        className="rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Mark Contacted
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => handleBulkStatus("new")}
                        className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        Reset to New
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="ml-1 text-slate-500 hover:text-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Empty State */}
              {data.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <Grid className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-800">
                    No companies match these filters
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Try broadening your sector, country, or contact channel filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset All Filters
                  </button>
                </div>
              ) : viewMode === "grid" ? (
                /* CARD GRID VIEW */
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {data.items.map((company) => {
                    const stMeta =
                      STATUS_META[company.outreach.status || "new"];
                    const checked = selectedIds.includes(company.id);
                    return (
                      <article
                        key={company.id}
                        className={`group flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-md ${
                          checked
                            ? "border-indigo-500 ring-2 ring-indigo-500/20"
                            : "border-slate-200/90"
                        }`}
                      >
                        <div>
                          {/* Top Row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSelectId(company.id)}
                                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedCompany(company)}
                                  className="text-left text-sm font-bold text-slate-900 group-hover:text-indigo-700"
                                >
                                  {company.name}
                                </button>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                  <span className="inline-flex items-center gap-0.5 font-medium text-slate-700">
                                    <MapPin className="h-3 w-3 text-indigo-500" />
                                    {company.country}
                                  </span>
                                  {company.standNo && (
                                    <span className="text-slate-400">
                                      · {company.standNo}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stMeta.badgeClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${stMeta.dotClass}`}
                              />
                              {stMeta.label}
                            </span>
                          </div>

                          {/* Profile Excerpt */}
                          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {company.profile ||
                              "No company description available. Click to view details or start outreach."}
                          </p>

                          {/* Sector Tags */}
                          {company.sectors.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1">
                              {company.sectors.slice(0, 3).map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => toggleArrayFilter("sectors", s)}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-indigo-100 hover:text-indigo-800"
                                >
                                  {s}
                                </button>
                              ))}
                              {company.sectors.length > 3 && (
                                <span className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-400">
                                  +{company.sectors.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Card Footer: Direct Channels + Communicate Button */}
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <div className="flex items-center gap-1.5">
                            {company.website && (
                              <a
                                href={company.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                                title="Open Website"
                              >
                                <Globe className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {company.linkedin && (
                              <a
                                href={company.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-blue-300 hover:text-blue-600"
                                title="Open LinkedIn"
                              >
                                <Linkedin className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {company.instagram && (
                              <a
                                href={company.instagram}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-pink-300 hover:text-pink-600"
                                title="Open Instagram"
                              >
                                <Instagram className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {company.facebook && (
                              <a
                                href={company.facebook}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-sky-300 hover:text-sky-600"
                                title="Open Facebook"
                              >
                                <Facebook className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedCompany(company)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Communicate
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                /* COMPACT TABLE VIEW */
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={
                              data.items.length > 0 &&
                              data.items.every((i) => selectedIds.includes(i.id))
                            }
                            onChange={toggleSelectAllVisible}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                          />
                        </th>
                        <th className="px-3 py-3">Company</th>
                        <th className="px-3 py-3">Country / Region</th>
                        <th className="px-3 py-3">Sectors</th>
                        <th className="px-3 py-3">Channels</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.items.map((company) => {
                        const stMeta =
                          STATUS_META[company.outreach.status || "new"];
                        return (
                          <tr
                            key={company.id}
                            className="hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(company.id)}
                                onChange={() => toggleSelectId(company.id)}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                              />
                            </td>
                            <td className="max-w-[240px] px-3 py-3">
                              <button
                                type="button"
                                onClick={() => setSelectedCompany(company)}
                                className="truncate font-semibold text-slate-900 hover:text-indigo-700"
                              >
                                {company.name}
                              </button>
                              {company.standNo && (
                                <div className="text-[11px] text-slate-400">
                                  Stand {company.standNo}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <div className="font-medium text-slate-700">
                                {company.country}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {company.region}
                              </div>
                            </td>
                            <td className="max-w-[240px] px-3 py-3">
                              <div className="flex flex-wrap gap-1">
                                {company.sectors.slice(0, 2).map((s) => (
                                  <span
                                    key={s}
                                    className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700"
                                  >
                                    {s}
                                  </span>
                                ))}
                                {company.sectors.length > 2 && (
                                  <span className="text-[10px] text-slate-400">
                                    +{company.sectors.length - 2}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1.5 text-slate-400">
                                {company.website && (
                                  <a
                                    href={company.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-indigo-600"
                                  >
                                    <Globe className="h-3.5 w-3.5" />
                                  </a>
                                )}
                                {company.linkedin && (
                                  <a
                                    href={company.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-blue-600"
                                  >
                                    <Linkedin className="h-3.5 w-3.5" />
                                  </a>
                                )}
                                {company.instagram && (
                                  <a
                                    href={company.instagram}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-pink-600"
                                  >
                                    <Instagram className="h-3.5 w-3.5" />
                                  </a>
                                )}
                                {company.facebook && (
                                  <a
                                    href={company.facebook}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-sky-600"
                                  >
                                    <Facebook className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stMeta.badgeClass}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${stMeta.dotClass}`}
                                />
                                {stMeta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedCompany(company)}
                                className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white"
                              >
                                Pitch
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {data.total > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    <span>
                      Page{" "}
                      <strong className="text-slate-900">{data.page}</strong> of{" "}
                      <strong className="text-slate-900">
                        {data.totalPages}
                      </strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <select
                      value={filters.pageSize}
                      onChange={(e) =>
                        setFilters((p) => ({
                          ...p,
                          pageSize: Number(e.target.value),
                          page: 1,
                        }))
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700"
                    >
                      <option value={24}>24 / page</option>
                      <option value={48}>48 / page</option>
                      <option value={96}>96 / page</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={data.page <= 1}
                      onClick={() =>
                        setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={data.page >= data.totalPages}
                      onClick={() =>
                        setFilters((p) => ({
                          ...p,
                          page: Math.min(data.totalPages, p.page + 1),
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Slide-over Company Detail & Outreach Hub */}
      <CompanyDrawer
        company={selectedCompany}
        senderProfile={senderProfile}
        onClose={() => setSelectedCompany(null)}
        onOutreachUpdated={handleOutreachUpdated}
        onOpenSenderSettings={() => setShowSenderModal(true)}
      />

      {/* Sender Profile Configuration Modal */}
      {showSenderModal && (
        <SenderSettingsModal
          profile={senderProfile}
          onClose={() => setShowSenderModal(false)}
          onSaved={(updated) => setSenderProfile(updated)}
        />
      )}

      {/* Static Login Gate Popup */}
      {(!authReady || !authUser) && (
        <LoginModal onSuccess={(user) => setAuthUser(user)} />
      )}
    </div>
  );
}
