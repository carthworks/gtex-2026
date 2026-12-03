import fs from "node:fs";
import path from "node:path";
import { getCompanyCoordinates } from "@/lib/country-coords";
import type {
  CompanyRecord,
  CompanyWithOutreach,
  DirectoryFacets,
  DirectoryResponse,
  FacetItem,
  OutreachLogEntry,
  OutreachRecord,
  OutreachStatus,
  SenderProfile,
} from "@/types/company";

const DATA_DIR = path.join(process.cwd(), "data");
const EXHIBITORS_PATH = path.join(DATA_DIR, "exhibitors.json");
const OUTREACH_DIR = process.env.VERCEL ? "/tmp" : DATA_DIR;
const OUTREACH_PATH = path.join(OUTREACH_DIR, "outreach.json");

interface ExhibitorsFile {
  generatedAt: string;
  sourceFile: string;
  totalCount: number;
  companies: CompanyRecord[];
}

interface OutreachStoreFile {
  senderProfile: SenderProfile;
  records: Record<string, OutreachRecord>;
}

const DEFAULT_SENDER_PROFILE: SenderProfile = {
  senderName: "Alex Morgan",
  senderRole: "Head of Partnerships",
  senderCompany: "GlobalVentures Studio",
  valueProposition:
    "we help high-growth technology companies expand internationally, build custom digital products, and accelerate B2B client acquisition",
  callToAction:
    "Would you be open to a quick 15-minute intro call next week or connecting at your stand?",
  senderWebsite: "https://example.com",
};

let cachedCompanies: CompanyRecord[] | null = null;
let cachedMtime = 0;

export function getAllCompanies(): CompanyRecord[] {
  if (!fs.existsSync(EXHIBITORS_PATH)) {
    return [];
  }
  const stat = fs.statSync(EXHIBITORS_PATH);
  if (cachedCompanies && stat.mtimeMs === cachedMtime) {
    return cachedCompanies;
  }
  const raw = fs.readFileSync(EXHIBITORS_PATH, "utf8");
  const parsed = JSON.parse(raw) as ExhibitorsFile;
  cachedCompanies = parsed.companies || [];
  cachedMtime = stat.mtimeMs;
  return cachedCompanies;
}

