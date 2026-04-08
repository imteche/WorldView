import { useCallback } from 'react';
import { useWorldViewStore } from '../store';
import { format } from 'date-fns';

export default function ExportTools({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const aircraft = useWorldViewStore((s) => s.aircraft);
  const satellites = useWorldViewStore((s) => s.satellites);
  const vessels = useWorldViewStore((s) => s.vessels);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const correlations = useWorldViewStore((s) => s.correlations);
  const militaryBases = useWorldViewStore((s) => s.militaryBases);
  const blackouts = useWorldViewStore((s) => s.blackouts);

  const downloadFile = useCallback((filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const timestamp = format(new Date(), 'yyyyMMdd-HHmmss');

  // Export aircraft as CSV
  const exportAircraftCSV = useCallback(() => {
    const headers = 'icao24,callsign,origin_country,latitude,longitude,altitude_m,velocity_ms,heading,subtype,on_ground\n';
    const rows: string[] = [];
    aircraft.forEach(ac => {
      rows.push([
        ac.icao24, ac.callsign, ac.origin_country,
        ac.latitude, ac.longitude, ac.baro_altitude ?? '',
        ac.velocity ?? '', ac.heading ?? '', ac.subtype, ac.on_ground,
      ].join(','));
    });
    downloadFile(`worldview-aircraft-${timestamp}.csv`, headers + rows.join('\n'), 'text/csv');
  }, [aircraft, timestamp, downloadFile]);

  // Export events as CSV
  const exportEventsCSV = useCallback(() => {
    const headers = 'id,type,latitude,longitude,timestamp,headline,source,severity,cameo_code,country\n';
    const rows = groundEvents.map(e =>
      [e.id, e.type, e.latitude, e.longitude, new Date(e.timestamp).toISOString(),
       `"${e.headline}"`, `"${e.source}"`, e.severity, e.cameoCode ?? '', e.country].join(',')
    );
    downloadFile(`worldview-events-${timestamp}.csv`, headers + rows.join('\n'), 'text/csv');
  }, [groundEvents, timestamp, downloadFile]);

  // Export correlations as CSV
  const exportCorrelationsCSV = useCallback(() => {
    const headers = 'id,type,confidence,severity,title,description,lat,lon,tags\n';
    const rows = correlations.map(c =>
      [c.id, c.type, c.confidence.toFixed(2), c.severity,
       `"${c.title}"`, `"${c.description}"`,
       c.location.lat, c.location.lon,
       `"${c.tags.join('; ')}"`,
      ].join(',')
    );
    downloadFile(`worldview-correlations-${timestamp}.csv`, headers + rows.join('\n'), 'text/csv');
  }, [correlations, timestamp, downloadFile]);

  // Full state as JSON
  const exportFullJSON = useCallback(() => {
    const acArray: any[] = [];
    aircraft.forEach(ac => acArray.push(ac));
    const state = {
      exportedAt: new Date().toISOString(),
      aircraft: acArray,
      satellites,
      vessels,
      groundEvents,
      correlations,
      militaryBases,
      blackouts,
    };
    downloadFile(`worldview-full-${timestamp}.json`, JSON.stringify(state, null, 2), 'application/json');
  }, [aircraft, satellites, vessels, groundEvents, correlations, militaryBases, blackouts, timestamp, downloadFile]);

  // SITREP text report
  const exportSITREP = useCallback(() => {
    const now = new Date();
    let report = `WORLDVIEW SITUATION REPORT\n`;
    report += `Generated: ${format(now, 'yyyy-MM-dd HH:mm:ss')} UTC\n`;
    report += `${'═'.repeat(60)}\n\n`;

    report += `1. FORCE DISPOSITION\n`;
    report += `${'─'.repeat(40)}\n`;
    let milCount = 0, civCount = 0;
    aircraft.forEach(ac => { ac.subtype === 'military' ? milCount++ : civCount++; });
    report += `   Aircraft tracked: ${aircraft.size} (${milCount} military, ${civCount} civilian)\n`;
    report += `   Satellites tracked: ${satellites.length}\n`;
    report += `   Vessels tracked: ${vessels.length}\n`;
    report += `   Military bases monitored: ${militaryBases.length}\n\n`;

    report += `2. EVENTS & INCIDENTS (${groundEvents.length} total)\n`;
    report += `${'─'.repeat(40)}\n`;
    const highSev = groundEvents.filter(e => e.severity >= 4);
    for (const e of highSev) {
      report += `   [SEV ${e.severity}] ${e.type.toUpperCase()} — ${e.country}\n`;
      report += `     ${e.headline}\n`;
      report += `     Source: ${e.source} | ${format(new Date(e.timestamp), 'HH:mm')} UTC\n\n`;
    }

    report += `3. INTELLIGENCE CORRELATIONS (${correlations.length} detected)\n`;
    report += `${'─'.repeat(40)}\n`;
    for (const c of correlations.slice(0, 10)) {
      report += `   [CONF ${Math.round(c.confidence * 100)}%] ${c.title}\n`;
      report += `     ${c.description}\n`;
      report += `     Tags: ${c.tags.join(', ')}\n\n`;
    }

    report += `4. INTERNET BLACKOUTS\n`;
    report += `${'─'.repeat(40)}\n`;
    for (const b of blackouts.filter(b => !b.endTime || b.endTime > Date.now())) {
      report += `   ${b.country}${b.region ? ` (${b.region})` : ''}: ${b.percentDown}% down — ${b.severity}\n`;
      report += `     ${b.description}\n\n`;
    }

    report += `${'═'.repeat(60)}\n`;
    report += `END OF REPORT\n`;

    downloadFile(`worldview-sitrep-${timestamp}.txt`, report, 'text/plain');
  }, [aircraft, satellites, vessels, groundEvents, correlations, militaryBases, blackouts, timestamp, downloadFile]);

  if (!visible) return null;

  return (
    <div className="wv-panel wv-export-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">📤</span> EXPORT
        </span>
        <button className="wv-close-btn" onClick={onClose}>✕</button>
      </div>
      <div className="wv-panel-body wv-export-body">
        <div className="wv-export-section">
          <div className="wv-export-section-title">CSV EXPORTS</div>
          <button className="wv-export-btn" onClick={exportAircraftCSV}>
            <span>✈ Aircraft Data</span>
            <span className="wv-export-btn-count">{aircraft.size} rows</span>
          </button>
          <button className="wv-export-btn" onClick={exportEventsCSV}>
            <span>💥 Ground Events</span>
            <span className="wv-export-btn-count">{groundEvents.length} rows</span>
          </button>
          <button className="wv-export-btn" onClick={exportCorrelationsCSV}>
            <span>🔗 Correlations</span>
            <span className="wv-export-btn-count">{correlations.length} rows</span>
          </button>
        </div>

        <div className="wv-export-section">
          <div className="wv-export-section-title">REPORTS</div>
          <button className="wv-export-btn" onClick={exportSITREP}>
            <span>📋 SITREP (Text)</span>
            <span className="wv-export-btn-count">Full report</span>
          </button>
          <button className="wv-export-btn" onClick={exportFullJSON}>
            <span>📦 Full State (JSON)</span>
            <span className="wv-export-btn-count">All data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
