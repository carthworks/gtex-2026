import fs from "node:fs";
import path from "node:path";
import XLSX from "xlsx";

const ROOT = process.cwd();
const EXCEL_FILE = path.join(ROOT, "gitex_2026_exhibitors.xlsx");
const DATA_DIR = path.join(ROOT, "data");
const OUTPUT_FILE = path.join(DATA_DIR, "exhibitors.json");

const REGION_MAP = {
  // Middle East
  "United Arab Emirates": "Middle East",
  "Saudi Arabia": "Middle East",
  Qatar: "Middle East",
  Bahrain: "Middle East",
  Kuwait: "Middle East",
  Oman: "Middle East",
  Jordan: "Middle East",
  Lebanon: "Middle East",
  Israel: "Middle East",
  Palestine: "Middle East",
  Iraq: "Middle East",
  "Iran, Islamic Republic of": "Middle East",
  Iran: "Middle East",
  Yemen: "Middle East",
  Turkey: "Middle East",
  Turkiye: "Middle East",
  "Türkiye": "Middle East",
  // Europe
  "United Kingdom": "Europe",
  Germany: "Europe",
  France: "Europe",
  Italy: "Europe",
  Spain: "Europe",
  Netherlands: "Europe",
  Belgium: "Europe",
  Switzerland: "Europe",
  Austria: "Europe",
  Sweden: "Europe",
  Norway: "Europe",
  Denmark: "Europe",
  Finland: "Europe",
  Ireland: "Europe",
  Portugal: "Europe",
  Poland: "Europe",
  "Czech Republic": "Europe",
  Czechia: "Europe",
  Hungary: "Europe",
  Romania: "Europe",
  Bulgaria: "Europe",
  Greece: "Europe",
  Cyprus: "Europe",
  Estonia: "Europe",
  Latvia: "Europe",
  Lithuania: "Europe",
  Serbia: "Europe",
  Croatia: "Europe",
  Slovenia: "Europe",
  Slovakia: "Europe",
  Ukraine: "Europe",
  Luxembourg: "Europe",
  Malta: "Europe",
  Iceland: "Europe",
  "Russian Federation": "Europe",
  Russia: "Europe",
  Belarus: "Europe",
  Moldova: "Europe",
  "Bosnia and Herzegovina": "Europe",
  Albania: "Europe",
  "North Macedonia": "Europe",
  Montenegro: "Europe",
  Georgia: "Europe",
  Armenia: "Europe",
  Azerbaijan: "Europe",
  // North America
  "United States of America": "North America",
  "United States": "North America",
  USA: "North America",
  Canada: "North America",
  Mexico: "North America",
  // Asia-Pacific
  India: "Asia-Pacific",
  China: "Asia-Pacific",
  "Hong Kong": "Asia-Pacific",
  "Hong Kong SAR": "Asia-Pacific",
  Taiwan: "Asia-Pacific",
  "Taiwan, Province of China": "Asia-Pacific",
  Japan: "Asia-Pacific",
  "South Korea": "Asia-Pacific",
  "Korea, Republic of": "Asia-Pacific",
  "Republic of Korea": "Asia-Pacific",
  Singapore: "Asia-Pacific",
  Malaysia: "Asia-Pacific",
  Indonesia: "Asia-Pacific",
  Thailand: "Asia-Pacific",
  Vietnam: "Asia-Pacific",
  "Viet Nam": "Asia-Pacific",
  Philippines: "Asia-Pacific",
  Australia: "Asia-Pacific",
  "New Zealand": "Asia-Pacific",
  Pakistan: "Asia-Pacific",
  Bangladesh: "Asia-Pacific",
  "Sri Lanka": "Asia-Pacific",
  Nepal: "Asia-Pacific",
  Kazakhstan: "Asia-Pacific",
  Uzbekistan: "Asia-Pacific",
  Kyrgyzstan: "Asia-Pacific",
  Mongolia: "Asia-Pacific",
  Cambodia: "Asia-Pacific",
  // Africa
  Egypt: "Africa",
  Morocco: "Africa",
  Tunisia: "Africa",
  Algeria: "Africa",
  "South Africa": "Africa",
  Nigeria: "Africa",
  Kenya: "Africa",
  Ghana: "Africa",
  Ethiopia: "Africa",
  Rwanda: "Africa",
  Senegal: "Africa",
  "Cote d'Ivoire": "Africa",
  "Côte d'Ivoire": "Africa",
  Uganda: "Africa",
  Tanzania: "Africa",
  Mauritius: "Africa",
  Cameroon: "Africa",
  Zimbabwe: "Africa",
  Botswana: "Africa",
  Namibia: "Africa",
  // Latin America
  Brazil: "Latin America",
  Argentina: "Latin America",
  Chile: "Latin America",
  Colombia: "Latin America",
  Peru: "Latin America",
  Uruguay: "Latin America",
  Ecuador: "Latin America",
  "Costa Rica": "Latin America",
  Panama: "Latin America",
  "Dominican Republic": "Latin America",
};

