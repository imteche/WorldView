// Military Base Markers — known military installations from OSM/open data
// Categorized by operator and type for OSINT visualization

export interface MilitaryBase {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  operator: string;         // US, RU, CN, NATO, etc.
  type: 'airbase' | 'naval' | 'army' | 'missile' | 'radar' | 'logistics' | 'joint';
  description: string;
  active: boolean;
}

// Curated list of operationally significant bases for OSINT context
export const militaryBases: MilitaryBase[] = [
  // ─── US / NATO Forward Deployed ───
  { id: 'mb-001', name: 'Ramstein AB', latitude: 49.44, longitude: 7.60, country: 'Germany', operator: 'US/NATO', type: 'airbase', description: 'USAFE HQ — primary European air logistics hub', active: true },
  { id: 'mb-002', name: 'Incirlik AB', latitude: 37.00, longitude: 35.43, country: 'Turkey', operator: 'US/NATO', type: 'airbase', description: 'Forward operating base — nuclear capable', active: true },
  { id: 'mb-003', name: 'Al Udeid AB', latitude: 25.12, longitude: 51.31, country: 'Qatar', operator: 'US', type: 'joint', description: 'CENTCOM forward HQ — largest US base in Middle East', active: true },
  { id: 'mb-004', name: 'Camp Humphreys', latitude: 36.96, longitude: 127.03, country: 'South Korea', operator: 'US', type: 'army', description: 'USFK HQ — largest US overseas base', active: true },
  { id: 'mb-005', name: 'Yokosuka Naval Base', latitude: 35.28, longitude: 139.67, country: 'Japan', operator: 'US', type: 'naval', description: 'US 7th Fleet HQ — forward naval presence', active: true },
  { id: 'mb-006', name: 'Diego Garcia', latitude: -7.32, longitude: 72.42, country: 'BIOT', operator: 'US/UK', type: 'joint', description: 'Strategic bomber and maritime patrol hub', active: true },
  { id: 'mb-007', name: 'Guam (Andersen AFB)', latitude: 13.58, longitude: 144.92, country: 'US Territory', operator: 'US', type: 'airbase', description: 'Strategic bomber base — B-2/B-52 rotational', active: true },
  { id: 'mb-008', name: 'Thule AB', latitude: 76.53, longitude: -68.70, country: 'Greenland', operator: 'US', type: 'radar', description: 'BMEWS radar — Arctic missile early warning', active: true },
  { id: 'mb-009', name: 'RAF Lakenheath', latitude: 52.41, longitude: 0.56, country: 'UK', operator: 'US', type: 'airbase', description: 'F-35A base — only US nuclear-capable base in UK', active: true },
  { id: 'mb-010', name: 'Naval Station Rota', latitude: 36.64, longitude: -6.35, country: 'Spain', operator: 'US/NATO', type: 'naval', description: 'Aegis Ashore BMD site — destroyer homeport', active: true },

  // ─── Russian ───
  { id: 'mb-020', name: 'Khmeimim AB', latitude: 35.41, longitude: 35.95, country: 'Syria', operator: 'RU', type: 'airbase', description: 'Russian expeditionary air base — Su-35/Su-34 deployed', active: true },
  { id: 'mb-021', name: 'Tartus Naval Base', latitude: 34.89, longitude: 35.87, country: 'Syria', operator: 'RU', type: 'naval', description: 'Only Russian naval base in Mediterranean', active: true },
  { id: 'mb-022', name: 'Severomorsk', latitude: 69.07, longitude: 33.42, country: 'Russia', operator: 'RU', type: 'naval', description: 'Northern Fleet HQ — nuclear submarine base', active: true },
  { id: 'mb-023', name: 'Kaliningrad (Baltiysk)', latitude: 54.65, longitude: 19.89, country: 'Russia', operator: 'RU', type: 'naval', description: 'Baltic Fleet HQ — Iskander-M missile deployed', active: true },
  { id: 'mb-024', name: 'Engels-2 AB', latitude: 51.48, longitude: 46.20, country: 'Russia', operator: 'RU', type: 'airbase', description: 'Strategic bomber base — Tu-160/Tu-95MS', active: true },
  { id: 'mb-025', name: 'Vladivostok', latitude: 43.12, longitude: 131.90, country: 'Russia', operator: 'RU', type: 'naval', description: 'Pacific Fleet HQ — major naval complex', active: true },

  // ─── Chinese PLA ───
  { id: 'mb-030', name: 'Fiery Cross Reef', latitude: 9.55, longitude: 112.89, country: 'Disputed (SCS)', operator: 'CN', type: 'joint', description: 'Artificial island — 3km runway, HQ-9 SAM, radar', active: true },
  { id: 'mb-031', name: 'Subi Reef', latitude: 10.92, longitude: 114.08, country: 'Disputed (SCS)', operator: 'CN', type: 'airbase', description: 'Artificial island — fighter aircraft deployed', active: true },
  { id: 'mb-032', name: 'Mischief Reef', latitude: 9.90, longitude: 115.53, country: 'Disputed (SCS)', operator: 'CN', type: 'naval', description: 'Artificial island — anti-ship cruise missiles reported', active: true },
  { id: 'mb-033', name: 'Djibouti Support Base', latitude: 11.59, longitude: 43.15, country: 'Djibouti', operator: 'CN', type: 'logistics', description: 'China\'s first overseas military base — 10,000 troops capacity', active: true },
  { id: 'mb-034', name: 'Yulin Naval Base', latitude: 18.23, longitude: 109.55, country: 'China', operator: 'CN', type: 'naval', description: 'Underground submarine base — SSBN home port', active: true },
  { id: 'mb-035', name: 'Longtian AB', latitude: 24.49, longitude: 118.13, country: 'China', operator: 'CN', type: 'airbase', description: 'Nearest PLAAF base to Taiwan — Su-30/J-16 deployed', active: true },

  // ─── Other Significant ───
  { id: 'mb-040', name: 'Bandar Abbas', latitude: 27.16, longitude: 56.23, country: 'Iran', operator: 'IR', type: 'naval', description: 'IRIN HQ — controls Strait of Hormuz approaches', active: true },
  { id: 'mb-041', name: 'Natanz', latitude: 33.72, longitude: 51.73, country: 'Iran', operator: 'IR', type: 'missile', description: 'Nuclear enrichment facility — underground centrifuge hall', active: true },
  { id: 'mb-042', name: 'Yongbyon', latitude: 39.80, longitude: 125.75, country: 'North Korea', operator: 'KP', type: 'missile', description: 'Nuclear weapons complex — reactor and reprocessing', active: true },
  { id: 'mb-043', name: 'Sohae Satellite Station', latitude: 39.66, longitude: 124.71, country: 'North Korea', operator: 'KP', type: 'missile', description: 'Ballistic missile launch facility', active: true },
  { id: 'mb-044', name: 'Camp Lemonnier', latitude: 11.55, longitude: 43.16, country: 'Djibouti', operator: 'US', type: 'joint', description: 'US AFRICOM forward base — drone operations hub', active: true },
  { id: 'mb-045', name: 'Pine Gap', latitude: -23.80, longitude: 133.74, country: 'Australia', operator: 'US/AU', type: 'radar', description: 'Joint US-AU SIGINT facility — satellite ground station', active: true },
];

// Operator → color mapping for military base markers
export const BASE_OPERATOR_COLORS: Record<string, { fill: string; border: string }> = {
  'US':      { fill: '#3b82f6', border: '#60a5fa' },
  'US/NATO': { fill: '#3b82f6', border: '#60a5fa' },
  'US/UK':   { fill: '#3b82f6', border: '#60a5fa' },
  'US/AU':   { fill: '#3b82f6', border: '#60a5fa' },
  'RU':      { fill: '#f97316', border: '#fb923c' },
  'CN':      { fill: '#ef4444', border: '#f87171' },
  'IR':      { fill: '#a855f7', border: '#c084fc' },
  'KP':      { fill: '#dc2626', border: '#f87171' },
};

// Type → icon mapping
export const BASE_TYPE_ICONS: Record<MilitaryBase['type'], string> = {
  airbase:   '✈',
  naval:     '⚓',
  army:      '🏴',
  missile:   '🚀',
  radar:     '📡',
  logistics: '📦',
  joint:     '⭐',
};
