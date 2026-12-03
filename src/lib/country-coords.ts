export interface CountryGeo {
  lng: number;
  lat: number;
  /** Visual spread radius in degrees for golden-angle dot cloud */
  spread: number;
}

const COUNTRY_COORDS: Record<string, CountryGeo> = {
  "United Arab Emirates": { lng: 55.27, lat: 25.2, spread: 2.2 },
  China: { lng: 104.2, lat: 35.86, spread: 8.5 },
  "United States of America": { lng: -98.58, lat: 39.83, spread: 10.5 },
  "United States": { lng: -98.58, lat: 39.83, spread: 10.5 },
  India: { lng: 78.96, lat: 20.59, spread: 6.2 },
  "Russian Federation": { lng: 90.0, lat: 60.0, spread: 12.0 },
  "Republic Of Korea": { lng: 127.77, lat: 35.91, spread: 1.8 },
  "South Korea": { lng: 127.77, lat: 35.91, spread: 1.8 },
  "United Kingdom": { lng: -2.5, lat: 54.0, spread: 2.4 },
  Germany: { lng: 10.45, lat: 51.17, spread: 2.4 },
  "Taiwan Province, People’s Republic of China": { lng: 121.0, lat: 23.7, spread: 1.1 },
  "Taiwan Province, People's Republic of China": { lng: 121.0, lat: 23.7, spread: 1.1 },
  Taiwan: { lng: 121.0, lat: 23.7, spread: 1.1 },
  "Hong Kong Special Administrative Region": { lng: 114.17, lat: 22.32, spread: 0.9 },
  "Hong Kong": { lng: 114.17, lat: 22.32, spread: 0.9 },
  "Saudi Arabia": { lng: 45.08, lat: 23.89, spread: 4.5 },
  Poland: { lng: 19.15, lat: 51.92, spread: 2.2 },
  "Türkiye": { lng: 35.24, lat: 38.96, spread: 3.2 },
  Turkey: { lng: 35.24, lat: 38.96, spread: 3.2 },
  Pakistan: { lng: 69.35, lat: 30.38, spread: 3.0 },
  Morocco: { lng: -7.09, lat: 31.79, spread: 2.5 },
  Switzerland: { lng: 8.23, lat: 46.82, spread: 1.2 },
  Greece: { lng: 21.82, lat: 39.07, spread: 1.8 },
  Singapore: { lng: 103.82, lat: 1.35, spread: 0.8 },
  France: { lng: 2.21, lat: 46.23, spread: 2.8 },
  Georgia: { lng: 43.36, lat: 42.32, spread: 1.2 },
  Cyprus: { lng: 33.43, lat: 35.13, spread: 0.8 },
  Latvia: { lng: 24.6, lat: 56.88, spread: 1.2 },
  Netherlands: { lng: 5.29, lat: 52.13, spread: 1.2 },
  Romania: { lng: 24.97, lat: 45.94, spread: 1.8 },
  Hungary: { lng: 19.5, lat: 47.16, spread: 1.4 },
  Bahrain: { lng: 50.56, lat: 26.07, spread: 0.7 },
  Serbia: { lng: 21.01, lat: 44.02, spread: 1.3 },
  Canada: { lng: -106.35, lat: 56.13, spread: 8.0 },
  Colombia: { lng: -74.3, lat: 4.57, spread: 2.4 },
  "Republic of Ireland": { lng: -8.24, lat: 53.41, spread: 1.3 },
  Ireland: { lng: -8.24, lat: 53.41, spread: 1.3 },
  Italy: { lng: 12.57, lat: 41.87, spread: 2.2 },
  Japan: { lng: 138.25, lat: 36.2, spread: 2.4 },
  Jordan: { lng: 36.24, lat: 30.59, spread: 1.2 },
  Nigeria: { lng: 8.68, lat: 9.08, spread: 2.5 },
  Belgium: { lng: 4.47, lat: 50.5, spread: 0.9 },
  Kuwait: { lng: 47.48, lat: 29.31, spread: 0.8 },
  Lithuania: { lng: 23.88, lat: 55.17, spread: 1.1 },
  Oman: { lng: 55.98, lat: 21.47, spread: 2.0 },
  Egypt: { lng: 30.8, lat: 26.82, spread: 2.4 },
  Spain: { lng: -3.75, lat: 40.46, spread: 2.4 },
  Sweden: { lng: 18.64, lat: 60.13, spread: 2.4 },
  Slovakia: { lng: 19.7, lat: 48.67, spread: 1.0 },
  Denmark: { lng: 9.5, lat: 56.26, spread: 1.0 },
  Croatia: { lng: 15.2, lat: 45.1, spread: 1.0 },
  "South Africa": { lng: 22.94, lat: -30.56, spread: 2.8 },
  Qatar: { lng: 51.18, lat: 25.35, spread: 0.7 },
  Australia: { lng: 133.78, lat: -25.27, spread: 5.5 },
  "New Zealand": { lng: 174.89, lat: -40.9, spread: 1.6 },
  Bangladesh: { lng: 90.36, lat: 23.68, spread: 1.2 },
  Afghanistan: { lng: 67.71, lat: 33.94, spread: 2.0 },
  Estonia: { lng: 25.01, lat: 58.6, spread: 1.0 },
  Zimbabwe: { lng: 29.15, lat: -19.02, spread: 1.5 },
  Uzbekistan: { lng: 64.59, lat: 41.38, spread: 2.2 },
  Norway: { lng: 8.47, lat: 60.47, spread: 2.0 },
  "Czech Republic": { lng: 15.47, lat: 49.82, spread: 1.2 },
  Armenia: { lng: 45.04, lat: 40.07, spread: 0.8 },
  Finland: { lng: 25.75, lat: 61.92, spread: 1.8 },
  Lebanon: { lng: 35.86, lat: 33.85, spread: 0.6 },
  "United States Minor Outlying Islands": { lng: -160.0, lat: 19.0, spread: 0.8 },
  Bulgaria: { lng: 25.49, lat: 42.73, spread: 1.2 },
  Luxembourg: { lng: 6.13, lat: 49.82, spread: 0.5 },
  Ethiopia: { lng: 40.49, lat: 9.15, spread: 2.2 },
  Brazil: { lng: -51.93, lat: -14.24, spread: 6.0 },
  Mexico: { lng: -102.55, lat: 23.63, spread: 4.0 },
};

