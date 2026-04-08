import { useWorldViewStore } from '../store';
import { getMilitaryInfo } from '../data/mockAircraft';
import { format } from 'date-fns';

function formatAltitude(meters: number | undefined): string {
  if (meters === undefined || meters === null) return '—';
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString()} ft (${Math.round(meters).toLocaleString()} m)`;
}

function formatSpeed(ms: number | null | undefined): string {
  if (ms === undefined || ms === null) return '—';
  const knots = Math.round(ms * 1.94384);
  return `${knots} kts (${Math.round(ms)} m/s)`;
}

function formatHeading(deg: number | null | undefined): string {
  if (deg === undefined || deg === null) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return `${Math.round(deg)}° ${dirs[idx]}`;
}

function formatVerticalRate(rate: number | null | undefined): string {
  if (rate === undefined || rate === null || Math.abs(rate) < 0.5) return 'Level';
  const fpm = Math.round(rate * 196.85);
  return fpm > 0 ? `↑ ${fpm} fpm` : `↓ ${Math.abs(fpm)} fpm`;
}

const TYPE_COLORS: Record<string, string> = {
  // Aircraft
  commercial: '#94a3b8', military: '#fbbf24', cargo: '#22c55e', government: '#a78bfa',
  // Vessel
  tanker: '#f97316', fishing: '#06b6d4', passenger: '#a78bfa', sar: '#fbbf24',
  // Satellite
  imagery: '#3b82f6', sigint: '#ef4444', comms: '#06b6d4', weather: '#10b981', navigation: '#f59e0b',
  // Events
  strike: '#ef4444', clash: '#f97316', explosion: '#dc2626',
  military_movement: '#f59e0b', naval_incident: '#06b6d4',
  protest: '#a855f7', cyber: '#10b981', humanitarian: '#3b82f6',
  // Default
  unknown: '#6b7280',
};

function AircraftDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { alt?: number; lat: number; lon: number; entity_id?: string; entity_subtype?: string } }) {
  const callsign = (meta.callsign as string) || entity.entity_id || 'Unknown';
  const milInfo = getMilitaryInfo(callsign);

  return (
    <>
      {milInfo && <div className="wv-entity-description">{milInfo.description}</div>}
      <div className="wv-entity-grid">
        <Field label="ICAO24" value={entity.entity_id} />
        <Field label="Country" value={meta.origin_country as string} />
        <Field label="Altitude" value={formatAltitude(entity.alt)} />
        <Field label="Speed" value={formatSpeed(meta.velocity as number)} />
        <Field label="Heading" value={formatHeading(meta.heading as number)} />
        <Field label="Vertical" value={formatVerticalRate(meta.vertical_rate as number)} />
        <Field label="Position" value={`${entity.lat.toFixed(4)}°, ${entity.lon.toFixed(4)}°`} />
        <Field label="Status" value={(meta.on_ground as boolean) ? '🔴 On Ground' : '🟢 Airborne'} />
      </div>
    </>
  );
}

function SatelliteDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { lat: number; lon: number; entity_id?: string } }) {
  return (
    <>
      <div className="wv-entity-description">{meta.operator as string}</div>
      <div className="wv-entity-grid">
        <Field label="NORAD ID" value={entity.entity_id ?? '—'} />
        <Field label="Country" value={meta.country as string} />
        <Field label="Altitude" value={`${meta.altitude_km} km`} />
        <Field label="Velocity" value={`${meta.velocity_kms} km/s`} />
        <Field label="Inclination" value={`${meta.inclination}°`} />
        <Field label="Period" value={`${meta.period_min} min`} />
        <Field label="Orbit" value={meta.orbit_type as string} />
        <Field label="Purpose" value={(meta.name as string)?.includes('GAOFEN') || (meta.name as string)?.includes('YAOGAN') ? '🔴 Recon/SIGINT' : (meta.purpose as string) ?? (meta.orbit_type as string)} />
      </div>
    </>
  );
}

function VesselDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { lat: number; lon: number; entity_id?: string } }) {
  return (
    <div className="wv-entity-grid">
      <Field label="MMSI" value={entity.entity_id ?? '—'} />
      <Field label="Flag" value={meta.flag as string} />
      <Field label="Speed" value={`${meta.speed_kts} kts`} />
      <Field label="Course" value={formatHeading(meta.course as number)} />
      <Field label="Heading" value={formatHeading(meta.heading as number)} />
      <Field label="Dest" value={meta.destination as string} />
      <Field label="Length" value={`${meta.length_m} m`} />
      <Field label="Draught" value={`${meta.draught_m} m`} />
      <Field label="Status" value={meta.status as string} />
      <Field label="Position" value={`${entity.lat.toFixed(4)}°, ${entity.lon.toFixed(4)}°`} />
    </div>
  );
}

function EventDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { lat: number; lon: number; timestamp: number } }) {
  return (
    <>
      <div className="wv-entity-description">{meta.headline as string}</div>
      <div className="wv-entity-grid">
        <Field label="Country" value={meta.country as string} />
        <Field label="Severity" value={`${'●'.repeat(meta.severity as number)}${'○'.repeat(5 - (meta.severity as number))} (${meta.severity}/5)`} />
        <Field label="Time" value={format(new Date(entity.timestamp), 'HH:mm:ss')} />
        <Field label="Source" value={meta.source as string} />
        <Field label="CAMEO" value={meta.cameo_code as string ?? '—'} />
        <Field label="Position" value={`${entity.lat.toFixed(4)}°, ${entity.lon.toFixed(4)}°`} />
      </div>
    </>
  );
}

function CorrelationDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { lat: number; lon: number; timestamp: number } }) {
  const tags = (meta.tags as string[]) || [];
  return (
    <>
      <div className="wv-entity-description">{meta.headline as string}</div>
      <div className="wv-entity-description" style={{ fontSize: '11px', opacity: 0.8 }}>
        {meta.description as string}
      </div>
      <div className="wv-entity-grid">
        <Field label="Confidence" value={`${Math.round((meta.confidence as number) * 100)}%`} />
        <Field label="Severity" value={`${'●'.repeat(meta.severity as number)}${'○'.repeat(5 - (meta.severity as number))} (${meta.severity}/5)`} />
        <Field label="Type" value={(meta.correlation_type as string)?.replace(/_/g, ' ')} />
        <Field label="Entities" value={`${(meta.involved as string[])?.length || 0} linked`} />
        <Field label="Position" value={`${entity.lat.toFixed(4)}°, ${entity.lon.toFixed(4)}°`} />
        <Field label="Time" value={format(new Date(entity.timestamp), 'HH:mm:ss')} />
      </div>
      {tags.length > 0 && (
        <div style={{ padding: '8px 14px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {tags.map(t => (
            <span key={t} style={{
              fontFamily: 'var(--wv-font-mono)', fontSize: '9px', letterSpacing: '0.5px',
              padding: '2px 6px', borderRadius: '3px',
              background: 'rgba(244, 114, 182, 0.15)', color: '#f472b6',
              border: '1px solid rgba(244, 114, 182, 0.3)',
            }}>{t}</span>
          ))}
        </div>
      )}
    </>
  );
}

function ZoneDetails({ meta, entity }: { meta: Record<string, unknown>; entity: { lat: number; lon: number } }) {
  return (
    <div className="wv-entity-grid">
      <Field label="Name" value={meta.name as string} />
      <Field label="Priority" value={(meta.priority as string)?.toUpperCase()} />
      <Field label="Radius" value={`${meta.radiusKm} km`} />
      <Field label="Flyovers" value={`${meta.flyovers_overhead || 0} overhead`} />
      <Field label="Position" value={`${entity.lat.toFixed(4)}°, ${entity.lon.toFixed(4)}°`} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | undefined | null }) {
  return (
    <div className="wv-entity-field">
      <span className="wv-field-label">{label}</span>
      <span className="wv-field-value">{value ?? '—'}</span>
    </div>
  );
}

export default function EntityPanel() {
  const entity = useWorldViewStore((s) => s.selectedEntity);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);

  if (!entity) return null;

  const meta = entity.metadata as Record<string, unknown>;
  const subtype = entity.entity_subtype ?? 'unknown';
  const subtypeColor = TYPE_COLORS[subtype] ?? TYPE_COLORS.unknown;

  // Check for special correlation/zone types
  const isCorrelation = !!meta.correlation_type;
  const isAOI = entity.entity_type === 'zone' && !!meta.priority;

  // Determine display title
  let title = entity.entity_id ?? 'Unknown';
  if (isCorrelation) title = '🔗 CORRELATION';
  else if (isAOI) title = `🎯 ${(meta.name as string) || 'AOI'}`;
  else if (entity.entity_type === 'aircraft') title = (meta.callsign as string) || entity.entity_id || 'Unknown';
  else if (entity.entity_type === 'satellite') title = (meta.name as string) || entity.entity_id || 'Unknown';
  else if (entity.entity_type === 'vessel') title = (meta.name as string) || entity.entity_id || 'Unknown';
  else if (entity.entity_type === 'event') title = (meta.event_type as string)?.toUpperCase() || 'EVENT';

  const typeLabel = isCorrelation
    ? (meta.correlation_type as string)?.replace(/_/g, ' ').toUpperCase()
    : isAOI
    ? (meta.priority as string)?.toUpperCase()
    : entity.entity_type === 'event'
    ? subtype.replace(/_/g, ' ').toUpperCase()
    : subtype.toUpperCase();

  return (
    <div className="wv-panel wv-entity-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span style={{ color: isCorrelation ? '#f472b6' : subtypeColor }}>●</span>{' '}
          {title}
        </span>
        <button className="wv-close-btn" onClick={() => selectEntity(null)}>✕</button>
      </div>
      <div className="wv-panel-body">
        <div className="wv-entity-badge" style={{
          borderColor: isCorrelation ? '#f472b6' : subtypeColor,
          color: isCorrelation ? '#f472b6' : subtypeColor,
        }}>
          {isCorrelation ? 'INTEL CORRELATION' : isAOI ? 'AREA OF INTEREST' : `${entity.entity_type.toUpperCase()} — ${typeLabel}`}
        </div>

        {isCorrelation && <CorrelationDetails meta={meta} entity={entity} />}
        {isAOI && <ZoneDetails meta={meta} entity={entity} />}
        {!isCorrelation && !isAOI && entity.entity_type === 'aircraft' && <AircraftDetails meta={meta} entity={entity} />}
        {!isCorrelation && !isAOI && entity.entity_type === 'satellite' && <SatelliteDetails meta={meta} entity={entity} />}
        {!isCorrelation && !isAOI && entity.entity_type === 'vessel' && <VesselDetails meta={meta} entity={entity} />}
        {!isCorrelation && !isAOI && entity.entity_type === 'event' && <EventDetails meta={meta} entity={entity} />}
      </div>
    </div>
  );
}
