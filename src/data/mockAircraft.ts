import type { AircraftState } from '../types';

// Realistic mock aircraft data — global coverage with interesting targets
// Includes military, commercial, and cargo with realistic positions and trajectories

const MILITARY_CALLSIGNS: Record<string, { subtype: string; country: string; description: string }> = {
  'FORTE11': { subtype: 'military', country: 'United States', description: 'RQ-4 Global Hawk ISR' },
  'FORTE12': { subtype: 'military', country: 'United States', description: 'RQ-4 Global Hawk ISR' },
  'HOMER31': { subtype: 'military', country: 'United States', description: 'RC-135W Rivet Joint SIGINT' },
  'GORDO18': { subtype: 'military', country: 'United States', description: 'RC-135V/W Rivet Joint' },
  'JAKE11': { subtype: 'military', country: 'United States', description: 'E-3 Sentry AWACS' },
  'LAGR221': { subtype: 'military', country: 'United States', description: 'KC-135 Stratotanker' },
  'RRR7201': { subtype: 'military', country: 'United Kingdom', description: 'RC-135W Airseeker' },
  'CNV5174': { subtype: 'military', country: 'United States', description: 'P-8A Poseidon MPA' },
  'DUKE01': { subtype: 'military', country: 'United States', description: 'B-52H Stratofortress' },
  'NCHO551': { subtype: 'military', country: 'United States', description: 'E-6B Mercury TACAMO' },
};

