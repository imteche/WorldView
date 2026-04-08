import { useState, useMemo } from 'react';
import { useWorldViewStore } from '../store';
import { format } from 'date-fns';
import type { CorrelationResult, CorrelationType } from '../data/correlationEngine';
import type { FlyoverPrediction } from '../data/satelliteFlyover';

const TYPE_LABELS: Record<CorrelationType, string> = {
  satellite_flyover_strike: 'SAT FLYOVER × STRIKE',
  ais_dark_conflict: 'AIS DARK × CONFLICT',
  jamming_aviation_impact: 'JAMMING × AVIATION',
  blackout_conflict: 'BLACKOUT × CONFLICT',
  airspace_closure_event: 'NOTAM × EVENT',
  military_aviation_surge: 'MIL AVIATION SURGE',
  naval_chokepoint_alert: 'NAVAL CHOKEPOINT',
  multi_domain_convergence: 'MULTI-DOMAIN',
};

const TYPE_COLORS: Record<string, string> = {
  satellite_flyover_strike: '#3b82f6',
  ais_dark_conflict: '#06b6d4',
  jamming_aviation_impact: '#ef4444',
  blackout_conflict: '#f97316',
  airspace_closure_event: '#f59e0b',
  military_aviation_surge: '#fbbf24',
  naval_chokepoint_alert: '#06b6d4',
  multi_domain_convergence: '#a855f7',
};

const SEVERITY_COLORS = ['', '#9ca3af', '#f59e0b', '#f97316', '#ef4444', '#dc2626'];

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div className="wv-intel-confidence-bar">
      <div
        className="wv-intel-confidence-fill"
        style={{
          width: `${Math.round(value * 100)}%`,
          backgroundColor: value > 0.7 ? '#ef4444' : value > 0.4 ? '#f59e0b' : '#3b82f6',
        }}
      />
    </div>
  );
}

function CorrelationCard({ corr, onClick }: { corr: CorrelationResult; onClick: () => void }) {
  const color = TYPE_COLORS[corr.type] || '#9ca3af';

  return (
    <div className="wv-intel-card" onClick={onClick}>
      <div className="wv-intel-card-header">
        <span className="wv-intel-type-badge" style={{ borderColor: color, color }}>
          {TYPE_LABELS[corr.type] || corr.type}
        </span>
        <span className="wv-intel-severity" style={{ color: SEVERITY_COLORS[corr.severity] }}>
          {'●'.repeat(corr.severity)}{'○'.repeat(5 - corr.severity)}
        </span>
      </div>
      <div className="wv-intel-title">{corr.title}</div>
      <div className="wv-intel-desc">{corr.description}</div>
      <div className="wv-intel-footer">
        <ConfidenceBar value={corr.confidence} />
        <span className="wv-intel-conf-label">{Math.round(corr.confidence * 100)}%</span>
        <div className="wv-intel-tags">
          {corr.tags.slice(0, 3).map(t => (
            <span key={t} className="wv-intel-tag">{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function FlyoverCard({ pred }: { pred: FlyoverPrediction }) {
  const isFuture = pred.closestApproachTime > Date.now();
  return (
    <div className="wv-intel-card wv-intel-flyover">
      <div className="wv-intel-card-header">
        <span className="wv-intel-type-badge" style={{ borderColor: '#3b82f6', color: '#3b82f6' }}>
          {isFuture ? 'UPCOMING PASS' : 'ACTIVE FLYOVER'}
        </span>
        {pred.imagingCapable && <span className="wv-intel-imaging-badge">📸 IMAGING</span>}
      </div>
      <div className="wv-intel-title">
        {pred.satelliteName} → {pred.aoiName}
      </div>
      <div className="wv-intel-flyover-grid">
        <span className="wv-intel-flyover-label">Operator</span>
        <span>{pred.operator}</span>
        <span className="wv-intel-flyover-label">Distance</span>
        <span>{pred.closestDistanceKm} km</span>
        <span className="wv-intel-flyover-label">Elevation</span>
        <span>{pred.elevation}°</span>
        <span className="wv-intel-flyover-label">Time</span>
        <span>{format(new Date(pred.closestApproachTime), 'HH:mm:ss')}</span>
        <span className="wv-intel-flyover-label">Direction</span>
        <span>{pred.direction === 'ascending' ? '↗ Ascending' : '↘ Descending'}</span>
      </div>
    </div>
  );
}

type TabType = 'correlations' | 'flyovers';

export default function IntelFeed({ visible }: { visible: boolean }) {
  const correlations = useWorldViewStore((s) => s.correlations);
  const flyovers = useWorldViewStore((s) => s.flyoverPredictions);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);
  const [activeTab, setActiveTab] = useState<TabType>('correlations');
  const [filterType, setFilterType] = useState<string>('all');

  const filteredCorrelations = useMemo(() => {
    if (filterType === 'all') return correlations;
    return correlations.filter(c => c.type === filterType);
  }, [correlations, filterType]);

  const handleCorrelationClick = (corr: CorrelationResult) => {
    selectEntity({
      id: corr.id,
      source: 'manual' as any,
      timestamp: corr.timestamp,
      lat: corr.location.lat,
      lon: corr.location.lon,
      entity_type: 'event',
      entity_subtype: corr.type,
      metadata: {
        headline: corr.title,
        description: corr.description,
        confidence: corr.confidence,
        severity: corr.severity,
        tags: corr.tags,
        involved: corr.involvedEntities,
        correlation_type: corr.type,
      },
    });
  };

  if (!visible) return null;

  return (
    <div className="wv-panel wv-intel-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">🔗</span> INTEL FEED
        </span>
        <span className="wv-intel-count">{correlations.length} correlations</span>
      </div>

      {/* Tab bar */}
      <div className="wv-intel-tabs">
        <button
          className={`wv-intel-tab ${activeTab === 'correlations' ? 'active' : ''}`}
          onClick={() => setActiveTab('correlations')}
        >
          Correlations ({correlations.length})
        </button>
        <button
          className={`wv-intel-tab ${activeTab === 'flyovers' ? 'active' : ''}`}
          onClick={() => setActiveTab('flyovers')}
        >
          Flyovers ({flyovers.length})
        </button>
      </div>

      <div className="wv-panel-body wv-intel-body">
        {activeTab === 'correlations' && (
          <>
            <div className="wv-intel-filter-row">
              <select
                className="wv-filter-select"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">All Types</option>
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            {filteredCorrelations.length === 0 ? (
              <div className="wv-intel-empty">No correlations detected</div>
            ) : (
              filteredCorrelations.map(c => (
                <CorrelationCard key={c.id} corr={c} onClick={() => handleCorrelationClick(c)} />
              ))
            )}
          </>
        )}
        {activeTab === 'flyovers' && (
          <>
            {flyovers.length === 0 ? (
              <div className="wv-intel-empty">No flyovers detected</div>
            ) : (
              flyovers.map(f => <FlyoverCard key={f.id} pred={f} />)
            )}
          </>
        )}
      </div>
    </div>
  );
}