function cleanUrl(value) {
  if (!value) return "";
  const trimmed = String(value).trim();
  if (!trimmed || trimmed === "-" || trimmed.toLowerCase() === "n/a") return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function splitList(value) {
  if (!value) return [];
  const parts = String(value)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts));
}

function parseStand(standRaw) {
  const raw = String(standRaw || "").trim();
  if (!raw) return { standNo: "", hall: "" };
  const standMatch = raw.match(/Stand\s*No\s*-\s*([^,]+)/i);
  const hallMatch = raw.match(/Hall\s*No\s*-\s*(.+)$/i);
  return {
    standNo: standMatch ? standMatch[1].trim() : raw,
    hall: hallMatch ? hallMatch[1].trim() : "",
  };
}

function slugify(text) {
  return String(text || "company")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function getRegion(country) {
  if (!country) return "Other";
  if (REGION_MAP[country]) return REGION_MAP[country];
  const lower = country.toLowerCase();
  for (const [k, v] of Object.entries(REGION_MAP)) {
    if (k.toLowerCase() === lower) return v;
  }
  return "Other";
}

function run() {
  if (!fs.existsSync(EXCEL_FILE)) {
    console.error(`Excel file not found at ${EXCEL_FILE}`);
    process.exit(1);
  }

  const workbook = XLSX.readFile(EXCEL_FILE);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const companies = rawRows
    .map((row, idx) => {
      const name = String(row["Company Name"] || "").trim();
      if (!name) return null;

      const profile = String(row["Company Profile"] || "")
        .replace(/\r\n/g, "\n")
        .trim();
      const country = String(row["Country"] || "").trim() || "Unknown";
      const region = getRegion(country);
      const standRaw = String(row["Stand No"] || "").trim();
      const { standNo, hall } = parseStand(standRaw);
      const website = cleanUrl(row["Website"]);
      const facebook = cleanUrl(row["Facebook"]);
      const instagram = cleanUrl(row["Instagram"]);
      const linkedin = cleanUrl(row["LinkedIn"]);
      const detailUrl = cleanUrl(row["Detail URL"]);
      const sectors = splitList(row["Sectors"]);
      const subClasses = splitList(row["Sub-classes"]);
      const channelCount = [website, linkedin, instagram, facebook].filter(Boolean).length;

      return {
        id: `${slugify(name)}-${String(idx + 1).padStart(4, "0")}`,
        name,
        profile,
        country,
        region,
        standRaw,
        standNo,
        hall,
        website,
        facebook,
        instagram,
        linkedin,
        detailUrl,
        sectors,
        subClasses,
        channelCount,
      };
    })
    .filter(Boolean);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(
    OUTPUT_FILE,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sourceFile: path.basename(EXCEL_FILE),
        totalCount: companies.length,
        companies,
      },
      null,
      2
    ),
    "utf8"
  );

  const uniqueCountries = new Set(companies.map((c) => c.country)).size;
  const uniqueSectors = new Set(companies.flatMap((c) => c.sectors)).size;
  const uniqueSubClasses = new Set(companies.flatMap((c) => c.subClasses)).size;
  console.log(
    `Synced ${companies.length} companies across ${uniqueCountries} countries, ${uniqueSectors} sectors, ${uniqueSubClasses} sub-classes -> ${OUTPUT_FILE}`
  );
}

run();