function generateMockAircraft(): AircraftState[] {
  const now = Math.floor(Date.now() / 1000);
  const aircraft: AircraftState[] = [];

  // --- Military / ISR aircraft over interesting regions ---

  // Global Hawk over Black Sea
  aircraft.push({
    icao24: 'ae5420',
    callsign: 'FORTE11',
    origin_country: 'United States',
    longitude: 34.5,
    latitude: 43.8,
    baro_altitude: 16764, // ~55,000ft
    velocity: 170,
    heading: 95,
    vertical_rate: 0,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // RC-135 near Kaliningrad
  aircraft.push({
    icao24: 'ae1234',
    callsign: 'HOMER31',
    origin_country: 'United States',
    longitude: 19.8,
    latitude: 55.2,
    baro_altitude: 8839, // ~29,000ft
    velocity: 240,
    heading: 270,
    vertical_rate: 0,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // RAF Airseeker over Romania
  aircraft.push({
    icao24: '43c701',
    callsign: 'RRR7201',
    origin_country: 'United Kingdom',
    longitude: 26.1,
    latitude: 44.8,
    baro_altitude: 9144, // ~30,000ft
    velocity: 220,
    heading: 45,
    vertical_rate: 0,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // P-8A over Eastern Mediterranean
  aircraft.push({
    icao24: 'ae6789',
    callsign: 'CNV5174',
    origin_country: 'United States',
    longitude: 33.2,
    latitude: 34.5,
    baro_altitude: 7620, // ~25,000ft
    velocity: 210,
    heading: 180,
    vertical_rate: -2,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // AWACS over Poland
  aircraft.push({
    icao24: 'ae3456',
    callsign: 'JAKE11',
    origin_country: 'United States',
    longitude: 20.5,
    latitude: 51.8,
    baro_altitude: 9449, // ~31,000ft
    velocity: 230,
    heading: 90,
    vertical_rate: 0,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // KC-135 tanker over North Sea
  aircraft.push({
    icao24: 'ae7890',
    callsign: 'LAGR221',
    origin_country: 'United States',
    longitude: 2.5,
    latitude: 56.0,
    baro_altitude: 8230,
    velocity: 260,
    heading: 350,
    vertical_rate: 0,
    on_ground: false,
    subtype: 'military',
    last_contact: now,
  });

  // --- Commercial flights over major routes ---
  const commercialFlights = [
    { icao24: '4ca123', callsign: 'RYR1234', country: 'Ireland', lon: -3.5, lat: 52.0, alt: 11278, vel: 250, hdg: 135, desc: 'Ryanair Boeing 737-800' },
    { icao24: '3c4567', callsign: 'DLH456', country: 'Germany', lon: 10.5, lat: 50.2, alt: 11887, vel: 260, hdg: 220, desc: 'Lufthansa A320' },
    { icao24: '780a12', callsign: 'CCA981', country: 'China', lon: 105.5, lat: 36.8, alt: 10668, vel: 255, hdg: 90, desc: 'Air China 787-9' },
    { icao24: '4008f1', callsign: 'AFR123', country: 'France', lon: 2.3, lat: 48.9, alt: 3048, vel: 130, hdg: 250, desc: 'Air France A350 departing CDG' },
    { icao24: 'a12345', callsign: 'UAL901', country: 'United States', lon: -73.8, lat: 40.6, alt: 10363, vel: 250, hdg: 45, desc: 'United 777 departing JFK' },
    { icao24: 'a67890', callsign: 'DAL231', country: 'United States', lon: -84.4, lat: 33.6, alt: 11582, vel: 255, hdg: 310, desc: 'Delta A330' },
    { icao24: '4007ee', callsign: 'EZY456', country: 'United Kingdom', lon: -0.5, lat: 51.3, alt: 9753, vel: 240, hdg: 170, desc: 'EasyJet A320neo' },
    { icao24: '71bc01', callsign: 'SIA321', country: 'Singapore', lon: 103.9, lat: 1.3, alt: 914, vel: 140, hdg: 20, desc: 'Singapore Airlines A380 departing' },
    { icao24: '8960ff', callsign: 'THY456', country: 'Turkey', lon: 28.8, lat: 41.0, alt: 7620, vel: 230, hdg: 90, desc: 'Turkish Airlines 737 MAX' },
    { icao24: '407123', callsign: 'BAW789', country: 'United Kingdom', lon: -0.45, lat: 51.47, alt: 4572, vel: 200, hdg: 270, desc: 'British Airways A350' },
    { icao24: 'c07abc', callsign: 'ACA045', country: 'Canada', lon: -79.6, lat: 43.7, alt: 10668, vel: 245, hdg: 315, desc: 'Air Canada 787' },
    { icao24: '500456', callsign: 'JAL002', country: 'Japan', lon: 139.8, lat: 35.5, alt: 11278, vel: 260, hdg: 55, desc: 'Japan Airlines 777' },
    { icao24: '484012', callsign: 'UAE789', country: 'United Arab Emirates', lon: 55.3, lat: 25.2, alt: 9144, vel: 250, hdg: 310, desc: 'Emirates A380' },
    { icao24: '710245', callsign: 'QFA012', country: 'Australia', lon: 151.2, lat: -33.9, alt: 10058, vel: 255, hdg: 340, desc: 'Qantas 787-9' },
  ];

  for (const f of commercialFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: Math.random() > 0.8 ? (Math.random() - 0.5) * 10 : 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Cargo flights ---
  const cargoFlights = [
    { icao24: 'a0b123', callsign: 'FDX901', country: 'United States', lon: -85.7, lat: 38.2, alt: 10668, vel: 250, hdg: 270, desc: 'FedEx MD-11F' },
    { icao24: 'a0c456', callsign: 'UPS678', country: 'United States', lon: -90.0, lat: 35.0, alt: 11278, vel: 255, hdg: 45, desc: 'UPS 747-8F' },
    { icao24: '3c6789', callsign: 'GTI8731', country: 'United States', lon: 5.5, lat: 50.5, alt: 10058, vel: 240, hdg: 180, desc: 'Atlas Air 747-400F' },
    { icao24: '780b12', callsign: 'CES4501', country: 'China', lon: 121.4, lat: 31.1, alt: 10363, vel: 250, hdg: 270, desc: 'China Eastern Cargo 777F' },
    // Additional cargo flights
    { icao24: 'a0d789', callsign: 'FDX902', country: 'United States', lon: -95.7, lat: 29.8, alt: 10668, vel: 252, hdg: 315, desc: 'FedEx 767F Houston' },
    { icao24: 'a0e012', callsign: 'UPS679', country: 'United States', lon: -118.2, lat: 34.1, alt: 11278, vel: 253, hdg: 270, desc: 'UPS 747-8F LAX' },
    { icao24: '3c7012', callsign: 'GTI8732', country: 'United States', lon: 10.2, lat: 51.5, alt: 10363, vel: 242, hdg: 95, desc: 'Atlas Air 747-400F Frankfurt' },
    { icao24: '780c34', callsign: 'CES4502', country: 'China', lon: 113.3, lat: 23.1, alt: 10668, vel: 248, hdg: 180, desc: 'China Eastern Cargo 777F Guangzhou' },
    { icao24: 'a0f345', callsign: 'DHL8421', country: 'Germany', lon: 8.6, lat: 50.0, alt: 10363, vel: 245, hdg: 270, desc: 'Cargolux 747-8F Frankfurt' },
    { icao24: 'a0g678', callsign: 'DHL8422', country: 'Germany', lon: -74.0, lat: 40.8, alt: 11278, vel: 250, hdg: 45, desc: 'Cargolux 747-8F New York' },
    { icao24: '3c8345', callsign: 'CVU5401', country: 'Luxembourg', lon: 6.2, lat: 49.6, alt: 10668, vel: 248, hdg: 180, desc: 'Cargolux 747-400F Luxembourg' },
    { icao24: '780d56', callsign: 'ABX1234', country: 'China', lon: 87.6, lat: 43.9, alt: 10363, vel: 250, hdg: 270, desc: 'ABX Air 767F Shanghai' },
  ];

  for (const f of cargoFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'cargo',
      last_contact: now,
    });
  }

  // --- Additional commercial flights (transatlantic routes) ---
  const transatlanticFlights = [
    { icao24: '4c1001', callsign: 'DAL1', country: 'United States', lon: -30.0, lat: 50.0, alt: 11887, vel: 480, hdg: 90, desc: 'Delta 777 mid-Atlantic eastbound' },
    { icao24: '4c1002', callsign: 'UAL2', country: 'United States', lon: -20.0, lat: 51.0, alt: 12497, vel: 475, hdg: 90, desc: 'United 777 Gander Oceanic' },
    { icao24: '4c1003', callsign: 'AAL3', country: 'United States', lon: -40.0, lat: 52.0, alt: 11887, vel: 478, hdg: 90, desc: 'American 787 westbound' },
    { icao24: '4c1004', callsign: 'BAW4', country: 'United Kingdom', lon: -25.0, lat: 50.5, alt: 12192, vel: 485, hdg: 90, desc: 'British Airways A350 eastbound' },
    { icao24: '4c1005', callsign: 'AFR5', country: 'France', lon: -35.0, lat: 51.2, alt: 12497, vel: 480, hdg: 90, desc: 'Air France A350 mid-Atlantic' },
    { icao24: '4c1006', callsign: 'LH6', country: 'Germany', lon: -28.0, lat: 50.8, alt: 11887, vel: 476, hdg: 90, desc: 'Lufthansa A380 eastbound' },
    { icao24: '4c1007', callsign: 'VIR7', country: 'United Kingdom', lon: -32.0, lat: 50.3, alt: 12192, vel: 482, hdg: 90, desc: 'Virgin Atlantic 787' },
    { icao24: '4c1008', callsign: 'IBE8', country: 'Spain', lon: -22.0, lat: 51.5, alt: 11887, vel: 475, hdg: 90, desc: 'Iberia A350 transatlantic' },
    { icao24: '4c1009', callsign: 'KLM9', country: 'Netherlands', lon: -38.0, lat: 50.1, alt: 12192, vel: 481, hdg: 90, desc: 'KLM 777 Amsterdam-JFK' },
    { icao24: '4c100a', callsign: 'SWR10', country: 'Switzerland', lon: -26.0, lat: 50.9, alt: 11887, vel: 479, hdg: 90, desc: 'Swiss 777 Zurich-Boston' },
  ];

  for (const f of transatlanticFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Transpacific flights ---
  const transpacificFlights = [
    { icao24: '4c2001', callsign: 'JAL1', country: 'Japan', lon: 160.0, lat: 35.0, alt: 12192, vel: 480, hdg: 90, desc: 'Japan Airlines 777 Hawaii-bound' },
    { icao24: '4c2002', callsign: 'ANA2', country: 'Japan', lon: 155.0, lat: 30.0, alt: 11887, vel: 478, hdg: 90, desc: 'ANA 787 mid-Pacific' },
    { icao24: '4c2003', callsign: 'SIA3', country: 'Singapore', lon: 145.0, lat: 20.0, alt: 12497, vel: 482, hdg: 90, desc: 'Singapore Airlines A350 Sydney-LA' },
    { icao24: '4c2004', callsign: 'QFA4', country: 'Australia', lon: 170.0, lat: -20.0, alt: 12192, vel: 475, hdg: 45, desc: 'Qantas 787 Sydney-LA' },
    { icao24: '4c2005', callsign: 'KAL5', country: 'South Korea', lon: 150.0, lat: 25.0, alt: 11887, vel: 481, hdg: 90, desc: 'Korean Air 777 Seoul-LA' },
    { icao24: '4c2006', callsign: 'UAL6', country: 'United States', lon: -130.0, lat: 40.0, alt: 12192, vel: 480, hdg: 270, desc: 'United 777 westbound SF' },
    { icao24: '4c2007', callsign: 'DAL7', country: 'United States', lon: -140.0, lat: 35.0, alt: 11887, vel: 478, hdg: 270, desc: 'Delta 777 Hawaii' },
    { icao24: '4c2008', callsign: 'AAL8', country: 'United States', lon: -120.0, lat: 32.0, alt: 12497, vel: 479, hdg: 270, desc: 'American 787 Asia-bound' },
    { icao24: '4c2009', callsign: 'HAL9', country: 'Japan', lon: 130.0, lat: 15.0, alt: 12192, vel: 476, hdg: 90, desc: 'Hainan Airlines A350 Japan' },
    { icao24: '4c200a', callsign: 'CHI10', country: 'China', lon: 120.0, lat: 10.0, alt: 11887, vel: 481, hdg: 90, desc: 'China Southern 777 Hong Kong' },
  ];

  for (const f of transpacificFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Middle East corridors ---
  const middleEastFlights = [
    { icao24: '4c3001', callsign: 'EK1', country: 'United Arab Emirates', lon: 55.0, lat: 25.0, alt: 11887, vel: 460, hdg: 45, desc: 'Emirates A380 Dubai-London' },
    { icao24: '4c3002', callsign: 'QR2', country: 'Qatar', lon: 50.5, lat: 25.3, alt: 11278, vel: 465, hdg: 270, desc: 'Qatar Airways A350 Doha' },
    { icao24: '4c3003', callsign: 'EK3', country: 'United Arab Emirates', lon: 58.0, lat: 24.5, alt: 12192, vel: 462, hdg: 90, desc: 'Emirates 777 Dubai-Bangkok' },
    { icao24: '4c3004', callsign: 'GF4', country: 'United Arab Emirates', lon: 53.0, lat: 24.8, alt: 11887, vel: 461, hdg: 180, desc: 'Gulf Air A320 Abu Dhabi' },
    { icao24: '4c3005', callsign: 'QR5', country: 'Qatar', lon: 49.0, lat: 25.5, alt: 12497, vel: 468, hdg: 90, desc: 'Qatar Airways 777 Singapore-Doha' },
    { icao24: '4c3006', callsign: 'SV6', country: 'Saudi Arabia', lon: 46.7, lat: 24.7, alt: 11278, vel: 455, hdg: 45, desc: 'Saudi Arabian A330 Jeddah' },
    { icao24: '4c3007', callsign: 'EY7', country: 'United Arab Emirates', lon: 52.4, lat: 24.4, alt: 11887, vel: 459, hdg: 270, desc: 'Etihad A350 Abu Dhabi-Paris' },
    { icao24: '4c3008', callsign: 'RJ8', country: 'Jordan', lon: 35.9, lat: 31.9, alt: 11278, vel: 450, hdg: 45, desc: 'Royal Jordanian A320 Amman' },
    { icao24: '4c3009', callsign: 'MS9', country: 'Egypt', lon: 31.4, lat: 30.1, alt: 10668, vel: 445, hdg: 90, desc: 'Egyptair A330 Cairo' },
    { icao24: '4c300a', callsign: 'FZ10', country: 'United Arab Emirates', lon: 55.4, lat: 25.1, alt: 12192, vel: 464, hdg: 180, desc: 'Flydubai 737 MAX Dubai-Istanbul' },
  ];

  for (const f of middleEastFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Southeast Asia flights ---
  const southeastAsiaFlights = [
    { icao24: '4c4001', callsign: 'SQ1', country: 'Singapore', lon: 103.8, lat: 1.3, alt: 11887, vel: 470, hdg: 45, desc: 'Singapore Airlines A380 Bangkok-London' },
    { icao24: '4c4002', callsign: 'TG2', country: 'Thailand', lon: 100.6, lat: 13.7, alt: 11278, vel: 465, hdg: 90, desc: 'Thai Airways A350 Hong Kong' },
    { icao24: '4c4003', callsign: 'MH3', country: 'Malaysia', lon: 101.6, lat: 3.1, alt: 12192, vel: 468, hdg: 270, desc: 'Malaysia Airlines 777 Kuala Lumpur' },
    { icao24: '4c4004', callsign: 'CI4', country: 'Taiwan', lon: 120.9, lat: 25.0, alt: 11887, vel: 466, hdg: 90, desc: 'China Airlines 777 Tokyo-Bangkok' },
    { icao24: '4c4005', callsign: 'FX5', country: 'Philippines', lon: 121.0, lat: 14.6, alt: 12497, vel: 467, hdg: 45, desc: 'Philippines Airlines A330 Manila' },
    { icao24: '4c4006', callsign: 'BR6', country: 'Taiwan', lon: 121.5, lat: 25.0, alt: 11278, vel: 464, hdg: 270, desc: 'EVA Air 787 Seoul-Bangkok' },
    { icao24: '4c4007', callsign: 'BX7', country: 'Singapore', lon: 102.0, lat: 1.0, alt: 11887, vel: 469, hdg: 180, desc: 'Batik Air 737 MAX Singapore' },
    { icao24: '4c4008', callsign: 'VN8', country: 'Vietnam', lon: 105.8, lat: 21.0, alt: 11278, vel: 462, hdg: 90, desc: 'Vietnam Airlines A350 Hanoi' },
    { icao24: '4c4009', callsign: 'JT9', country: 'Indonesia', lon: 106.8, lat: -6.2, alt: 12192, vel: 468, hdg: 45, desc: 'Garuda Indonesia 777 Jakarta' },
    { icao24: '4c400a', callsign: 'W3A10', country: 'Singapore', lon: 104.0, lat: 2.0, alt: 11887, vel: 465, hdg: 270, desc: 'Scoot 787 Phuket-Singapore' },
  ];

  for (const f of southeastAsiaFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- African and Indian subcontinent routes ---
  const africanIndianFlights = [
    { icao24: '4c5001', callsign: 'AA1', country: 'South Africa', lon: 28.2, lat: -26.1, alt: 11887, vel: 460, hdg: 45, desc: 'South African Airways A350 Johannesburg' },
    { icao24: '4c5002', callsign: 'ET2', country: 'Ethiopia', lon: 38.8, lat: 9.0, alt: 11278, vel: 465, hdg: 90, desc: 'Ethiopian Airlines 787 Addis' },
    { icao24: '4c5003', callsign: 'AR3', country: 'Egypt', lon: 31.2, lat: 30.1, alt: 12192, vel: 462, hdg: 45, desc: 'EgyptAir A330 Cairo-London' },
    { icao24: '4c5004', callsign: 'AI4', country: 'India', lon: 72.8, lat: 19.1, alt: 11887, vel: 468, hdg: 90, desc: 'Air India 777 Mumbai-London' },
    { icao24: '4c5005', callsign: 'SG5', country: 'India', lon: 77.1, lat: 28.6, alt: 12497, vel: 470, hdg: 45, desc: 'SpiceJet 737 MAX Delhi' },
    { icao24: '4c5006', callsign: 'IC6', country: 'India', lon: 73.0, lat: 19.0, alt: 11278, vel: 461, hdg: 270, desc: 'Indian Airlines A320 Bombay' },
    { icao24: '4c5007', callsign: 'BA7', country: 'United Kingdom', lon: 36.7, lat: -1.3, alt: 11887, vel: 466, hdg: 180, desc: 'British Airways A350 Kenya-London' },
    { icao24: '4c5008', callsign: 'FN8', country: 'South Africa', lon: 25.9, lat: -33.9, alt: 12192, vel: 463, hdg: 90, desc: 'Safair 777 Cape Town-London' },
    { icao24: '4c5009', callsign: 'GN9', country: 'Kenya', lon: 36.7, lat: -1.3, alt: 11278, vel: 459, hdg: 45, desc: 'Kenya Airways A350 Nairobi' },
    { icao24: '4c500a', callsign: 'PK10', country: 'Pakistan', lon: 67.0, lat: 33.6, alt: 11887, vel: 464, hdg: 270, desc: 'Pakistan International A320 Karachi' },
  ];

  for (const f of africanIndianFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- South American routes ---
  const southAmericanFlights = [
    { icao24: '4c6001', callsign: 'G31', country: 'Argentina', lon: -58.4, lat: -34.6, alt: 11887, vel: 460, hdg: 45, desc: 'Aerolineas Argentinas A350 Buenos Aires' },
    { icao24: '4c6002', callsign: 'LA2', country: 'Chile', lon: -70.7, lat: -33.4, alt: 11278, vel: 465, hdg: 90, desc: 'LATAM 787 Santiago-LA' },
    { icao24: '4c6003', callsign: 'AV3', country: 'Colombia', lon: -74.1, lat: 4.7, alt: 12192, vel: 462, hdg: 45, desc: 'Avianca A320 Bogota' },
    { icao24: '4c6004', callsign: 'TP4', country: 'Brazil', lon: -46.5, lat: -23.6, alt: 11887, vel: 468, hdg: 90, desc: 'TAP Portugal A330 Sao Paulo' },
    { icao24: '4c6005', callsign: 'GA5', country: 'Brazil', lon: -49.3, lat: -25.5, alt: 12497, vel: 470, hdg: 45, desc: 'LATAM 777 Rio-London' },
    { icao24: '4c6006', callsign: 'VB6', country: 'Brazil', lon: -47.9, lat: -20.9, alt: 11278, vel: 461, hdg: 270, desc: 'Variatio 737 MAX Brasilia' },
    { icao24: '4c6007', callsign: 'N77', country: 'Peru', lon: -77.0, lat: -12.0, alt: 11887, vel: 466, hdg: 180, desc: 'LATAM Peruvian A320 Lima' },
    { icao24: '4c6008', callsign: 'VH8', country: 'Venezuela', lon: -66.9, lat: 10.4, alt: 12192, vel: 463, hdg: 90, desc: 'Conviasa A330 Caracas' },
    { icao24: '4c6009', callsign: 'Y41', country: 'Ecuador', lon: -78.5, lat: -0.2, alt: 11278, vel: 459, hdg: 45, desc: 'TAME A320 Quito' },
    { icao24: '4c600a', callsign: 'VO10', country: 'Bolivia', lon: -63.2, lat: -16.5, alt: 11887, vel: 464, hdg: 270, desc: 'Boliviana A320 La Paz' },
  ];

  for (const f of southAmericanFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Australian and Pacific routes ---
  const australianPacificFlights = [
    { icao24: '4c7001', callsign: 'QF1', country: 'Australia', lon: 151.2, lat: -33.9, alt: 11887, vel: 460, hdg: 45, desc: 'Qantas 787 Sydney-San Francisco' },
    { icao24: '4c7002', callsign: 'VA2', country: 'Australia', lon: 115.9, lat: -32.0, alt: 11278, vel: 465, hdg: 90, desc: 'Virgin Australia 737 MAX Perth' },
    { icao24: '4c7003', callsign: 'DJ3', country: 'Australia', lon: 144.8, lat: -37.7, alt: 12192, vel: 462, hdg: 45, desc: 'Qantas Link A320 Melbourne' },
    { icao24: '4c7004', callsign: 'NZ4', country: 'New Zealand', lon: 174.8, lat: -41.3, alt: 11887, vel: 468, hdg: 90, desc: 'Air New Zealand 777 Auckland-LA' },
    { icao24: '4c7005', callsign: 'OZ5', country: 'New Zealand', lon: 174.8, lat: -41.3, alt: 12497, vel: 470, hdg: 45, desc: 'Air New Zealand A350 Sydney' },
    { icao24: '4c7006', callsign: 'FJ6', country: 'Fiji', lon: 178.1, lat: -18.1, alt: 11278, vel: 461, hdg: 270, desc: 'Fiji Airways 737 MAX Nadi' },
    { icao24: '4c7007', callsign: 'PH7', country: 'Australia', lon: 153.0, lat: -27.4, alt: 11887, vel: 466, hdg: 180, desc: 'Qantas Regional Q400 Brisbane' },
    { icao24: '4c7008', callsign: 'JQ8', country: 'Australia', lon: 146.4, lat: -43.2, alt: 12192, vel: 463, hdg: 90, desc: 'Jetstar A320 Hobart' },
    { icao24: '4c7009', callsign: 'ST9', country: 'Australia', lon: 130.8, lat: -12.5, alt: 11278, vel: 459, hdg: 45, desc: 'Virgin Australia 737 Darwin' },
    { icao24: '4c700a', callsign: 'MP10', country: 'Australia', lon: 133.8, lat: -25.2, alt: 11887, vel: 464, hdg: 270, desc: 'Regional Express SAAB Alice Springs' },
  ];

  for (const f of australianPacificFlights) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'commercial',
      last_contact: now,
    });
  }

  // --- Additional military aircraft (NATO exercises, SIGINT, tankers, AWACS) ---
  const additionalMilitary = [
    { icao24: 'ae4001', callsign: 'DUKE02', country: 'United States', lon: 25.0, lat: 48.5, alt: 14630, vel: 420, hdg: 180, desc: 'B-52H Stratofortress Exercise' },
    { icao24: 'ae4002', callsign: 'MAGIC01', country: 'United States', lon: 15.5, lat: 48.0, alt: 9753, vel: 380, hdg: 45, desc: 'KC-10 Extender Tanker' },
    { icao24: 'ae4003', callsign: 'CHROME01', country: 'United States', lon: 18.0, lat: 52.0, alt: 11887, vel: 320, hdg: 90, desc: 'WC-135 Constant Phoenix Weather' },
    { icao24: 'ae4004', callsign: 'FOCUS01', country: 'United States', lon: 22.0, lat: 50.0, alt: 10363, vel: 350, hdg: 180, desc: 'E-8 JSTARS Surveillance' },
    { icao24: 'ae4005', callsign: 'NCHO552', country: 'United States', lon: 20.0, lat: 51.0, alt: 9449, vel: 340, hdg: 90, desc: 'E-6B Mercury TACAMO' },
    { icao24: 'ae4006', callsign: 'LAGR222', country: 'United States', lon: 8.0, lat: 53.0, alt: 9144, vel: 370, hdg: 270, desc: 'KC-135 Tanker Training' },
    { icao24: 'ae4007', callsign: 'RANGER01', country: 'United Kingdom', lon: 28.0, lat: 46.0, alt: 10668, vel: 390, hdg: 45, desc: 'RAF Typhoon FGR.4 Intercept' },
    { icao24: 'ae4008', callsign: 'VIPER01', country: 'United States', lon: 32.0, lat: 44.0, alt: 11887, vel: 400, hdg: 180, desc: 'F-16 Fighting Falcon' },
    { icao24: 'ae4009', callsign: 'RAPTOR01', country: 'United States', lon: 30.0, lat: 52.5, alt: 12192, vel: 410, hdg: 90, desc: 'F-22 Raptor NATO Exercise' },
    { icao24: 'ae400a', callsign: 'VIKING01', country: 'Germany', lon: 12.0, lat: 54.0, alt: 8840, vel: 380, hdg: 135, desc: 'P-3C Orion MPA' },
    { icao24: 'ae400b', callsign: 'RIVET11', country: 'United States', lon: 40.0, lat: 45.0, alt: 16764, vel: 180, hdg: 90, desc: 'RQ-4 Global Hawk ISR Eastern' },
    { icao24: 'ae400c', callsign: 'HAWK01', country: 'France', lon: 35.0, lat: 48.0, alt: 11278, vel: 395, hdg: 45, desc: 'Rafale Fighter Training' },
    { icao24: 'ae400d', callsign: 'ARROW01', country: 'Canada', lon: 5.0, lat: 55.0, alt: 12192, vel: 405, hdg: 270, desc: 'CP-140 Aurora MPA' },
    { icao24: 'ae400e', callsign: 'EAGLE01', country: 'United States', lon: 28.5, lat: 42.0, alt: 10668, vel: 385, hdg: 180, desc: 'F-15 Eagle Patrol' },
    { icao24: 'ae400f', callsign: 'HORNET01', country: 'United States', lon: 26.0, lat: 50.5, alt: 11887, vel: 400, hdg: 90, desc: 'F/A-18 Super Hornet' },
  ];

  for (const f of additionalMilitary) {
    aircraft.push({
      icao24: f.icao24,
      callsign: f.callsign,
      origin_country: f.country,
      longitude: f.lon,
      latitude: f.lat,
      baro_altitude: f.alt,
      velocity: f.vel,
      heading: f.hdg,
      vertical_rate: 0,
      on_ground: false,
      subtype: 'military',
      last_contact: now,
    });
  }

  return aircraft;
}

// Animate aircraft by applying velocity/heading deltas
export function animateAircraft(aircraft: AircraftState[], deltaSeconds: number): AircraftState[] {
  return aircraft.map((ac) => {
    if (ac.on_ground) return ac;

    const speedMs = (ac.velocity ?? 0); // m/s
    const headingRad = ((ac.heading ?? 0) * Math.PI) / 180;
    const distanceM = speedMs * deltaSeconds;

    // Approximate lat/lon displacement
    const dLat = (distanceM * Math.cos(headingRad)) / 111320;
    const dLon = (distanceM * Math.sin(headingRad)) / (111320 * Math.cos((ac.latitude * Math.PI) / 180));

    // Add slight heading drift for realism
    const headingDrift = (Math.random() - 0.5) * 0.3;

    return {
      ...ac,
      latitude: ac.latitude + dLat,
      longitude: ac.longitude + dLon,
      heading: ac.heading !== null ? (ac.heading + headingDrift + 360) % 360 : null,
      baro_altitude: ac.baro_altitude !== null
        ? ac.baro_altitude + (ac.vertical_rate ?? 0) * deltaSeconds
        : null,
      last_contact: Math.floor(Date.now() / 1000),
    };
  });
}

export function getMilitaryInfo(callsign: string): { description: string } | null {
  const trimmed = callsign.trim();
  for (const [key, info] of Object.entries(MILITARY_CALLSIGNS)) {
    if (trimmed.startsWith(key.substring(0, 4))) return info;
  }
  return null;
}

export const mockAircraft = generateMockAircraft();
