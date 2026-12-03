export type OutreachStatus =
  | "new"
  | "shortlisted"
  | "contacted"
  | "replied"
  | "meeting_booked"
  | "not_interested";

export interface CompanyRecord {
  id: string;
  name: string;
  profile: string;
  country: string;
  region: string;
  standRaw: string;
  standNo: string;
  hall: string;
  website: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  detailUrl: string;
  sectors: string[];
  subClasses: string[];
  channelCount: number;
}

export interface OutreachLogEntry {
  id: string;
  channel: "linkedin" | "email" | "website" | "instagram" | "facebook" | "note";
  message: string;
  createdAt: string;
}

export interface OutreachRecord {
  companyId: string;
  status: OutreachStatus;
  notes: string;
  contactEmail?: string;
  contactPerson?: string;
  lastContactedAt?: string;
  updatedAt: string;
  logs: OutreachLogEntry[];
}

export interface CompanyWithOutreach extends CompanyRecord {
  outreach: OutreachRecord;
}

export interface FacetItem {
  value: string;
  count: number;
}

export interface DirectoryFacets {
  sectors: FacetItem[];
  subClasses: FacetItem[];
  countries: FacetItem[];
  regions: FacetItem[];
  halls: FacetItem[];
  statuses: FacetItem[];
  channels: {
    website: number;
    linkedin: number;
    instagram: number;
    facebook: number;
  };
}

export interface DirectoryResponse {
  items: CompanyWithOutreach[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: DirectoryFacets;
  stats: {
    totalCompanies: number;
    totalCountries: number;
    totalSectors: number;
    totalSubClasses: number;
    withWebsite: number;
    withLinkedIn: number;
    shortlistedCount: number;
    contactedCount: number;
    repliedCount: number;
    meetingCount: number;
  };
}

export interface SenderProfile {
  senderName: string;
  senderRole: string;
  senderCompany: string;
  valueProposition: string;
  callToAction: string;
  senderWebsite: string;
}
