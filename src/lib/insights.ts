import { getAllCompanies } from "@/lib/data-store";

export interface DomainInsight {
  domain: string;
  count: number;
  sharePct: number;
  topCountries: Array<{ country: string; count: number }>;
  topTechnologies: Array<{ tech: string; count: number }>;
  websitePct: number;
  linkedinPct: number;
}

export interface CountryInsight {
  country: string;
  region: string;
  count: number;
  sharePct: number;
  topDomains: Array<{ domain: string; count: number }>;
  topTechnologies: Array<{ tech: string; count: number }>;
  websitePct: number;
  linkedinPct: number;
  avgChannels: number;
}

export interface TechInsight {
  tech: string;
  count: number;
  sharePct: number;
  topDomains: string[];
  topCountries: string[];
}

export interface RegionInsight {
  region: string;
  count: number;
  sharePct: number;
  countryCount: number;
  topDomain: string;
  linkedinPct: number;
}

export interface HeatmapRow {
  country: string;
  total: number;
  cells: Array<{ domain: string; count: number }>;
}

export interface SurveyInsightsData {
  summary: {
    totalCompanies: number;
    totalCountries: number;
    totalDomains: number;
    totalTechnologies: number;
    avgDomainsPerCompany: number;
    avgTechPerCompany: number;
    multiDomainPct: number;
    websitePct: number;
    linkedinPct: number;
    instagramPct: number;
    facebookPct: number;
    fullChannelPct: number;
  };
  breadthDistribution: Array<{ label: string; count: number; pct: number }>;
  regions: RegionInsight[];
  domains: DomainInsight[];
  countries: CountryInsight[];
  topTechnologies: TechInsight[];
  heatmapDomains: string[];
  heatmapRows: HeatmapRow[];
  takeaways: string[];
}