export function readOutreachStore(): OutreachStoreFile {
  if (!fs.existsSync(OUTREACH_PATH)) {
    return {
      senderProfile: { ...DEFAULT_SENDER_PROFILE },
      records: {},
    };
  }
  try {
    const raw = fs.readFileSync(OUTREACH_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<OutreachStoreFile>;
    return {
      senderProfile: {
        ...DEFAULT_SENDER_PROFILE,
        ...(parsed.senderProfile || {}),
      },
      records: parsed.records || {},
    };
  } catch {
    return {
      senderProfile: { ...DEFAULT_SENDER_PROFILE },
      records: {},
    };
  }
}

export function writeOutreachStore(store: OutreachStoreFile): void {
  fs.mkdirSync(OUTREACH_DIR, { recursive: true });
  fs.writeFileSync(OUTREACH_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function getDefaultOutreach(companyId: string): OutreachRecord {
  return {
    companyId,
    status: "new",
    notes: "",
    contactEmail: "",
    contactPerson: "",
    updatedAt: "",
    logs: [],
  };
}

export function updateOutreachRecord(
  companyId: string,
  patch: {
    status?: OutreachStatus;
    notes?: string;
    contactEmail?: string;
    contactPerson?: string;
    logEntry?: Omit<OutreachLogEntry, "id" | "createdAt">;
  }
): OutreachRecord {
  const store = readOutreachStore();
  const existing = store.records[companyId] || getDefaultOutreach(companyId);
  const now = new Date().toISOString();

  const updated: OutreachRecord = {
    ...existing,
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    ...(patch.contactEmail !== undefined
      ? { contactEmail: patch.contactEmail }
      : {}),
    ...(patch.contactPerson !== undefined
      ? { contactPerson: patch.contactPerson }
      : {}),
    updatedAt: now,
  };

  if (patch.status === "contacted" || patch.logEntry) {
    updated.lastContactedAt = now;
  }

  if (patch.logEntry) {
    const entry: OutreachLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      channel: patch.logEntry.channel,
      message: patch.logEntry.message,
      createdAt: now,
    };
    updated.logs = [entry, ...(existing.logs || [])];
  }

  store.records[companyId] = updated;
  writeOutreachStore(store);
  return updated;
}

export function bulkUpdateOutreachStatus(
  companyIds: string[],
  status: OutreachStatus
): number {
  const store = readOutreachStore();
  const now = new Date().toISOString();
  let count = 0;
  for (const id of companyIds) {
    const existing = store.records[id] || getDefaultOutreach(id);
    store.records[id] = {
      ...existing,
      status,
      updatedAt: now,
      ...(status === "contacted" ? { lastContactedAt: now } : {}),
    };
    count++;
  }
  writeOutreachStore(store);
  return count;
}

export function updateSenderProfile(profile: Partial<SenderProfile>): SenderProfile {
  const store = readOutreachStore();
  store.senderProfile = {
    ...store.senderProfile,
    ...profile,
  };
  writeOutreachStore(store);
  return store.senderProfile;
}

export interface CompanyQueryParams {
  q?: string;
  sectors?: string[];
  sectorMode?: "any" | "all";
  subClasses?: string[];
  countries?: string[];
  regions?: string[];
  halls?: string[];
  statuses?: OutreachStatus[];
  hasWebsite?: boolean;
  hasLinkedin?: boolean;
  hasInstagram?: boolean;
  hasFacebook?: boolean;
  hasProfile?: boolean;
  minChannels?: number;
  sort?: "name_asc" | "name_desc" | "country_asc" | "channels_desc" | "updated_desc";
  page?: number;
  pageSize?: number;
}

function toSortedFacets(map: Map<string, number>): FacetItem[] {
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

function computeFacets(companies: CompanyWithOutreach[]): DirectoryFacets {
  const sectors = new Map<string, number>();
  const subClasses = new Map<string, number>();
  const countries = new Map<string, number>();
  const regions = new Map<string, number>();
  const halls = new Map<string, number>();
  const statuses = new Map<string, number>([
    ["new", 0],
    ["shortlisted", 0],
    ["contacted", 0],
    ["replied", 0],
    ["meeting_booked", 0],
    ["not_interested", 0],
  ]);

  let website = 0;
  let linkedin = 0;
  let instagram = 0;
  let facebook = 0;

  for (const c of companies) {
    for (const s of c.sectors) sectors.set(s, (sectors.get(s) || 0) + 1);
    for (const sc of c.subClasses) subClasses.set(sc, (subClasses.get(sc) || 0) + 1);
    if (c.country) countries.set(c.country, (countries.get(c.country) || 0) + 1);
    if (c.region) regions.set(c.region, (regions.get(c.region) || 0) + 1);
    if (c.hall) halls.set(c.hall, (halls.get(c.hall) || 0) + 1);
    const st = c.outreach.status || "new";
    statuses.set(st, (statuses.get(st) || 0) + 1);

    if (c.website) website++;
    if (c.linkedin) linkedin++;
    if (c.instagram) instagram++;
    if (c.facebook) facebook++;
  }

  return {
    sectors: toSortedFacets(sectors),
    subClasses: toSortedFacets(subClasses),
    countries: toSortedFacets(countries),
    regions: toSortedFacets(regions),
    halls: toSortedFacets(halls),
    statuses: Array.from(statuses.entries()).map(([value, count]) => ({
      value,
      count,
    })),
    channels: { website, linkedin, instagram, facebook },
  };
}

export function filterCompanies(
  allWithOutreach: CompanyWithOutreach[],
  params: CompanyQueryParams
): CompanyWithOutreach[] {
  const q = (params.q || "").trim().toLowerCase();
  const sectorSet = new Set(params.sectors || []);
  const subClassSet = new Set(params.subClasses || []);
  const countrySet = new Set(params.countries || []);
  const regionSet = new Set(params.regions || []);
  const hallSet = new Set(params.halls || []);
  const statusSet = new Set(params.statuses || []);
  const sectorMode = params.sectorMode || "any";

  let filtered = allWithOutreach.filter((c) => {
    if (q) {
      const haystack = [
        c.name,
        c.profile,
        c.country,
        c.region,
        c.standRaw,
        c.sectors.join(" "),
        c.subClasses.join(" "),
        c.outreach.notes,
        c.outreach.contactPerson || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (sectorSet.size > 0) {
      if (sectorMode === "all") {
        for (const s of sectorSet) {
          if (!c.sectors.includes(s)) return false;
        }
      } else {
        if (!c.sectors.some((s) => sectorSet.has(s))) return false;
      }
    }

    if (subClassSet.size > 0) {
      if (!c.subClasses.some((sc) => subClassSet.has(sc))) return false;
    }

    if (countrySet.size > 0 && !countrySet.has(c.country)) return false;
    if (regionSet.size > 0 && !regionSet.has(c.region)) return false;
    if (hallSet.size > 0 && !hallSet.has(c.hall)) return false;
    if (statusSet.size > 0 && !statusSet.has(c.outreach.status)) return false;

    if (params.hasWebsite && !c.website) return false;
    if (params.hasLinkedin && !c.linkedin) return false;
    if (params.hasInstagram && !c.instagram) return false;
    if (params.hasFacebook && !c.facebook) return false;
    if (params.hasProfile && !c.profile) return false;
    if (params.minChannels && c.channelCount < params.minChannels) return false;

    return true;
  });

  const sort = params.sort || "name_asc";
  filtered = [...filtered].sort((a, b) => {
    switch (sort) {
      case "name_desc":
        return b.name.localeCompare(a.name);
      case "country_asc":
        return a.country.localeCompare(b.country) || a.name.localeCompare(b.name);
      case "channels_desc":
        return b.channelCount - a.channelCount || a.name.localeCompare(b.name);
      case "updated_desc":
        return (
          (b.outreach.updatedAt || "").localeCompare(a.outreach.updatedAt || "") ||
          a.name.localeCompare(b.name)
        );
      case "name_asc":
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return filtered;
}

export interface MapCompanyDot {
  id: string;
  name: string;
  country: string;
  region: string;
  primarySector: string;
  standNo: string;
  status: OutreachStatus;
  channelCount: number;
  lng: number;
  lat: number;
}

export function getMapDots(params: CompanyQueryParams): {
  totalFiltered: number;
  mappedCount: number;
  dots: MapCompanyDot[];
} {
  const companies = getAllCompanies();
  const store = readOutreachStore();
  const allWithOutreach: CompanyWithOutreach[] = companies.map((c) => ({
    ...c,
    outreach: store.records[c.id] || getDefaultOutreach(c.id),
  }));

  const filtered = filterCompanies(allWithOutreach, params);

  const countryTotals = new Map<string, number>();
  for (const c of filtered) {
    countryTotals.set(c.country, (countryTotals.get(c.country) || 0) + 1);
  }

  const countryCursor = new Map<string, number>();
  const dots: MapCompanyDot[] = [];

  for (const c of filtered) {
    const idx = countryCursor.get(c.country) || 0;
    countryCursor.set(c.country, idx + 1);
    const total = countryTotals.get(c.country) || 1;
    const coords = getCompanyCoordinates(c.country, idx, total);
    if (!coords) continue;

    dots.push({
      id: c.id,
      name: c.name,
      country: c.country,
      region: c.region,
      primarySector: c.sectors[0] || "Technology",
      standNo: c.standNo,
      status: c.outreach.status || "new",
      channelCount: c.channelCount,
      lng: coords[0],
      lat: coords[1],
    });
  }

  return {
    totalFiltered: filtered.length,
    mappedCount: dots.length,
    dots,
  };
}

export function queryDirectory(params: CompanyQueryParams): DirectoryResponse {
  const companies = getAllCompanies();
  const store = readOutreachStore();

  const allWithOutreach: CompanyWithOutreach[] = companies.map((c) => ({
    ...c,
    outreach: store.records[c.id] || getDefaultOutreach(c.id),
  }));

  const globalFacets = computeFacets(allWithOutreach);
  const filtered = filterCompanies(allWithOutreach, params);

  const pageSize = Math.min(Math.max(params.pageSize || 24, 6), 100);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(params.page || 1, 1), totalPages);
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  let shortlistedCount = 0;
  let contactedCount = 0;
  let repliedCount = 0;
  let meetingCount = 0;
  for (const c of allWithOutreach) {
    if (c.outreach.status === "shortlisted") shortlistedCount++;
    else if (c.outreach.status === "contacted") contactedCount++;
    else if (c.outreach.status === "replied") repliedCount++;
    else if (c.outreach.status === "meeting_booked") meetingCount++;
  }

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    facets: globalFacets,
    stats: {
      totalCompanies: allWithOutreach.length,
      totalCountries: globalFacets.countries.length,
      totalSectors: globalFacets.sectors.length,
      totalSubClasses: globalFacets.subClasses.length,
      withWebsite: globalFacets.channels.website,
      withLinkedIn: globalFacets.channels.linkedin,
      shortlistedCount,
      contactedCount,
      repliedCount,
      meetingCount,
    },
  };
}

export function parseQueryFromSearchParams(
  searchParams: URLSearchParams
): CompanyQueryParams {
  const splitParam = (key: string) => {
    const raw = searchParams.get(key);
    if (!raw) return [];
    return raw
      .split("||")
      .map((s) => s.trim())
      .filter(Boolean);
  };

  return {
    q: searchParams.get("q") || "",
    sectors: splitParam("sectors"),
    sectorMode: searchParams.get("sectorMode") === "all" ? "all" : "any",
    subClasses: splitParam("subClasses"),
    countries: splitParam("countries"),
    regions: splitParam("regions"),
    halls: splitParam("halls"),
    statuses: splitParam("statuses") as OutreachStatus[],
    hasWebsite: searchParams.get("hasWebsite") === "true",
    hasLinkedin: searchParams.get("hasLinkedin") === "true",
    hasInstagram: searchParams.get("hasInstagram") === "true",
    hasFacebook: searchParams.get("hasFacebook") === "true",
    hasProfile: searchParams.get("hasProfile") === "true",
    minChannels: Number(searchParams.get("minChannels") || "0") || 0,
    sort: (searchParams.get("sort") as CompanyQueryParams["sort"]) || "name_asc",
    page: Number(searchParams.get("page") || "1") || 1,
    pageSize: Number(searchParams.get("pageSize") || "24") || 24,
  };
}

function csvEscape(value: string): string {
  const str = String(value || "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportFilteredCsv(params: CompanyQueryParams): string {
  const companies = getAllCompanies();
  const store = readOutreachStore();
  const allWithOutreach: CompanyWithOutreach[] = companies.map((c) => ({
    ...c,
    outreach: store.records[c.id] || getDefaultOutreach(c.id),
  }));
  const filtered = filterCompanies(allWithOutreach, params);

  const headers = [
    "Company Name",
    "Country",
    "Region",
    "Stand No",
    "Hall",
    "Sectors",
    "Sub-classes",
    "Website",
    "LinkedIn",
    "Instagram",
    "Facebook",
    "Detail URL",
    "Outreach Status",
    "Contact Person",
    "Contact Email",
    "Notes",
    "Company Profile",
  ];

  const rows = filtered.map((c) =>
    [
      c.name,
      c.country,
      c.region,
      c.standNo,
      c.hall,
      c.sectors.join("; "),
      c.subClasses.join("; "),
      c.website,
      c.linkedin,
      c.instagram,
      c.facebook,
      c.detailUrl,
      c.outreach.status,
      c.outreach.contactPerson || "",
      c.outreach.contactEmail || "",
      c.outreach.notes || "",
      c.profile,
    ]
      .map(csvEscape)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}