const NORMALIZED_MAP = new Map<string, CountryGeo>(
  Object.entries(COUNTRY_COORDS).map(([k, v]) => [k.toLowerCase(), v])
);

export function getCountryGeo(country: string): CountryGeo | null {
  if (!country || country === "Unknown") return null;
  return (
    COUNTRY_COORDS[country] ||
    NORMALIZED_MAP.get(country.trim().toLowerCase()) ||
    null
  );
}

/**
 * Deterministic golden-angle phyllotaxis offset so every company in a country
 * gets its own distinct, non-overlapping dot inside/around that country.
 */
export function getCompanyCoordinates(
  country: string,
  indexWithinCountry: number,
  totalInCountry: number
): [number, number] | null {
  const geo = getCountryGeo(country);
  if (!geo) return null;
  if (totalInCountry <= 1) return [geo.lng, geo.lat];

  const goldenAngle = 2.399963229728653; // ~137.508 deg in radians
  const theta = indexWithinCountry * goldenAngle;
  const normR = Math.sqrt((indexWithinCountry + 0.5) / totalInCountry);
  const r = normR * geo.spread;

  // Adjust longitude slightly for latitude cos distortion
  const cosLat = Math.max(0.35, Math.cos((geo.lat * Math.PI) / 180));
  const lng = geo.lng + (r * Math.cos(theta)) / cosLat;
  const lat = geo.lat + r * Math.sin(theta) * 0.72;

  return [
    Math.max(-179, Math.min(179, lng)),
    Math.max(-56, Math.min(78, lat)),
  ];
}
