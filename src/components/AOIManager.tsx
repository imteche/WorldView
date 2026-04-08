import { useState, useMemo } from 'react';
import { useWorldViewStore } from '../store';
import { defaultAOIs, detectCurrentFlyovers, predictFlyovers } from '../data/satelliteFlyover';
import type { AreaOfInterest, FlyoverPrediction } from '../data/satelliteFlyover';
import { format } from 'date-fns';

const PRIORITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#f59e0b',
  low: '#3b82f6',
};

function AOICard({
  aoi,
  currentFlyovers,
  isSelected,
  onClick,
}: {
  aoi: AreaOfInterest;
  currentFlyovers: FlyoverPrediction[];
  isSelected: boolean;
  onClick: () => void;
}) {
  const activeFlyovers = currentFlyovers.filter(f => f.aoiId === aoi.id);
  const priorityColor = PRIORITY_COLORS[aoi.priority];

  return (
    <div
      className={`wv-aoi-card ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
    >
      <div className="wv-aoi-card-header">
        <span className="wv-aoi-name">{aoi.name}</span>
        <span className="wv-aoi-priority" style={{ color: priorityColor, borderColor: priorityColor }}>
          {aoi.priority.toUpperCase()}
        </span>
      </div>
      <div className="wv-aoi-coords">
        {aoi.latitude.toFixed(2)}°, {aoi.longitude.toFixed(2)}° — r={aoi.radiusKm}km
      </div>
      {activeFlyovers.length > 0 && (
        <div className="wv-aoi-flyovers-active">
          <span className="wv-aoi-flyover-alert">
            🛰 {activeFlyovers.length} satellite{activeFlyovers.length > 1 ? 's' : ''} overhead
          </span>
          {activeFlyovers.map(f => (
            <div key={f.id} className="wv-aoi-flyover-line">
              <span>{f.satelliteName}</span>
              <span className="wv-aoi-flyover-dist">{f.closestDistanceKm}km</span>
              {f.imagingCapable && <span className="wv-aoi-imaging">📸</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FlyoverSchedule({ predictions }: { predictions: FlyoverPrediction[] }) {
  if (predictions.length === 0) {
    return <div className="wv-aoi-schedule-empty">No upcoming passes predicted</div>;
  }

  return (
    <div className="wv-aoi-schedule">
      <div className="wv-aoi-schedule-header">
        <span>SATELLITE</span>
        <span>AOI</span>
        <span>TIME</span>
        <span>DIST</span>
      </div>
      {predictions.slice(0, 20).map(p => {
        const timeStr = p.closestApproachTime > Date.now()
          ? format(new Date(p.closestApproachTime), 'HH:mm')
          : 'NOW';
        return (
          <div key={p.id} className="wv-aoi-schedule-row">
            <span className="wv-aoi-sched-sat">
              {p.satelliteName}
              {p.imagingCapable && ' 📸'}
            </span>
            <span className="wv-aoi-sched-aoi">{p.aoiName}</span>
            <span className={`wv-aoi-sched-time ${timeStr === 'NOW' ? 'active' : ''}`}>
              {timeStr}
            </span>
            <span className="wv-aoi-sched-dist">{p.closestDistanceKm}km</span>
          </div>
        );
      })}
    </div>
  );
}

export default function AOIManager({ visible }: { visible: boolean }) {
  const satellites = useWorldViewStore((s) => s.satellites);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);
  const [selectedAOI, setSelectedAOI] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'aois' | 'schedule'>('aois');

  const currentFlyovers = useMemo(() => {
    return detectCurrentFlyovers(satellites, defaultAOIs);
  }, [satellites]);

  const upcomingPasses = useMemo(() => {
    // Only compute when schedule tab is active (expensive)
    if (activeTab !== 'schedule') return [];
    return predictFlyovers(satellites, defaultAOIs, 6, 5);
  }, [satellites, activeTab]);

  const handleAOIClick = (aoi: AreaOfInterest) => {
    setSelectedAOI(aoi.id === selectedAOI ? null : aoi.id);
    // Fly to AOI on globe
    selectEntity({
      id: aoi.id,
      source: 'manual' as any,
      timestamp: Date.now(),
      lat: aoi.latitude,
      lon: aoi.longitude,
      entity_type: 'zone',
      entity_subtype: aoi.priority,
      metadata: {
        name: aoi.name,
        priority: aoi.priority,
        radiusKm: aoi.radiusKm,
        flyovers_overhead: currentFlyovers.filter(f => f.aoiId === aoi.id).length,
      },
    });
  };

  if (!visible) return null;

  return (
    <div className="wv-panel wv-aoi-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">🎯</span> AOI MONITOR
        </span>
        <span className="wv-intel-count">
          {currentFlyovers.length} active flyovers
        </span>
      </div>

      {/* Tabs */}
      <div className="wv-intel-tabs">
        <button
          className={`wv-intel-tab ${activeTab === 'aois' ? 'active' : ''}`}
          onClick={() => setActiveTab('aois')}
        >
          Areas ({defaultAOIs.length})
        </button>
        <button
          className={`wv-intel-tab ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => setActiveTab('schedule')}
        >
          Pass Schedule
        </button>
      </div>

      <div className="wv-panel-body wv-aoi-body">
        {activeTab === 'aois' && (
          defaultAOIs.map(aoi => (
            <AOICard
              key={aoi.id}
              aoi={aoi}
              currentFlyovers={currentFlyovers}
              isSelected={selectedAOI === aoi.id}
              onClick={() => handleAOIClick(aoi)}
            />
          ))
        )}
        {activeTab === 'schedule' && (
          <FlyoverSchedule predictions={[...currentFlyovers, ...upcomingPasses]} />
        )}
      </div>
    </div>
  );
}