function topEntries(map: Map<string, number>, limit: number): Array<[string, number]> {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeSurveyInsights(): SurveyInsightsData {
  const companies = getAllCompanies();
  const total = Math.max(1, companies.length);

  let sumDomains = 0;
  let sumTech = 0;
  let multiDomain = 0;
  let withWebsite = 0;
  let withLinkedin = 0;
  let withInstagram = 0;
  let withFacebook = 0;
  let fullChannels = 0;

  let singleDomainCount = 0;
  let twoToThreeDomainsCount = 0;
  let fourPlusDomainsCount = 0;
  let zeroDomainCount = 0;

  // Aggregators
  const domainAgg = new Map<
    string,
    {
      count: number;
      countries: Map<string, number>;
      techs: Map<string, number>;
      website: number;
      linkedin: number;
    }
  >();

  const countryAgg = new Map<
    string,
    {
      region: string;
      count: number;
      domains: Map<string, number>;
      techs: Map<string, number>;
      website: number;
      linkedin: number;
      channelSum: number;
    }
  >();

  const regionAgg = new Map<
    string,
    {
      count: number;
      countries: Set<string>;
      domains: Map<string, number>;
      linkedin: number;
    }
  >();

  const techAgg = new Map<
    string,
    {
      count: number;
      domains: Map<string, number>;
      countries: Map<string, number>;
    }
  >();

  for (const c of companies) {
    const dLen = c.sectors.length;
    const tLen = c.subClasses.length;
    sumDomains += dLen;
    sumTech += tLen;

    if (dLen === 0) zeroDomainCount++;
    else if (dLen === 1) singleDomainCount++;
    else if (dLen <= 3) twoToThreeDomainsCount++;
    else fourPlusDomainsCount++;

    if (dLen >= 2) multiDomain++;
    if (c.website) withWebsite++;
    if (c.linkedin) withLinkedin++;
    if (c.instagram) withInstagram++;
    if (c.facebook) withFacebook++;
    if (c.channelCount >= 4) fullChannels++;

    // Region
    let reg = regionAgg.get(c.region);
    if (!reg) {
      reg = { count: 0, countries: new Set(), domains: new Map(), linkedin: 0 };
      regionAgg.set(c.region, reg);
    }
    reg.count++;
    reg.countries.add(c.country);
    if (c.linkedin) reg.linkedin++;
    for (const s of c.sectors) {
      reg.domains.set(s, (reg.domains.get(s) || 0) + 1);
    }

    // Country
    let cty = countryAgg.get(c.country);
    if (!cty) {
      cty = {
        region: c.region,
        count: 0,
        domains: new Map(),
        techs: new Map(),
        website: 0,
        linkedin: 0,
        channelSum: 0,
      };
      countryAgg.set(c.country, cty);
    }
    cty.count++;
    if (c.website) cty.website++;
    if (c.linkedin) cty.linkedin++;
    cty.channelSum += c.channelCount;
    for (const s of c.sectors) {
      cty.domains.set(s, (cty.domains.get(s) || 0) + 1);
    }
    for (const t of c.subClasses) {
      cty.techs.set(t, (cty.techs.get(t) || 0) + 1);
    }

    // Domain
    for (const s of c.sectors) {
      let dom = domainAgg.get(s);
      if (!dom) {
        dom = {
          count: 0,
          countries: new Map(),
          techs: new Map(),
          website: 0,
          linkedin: 0,
        };
        domainAgg.set(s, dom);
      }
      dom.count++;
      if (c.website) dom.website++;
      if (c.linkedin) dom.linkedin++;
      dom.countries.set(c.country, (dom.countries.get(c.country) || 0) + 1);
      for (const t of c.subClasses) {
        dom.techs.set(t, (dom.techs.get(t) || 0) + 1);
      }
    }

    // Technology
    for (const t of c.subClasses) {
      let tec = techAgg.get(t);
      if (!tec) {
        tec = { count: 0, domains: new Map(), countries: new Map() };
        techAgg.set(t, tec);
      }
      tec.count++;
      tec.countries.set(c.country, (tec.countries.get(c.country) || 0) + 1);
      for (const s of c.sectors) {
        tec.domains.set(s, (tec.domains.get(s) || 0) + 1);
      }
    }
  }

  const domains: DomainInsight[] = Array.from(domainAgg.entries())
    .map(([domain, info]) => ({
      domain,
      count: info.count,
      sharePct: round1((info.count / total) * 100),
      topCountries: topEntries(info.countries, 3).map(([country, count]) => ({
        country,
        count,
      })),
      topTechnologies: topEntries(info.techs, 4).map(([tech, count]) => ({
        tech,
        count,
      })),
      websitePct: round1((info.website / Math.max(1, info.count)) * 100),
      linkedinPct: round1((info.linkedin / Math.max(1, info.count)) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  const countries: CountryInsight[] = Array.from(countryAgg.entries())
    .map(([country, info]) => ({
      country,
      region: info.region,
      count: info.count,
      sharePct: round1((info.count / total) * 100),
      topDomains: topEntries(info.domains, 3).map(([domain, count]) => ({
        domain,
        count,
      })),
      topTechnologies: topEntries(info.techs, 4).map(([tech, count]) => ({
        tech,
        count,
      })),
      websitePct: round1((info.website / Math.max(1, info.count)) * 100),
      linkedinPct: round1((info.linkedin / Math.max(1, info.count)) * 100),
      avgChannels: round1(info.channelSum / Math.max(1, info.count)),
    }))
    .sort((a, b) => b.count - a.count);

  const regions: RegionInsight[] = Array.from(regionAgg.entries())
    .map(([region, info]) => ({
      region,
      count: info.count,
      sharePct: round1((info.count / total) * 100),
      countryCount: info.countries.size,
      topDomain: topEntries(info.domains, 1)[0]?.[0] || "Technology",
      linkedinPct: round1((info.linkedin / Math.max(1, info.count)) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  const topTechnologies: TechInsight[] = Array.from(techAgg.entries())
    .map(([tech, info]) => ({
      tech,
      count: info.count,
      sharePct: round1((info.count / total) * 100),
      topDomains: topEntries(info.domains, 2).map(([d]) => d),
      topCountries: topEntries(info.countries, 3).map(([c]) => c),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 60);

  // Country x Domain Heatmap (Top 10 Countries x Top 8 Domains)
  const heatmapDomains = domains.slice(0, 8).map((d) => d.domain);
  const heatmapRows: HeatmapRow[] = countries.slice(0, 10).map((cty) => {
    const raw = countryAgg.get(cty.country);
    return {
      country: cty.country,
      total: cty.count,
      cells: heatmapDomains.map((dom) => ({
        domain: dom,
        count: raw?.domains.get(dom) || 0,
      })),
    };
  });

  const summary = {
    totalCompanies: companies.length,
    totalCountries: countries.length,
    totalDomains: domains.length,
    totalTechnologies: techAgg.size,
    avgDomainsPerCompany: round1(sumDomains / total),
    avgTechPerCompany: round1(sumTech / total),
    multiDomainPct: round1((multiDomain / total) * 100),
    websitePct: round1((withWebsite / total) * 100),
    linkedinPct: round1((withLinkedin / total) * 100),
    instagramPct: round1((withInstagram / total) * 100),
    facebookPct: round1((withFacebook / total) * 100),
    fullChannelPct: round1((fullChannels / total) * 100),
  };

  const breadthDistribution = [
    {
      label: "Focused Specialists (1 Domain)",
      count: singleDomainCount,
      pct: round1((singleDomainCount / total) * 100),
    },
    {
      label: "Multi-Domain Solutions (2–3 Domains)",
      count: twoToThreeDomainsCount,
      pct: round1((twoToThreeDomainsCount / total) * 100),
    },
    {
      label: "Broad Platforms (4+ Domains)",
      count: fourPlusDomainsCount,
      pct: round1((fourPlusDomainsCount / total) * 100),
    },
    ...(zeroDomainCount > 0
      ? [
          {
            label: "Uncategorized",
            count: zeroDomainCount,
            pct: round1((zeroDomainCount / total) * 100),
          },
        ]
      : []),
  ];

  const topDom = domains[0];
  const topCty = countries[0];
  const topTech = topTechnologies[0];
  const top3CountriesPct = round1(
    countries.slice(0, 3).reduce((acc, c) => acc + c.sharePct, 0)
  );

  const takeaways = [
    topDom
      ? `${topDom.domain} is the #1 business domain, served by ${topDom.count.toLocaleString("en-US")} companies (${topDom.sharePct}% of the market).`
      : "",
    topCty
      ? `${topCty.country} leads global participation with ${topCty.count.toLocaleString("en-US")} companies (${topCty.sharePct}%), while the top 3 countries represent ${top3CountriesPct}% of the ecosystem.`
      : "",
    `${summary.multiDomainPct}% of companies operate across 2 or more domains (averaging ${summary.avgDomainsPerCompany} domains & ${summary.avgTechPerCompany} technologies per company), showing heavy cross-industry bundling.`,
    topTech
      ? `"${topTech.tech}" is the single most offered capability (${topTech.count.toLocaleString("en-US")} companies, ${topTech.sharePct}%), with ${summary.linkedinPct}% of all surveyed companies reachable directly on LinkedIn.`
      : "",
  ].filter(Boolean);

  return {
    summary,
    breadthDistribution,
    regions,
    domains,
    countries,
    topTechnologies,
    heatmapDomains,
    heatmapRows,
    takeaways,
  };
}
