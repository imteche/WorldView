import { useState, useMemo, useCallback } from 'react';
import { useWorldViewStore } from '../store';

interface SearchResult {
  id: string;
  type: 'aircraft' | 'satellite' | 'vessel' | 'event' | 'base' | 'correlation';
  title: string;
  subtitle: string;
  lat: number;
  lon: number;
  icon: string;
  color: string;
  metadata: Record<string, unknown>;
}

const TYPE_ICONS: Record<string, string> = {
  aircraft: '✈', satellite: '🛰', vessel: '🚢',
  event: '💥', base: '🏴', correlation: '🔗',
};

export default function SearchPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const aircraft = useWorldViewStore((s) => s.aircraft);
  const satellites = useWorldViewStore((s) => s.satellites);
  const vessels = useWorldViewStore((s) => s.vessels);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const militaryBases = useWorldViewStore((s) => s.militaryBases);
  const correlations = useWorldViewStore((s) => s.correlations);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  // Build search index
  const allEntities = useMemo((): SearchResult[] => {
    const results: SearchResult[] = [];

    // Aircraft
    aircraft.forEach((ac, icao24) => {
      results.push({
        id: icao24, type: 'aircraft',
        title: ac.callsign || icao24,
        subtitle: `${ac.subtype} — ${ac.origin_country}`,
        lat: ac.latitude, lon: ac.longitude,
        icon: '✈', color: ac.subtype === 'military' ? '#fbbf24' : '#94a3b8',
        metadata: { callsign: ac.callsign, origin_country: ac.origin_country, subtype: ac.subtype, velocity: ac.velocity, heading: ac.heading, baro_altitude: ac.baro_altitude, on_ground: ac.on_ground },
      });
    });

    // Satellites
    for (const sat of satellites) {
      results.push({
        id: String(sat.noradId), type: 'satellite',
        title: sat.name,
        subtitle: `${sat.operator} — ${sat.orbitType}`,
        lat: sat.latitude, lon: sat.longitude,
        icon: '🛰', color: '#3b82f6',
        metadata: { name: sat.name, operator: sat.operator, country: sat.country, altitude_km: sat.altitude.toFixed(1), velocity_kms: sat.velocity.toFixed(2), orbit_type: sat.orbitType, inclination: sat.inclination.toFixed(1), period_min: sat.period.toFixed(1) },
      });
    }

    // Vessels
    for (const v of vessels) {
      results.push({
        id: v.mmsi, type: 'vessel',
        title: v.name,
        subtitle: `${v.flag} — ${v.shipType}`,
        lat: v.latitude, lon: v.longitude,
        icon: '🚢', color: '#06b6d4',
        metadata: { name: v.name, flag: v.flag, speed_kts: v.speed, course: v.course, heading: v.heading, destination: v.destination, length_m: v.length, draught_m: v.draught, status: v.status },
      });
    }

    // Events
    for (const e of groundEvents) {
      results.push({
        id: e.id, type: 'event',
        title: e.headline,
        subtitle: `${e.type} — ${e.country} — sev ${e.severity}`,
        lat: e.latitude, lon: e.longitude,
        icon: '💥', color: '#f59e0b',
        metadata: { headline: e.headline, source: e.source, severity: e.severity, cameo_code: e.cameoCode, country: e.country, event_type: e.type },
      });
    }

    // Military bases
    for (const b of militaryBases) {
      results.push({
        id: b.id, type: 'base',
        title: b.name,
        subtitle: `${b.operator} — ${b.type} — ${b.country}`,
        lat: b.latitude, lon: b.longitude,
        icon: '🏴', color: '#a78bfa',
        metadata: { name: b.name, operator: b.operator, type: b.type, description: b.description, country: b.country },
      });
    }

    // Correlations
    for (const c of correlations) {
      results.push({
        id: c.id, type: 'correlation',
        title: c.title,
        subtitle: `${c.type.replace(/_/g, ' ')} — conf ${Math.round(c.confidence * 100)}%`,
        lat: c.location.lat, lon: c.location.lon,
        icon: '🔗', color: '#f472b6',
        metadata: { headline: c.title, description: c.description, confidence: c.confidence, severity: c.severity, tags: c.tags, involved: c.involvedEntities, correlation_type: c.type },
      });
    }

    return results;
  }, [aircraft, satellites, vessels, groundEvents, militaryBases, correlations]);

  // Filter and search
  const filtered = useMemo(() => {
    let results = allEntities;

    if (filterType !== 'all') {
      results = results.filter(r => r.type === filterType);
    }

    if (query.trim()) {
      const q = query.toLowerCase().trim();
      results = results.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    }

    return results.slice(0, 50); // Limit for performance
  }, [allEntities, filterType, query]);

  const handleSelect = useCallback((result: SearchResult) => {
    const entityTypeMap: Record<string, string> = {
      aircraft: 'aircraft', satellite: 'satellite', vessel: 'vessel',
      event: 'event', base: 'zone', correlation: 'event',
    };
    const sourceMap: Record<string, string> = {
      aircraft: 'adsb', satellite: 'tle', vessel: 'ais',
      event: 'gdelt', base: 'manual', correlation: 'manual',
    };

    selectEntity({
      id: result.id,
      source: sourceMap[result.type] as any,
      timestamp: Date.now(),
      lat: result.lat,
      lon: result.lon,
      entity_id: result.id,
      entity_type: entityTypeMap[result.type] as any,
      entity_subtype: result.type === 'correlation' ? (result.metadata.correlation_type as string) : undefined,
      metadata: result.metadata,
    });
    onClose();
  }, [selectEntity, onClose]);

  if (!visible) return null;

  return (
    <div className="wv-panel wv-search-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">🔍</span> SEARCH
        </span>
        <button className="wv-close-btn" onClick={onClose}>✕</button>
      </div>

      {/* Search input */}
      <div className="wv-search-input-row">
        <input
          type="text"
          className="wv-search-input"
          placeholder="Search callsigns, vessels, events, bases..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {/* Type filter tabs */}
      <div className="wv-search-filters">
        {['all', 'aircraft', 'satellite', 'vessel', 'event', 'base', 'correlation'].map(t => (
          <button
            key={t}
            className={`wv-search-filter-btn ${filterType === t ? 'active' : ''}`}
            onClick={() => setFilterType(t)}
          >
            {t === 'all' ? 'ALL' : `${TYPE_ICONS[t] || ''} ${t.toUpperCase()}`}
          </button>
        ))}
      </div>

      {/* Results */}
      <div className="wv-panel-body wv-search-results">
        <div className="wv-search-count">
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          {allEntities.length > 50 && filtered.length === 50 ? ' (showing first 50)' : ''}
        </div>
        {filtered.map(r => (
          <div
            key={`${r.type}-${r.id}`}
            className="wv-search-result"
            onClick={() => handleSelect(r)}
          >
            <span className="wv-search-result-icon" style={{ color: r.color }}>{r.icon}</span>
            <div className="wv-search-result-text">
              <div className="wv-search-result-title">{r.title}</div>
              <div className="wv-search-result-subtitle">{r.subtitle}</div>
            </div>
            <span className="wv-search-result-type">{r.type}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="wv-search-empty">No matches found</div>
        )}
      </div>
    </div>
  );
}
