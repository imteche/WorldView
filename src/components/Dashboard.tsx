import { useMemo } from 'react';
import { useWorldViewStore } from '../store';
import type { CorrelationResult } from '../data/correlationEngine';

// ─── Stat card component ───
function StatCard({ label, value, subtext, color, icon }: {
  label: string; value: string | number; subtext?: string; color: string; icon: string;
}) {
  return (
    <div className="wv-dash-stat">
      <div className="wv-dash-stat-icon" style={{ color }}>{icon}</div>
      <div className="wv-dash-stat-body">
        <div className="wv-dash-stat-value" style={{ color }}>{value}</div>
        <div className="wv-dash-stat-label">{label}</div>
        {subtext && <div className="wv-dash-stat-sub">{subtext}</div>}
      </div>
    </div>
  );
}

// ─── Threat level gauge ───
function ThreatGauge({ level }: { level: number }) {
  const labels = ['MINIMAL', 'LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
  const colors = ['#10b981', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'];
  const idx = Math.min(4, Math.max(0, Math.round(level) - 1));

  return (
    <div className="wv-dash-threat">
      <div className="wv-dash-threat-label">GLOBAL THREAT LEVEL</div>
      <div className="wv-dash-threat-bar">
        {[0, 1, 2, 3, 4].map(i => (
          <div
            key={i}
            className={`wv-dash-threat-seg ${i <= idx ? 'active' : ''}`}
            style={{ backgroundColor: i <= idx ? colors[i] : 'rgba(255,255,255,0.06)' }}
          />
        ))}
      </div>
      <div className="wv-dash-threat-text" style={{ color: colors[idx] }}>
        {labels[idx]}
      </div>
    </div>
  );
}

// ─── Correlation type breakdown ───
function CorrelationBreakdown({ correlations }: { correlations: CorrelationResult[] }) {
  const breakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of correlations) {
      counts[c.type] = (counts[c.type] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [correlations]);

  if (breakdown.length === 0) return null;

  const maxCount = breakdown[0]?.[1] || 1;

  return (
    <div className="wv-dash-section">
      <div className="wv-dash-section-title">CORRELATION TYPES</div>
      {breakdown.map(([type, count]) => (
        <div key={type} className="wv-dash-bar-row">
          <span className="wv-dash-bar-label">{type.replace(/_/g, ' ')}</span>
          <div className="wv-dash-bar-track">
            <div
              className="wv-dash-bar-fill"
              style={{ width: `${(count / maxCount) * 100}%` }}
            />
          </div>
          <span className="wv-dash-bar-count">{count}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Event severity distribution ───
function SeverityDistribution() {
  const events = useWorldViewStore((s) => s.groundEvents);

  const dist = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const e of events) {
      counts[e.severity - 1]++;
    }
    return counts;
  }, [events]);

  const max = Math.max(...dist, 1);

  return (
    <div className="wv-dash-section">
      <div className="wv-dash-section-title">EVENT SEVERITY</div>
      <div className="wv-dash-severity-grid">
        {dist.map((count, i) => (
          <div key={i} className="wv-dash-severity-col">
            <div className="wv-dash-severity-bar-wrap">
              <div
                className="wv-dash-severity-bar"
                style={{
                  height: `${(count / max) * 100}%`,
                  backgroundColor: ['#9ca3af', '#f59e0b', '#f97316', '#ef4444', '#dc2626'][i],
                }}
              />
            </div>
            <span className="wv-dash-severity-label">{i + 1}</span>
            <span className="wv-dash-severity-count">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Regional hotspot summary ───
function RegionalHotspots() {
  const events = useWorldViewStore((s) => s.groundEvents);
  const correlations = useWorldViewStore((s) => s.correlations);

  const hotspots = useMemo(() => {
    const regions: Record<string, { events: number; severity: number; correlations: number }> = {};

    for (const e of events) {
      if (!regions[e.country]) regions[e.country] = { events: 0, severity: 0, correlations: 0 };
      regions[e.country].events++;
      regions[e.country].severity = Math.max(regions[e.country].severity, e.severity);
    }

    for (const c of correlations) {
      // Use tags to approximate region
      for (const tag of c.tags) {
        for (const country of Object.keys(regions)) {
          if (tag.toLowerCase().includes(country.toLowerCase())) {
            regions[country].correlations++;
          }
        }
      }
    }

    return Object.entries(regions)
      .sort((a, b) => b[1].severity - a[1].severity || b[1].events - a[1].events)
      .slice(0, 8);
  }, [events, correlations]);

  return (
    <div className="wv-dash-section">
      <div className="wv-dash-section-title">REGIONAL HOTSPOTS</div>
      {hotspots.map(([country, data]) => (
        <div key={country} className="wv-dash-hotspot-row">
          <span className="wv-dash-hotspot-name">{country}</span>
          <span className="wv-dash-hotspot-events">{data.events} events</span>
          <span className="wv-dash-hotspot-severity" style={{
            color: ['', '#9ca3af', '#f59e0b', '#f97316', '#ef4444', '#dc2626'][data.severity],
          }}>
            {'●'.repeat(data.severity)}{'○'.repeat(5 - data.severity)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Dashboard ───
export default function Dashboard({ visible }: { visible: boolean }) {
  const aircraft = useWorldViewStore((s) => s.aircraft);
  const satellites = useWorldViewStore((s) => s.satellites);
  const vessels = useWorldViewStore((s) => s.vessels);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const correlations = useWorldViewStore((s) => s.correlations);
  const jammingCells = useWorldViewStore((s) => s.jammingCells);
  const blackouts = useWorldViewStore((s) => s.blackouts);
  const militaryBases = useWorldViewStore((s) => s.militaryBases);
  const flyovers = useWorldViewStore((s) => s.flyoverPredictions);

  // Compute threat level from severity of events + correlations
  const threatLevel = useMemo(() => {
    let score = 0;
    for (const e of groundEvents) score += e.severity * 0.5;
    for (const c of correlations) score += c.severity * c.confidence;
    const highSeverityEvents = groundEvents.filter(e => e.severity >= 4).length;
    score += highSeverityEvents * 2;
    // Normalize to 1-5 scale
    return Math.min(5, Math.max(1, Math.round(score / Math.max(groundEvents.length, 1))));
  }, [groundEvents, correlations]);

  // Count military aircraft
  const milAircraft = useMemo(() => {
    let count = 0;
    aircraft.forEach(ac => { if (ac.subtype === 'military') count++; });
    return count;
  }, [aircraft]);

  // Active jamming zones
  const activeJamming = useMemo(() => {
    return jammingCells.filter(j => j.intensity > 0.5).length;
  }, [jammingCells]);

  if (!visible) return null;

  return (
    <div className="wv-panel wv-dashboard-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">📊</span> INTELLIGENCE DASHBOARD
        </span>
      </div>

      <div className="wv-panel-body wv-dashboard-body">
        <ThreatGauge level={threatLevel} />

        {/* Stat grid */}
        <div className="wv-dash-stat-grid">
          <StatCard icon="✈" label="Total Aircraft" value={aircraft.size} subtext={`${milAircraft} military`} color="#94a3b8" />
          <StatCard icon="🛰" label="Satellites" value={satellites.length} subtext={`${flyovers.length} over AOIs`} color="#3b82f6" />
          <StatCard icon="🚢" label="Vessels" value={vessels.length} color="#06b6d4" />
          <StatCard icon="💥" label="Events" value={groundEvents.length} subtext={`${groundEvents.filter(e => e.severity >= 4).length} high sev`} color="#f59e0b" />
          <StatCard icon="📡" label="Jamming Zones" value={activeJamming} subtext={`of ${jammingCells.length} cells`} color="#ef4444" />
          <StatCard icon="🔗" label="Correlations" value={correlations.length} color="#f472b6" />
          <StatCard icon="🏴" label="Military Bases" value={militaryBases.length} color="#a78bfa" />
          <StatCard icon="🔴" label="Blackouts" value={blackouts.filter(b => !b.endTime || b.endTime > Date.now()).length} subtext={`of ${blackouts.length} tracked`} color="#ef4444" />
        </div>

        <CorrelationBreakdown correlations={correlations} />
        <SeverityDistribution />
        <RegionalHotspots />
      </div>
    </div>
  );
}
