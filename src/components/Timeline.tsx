import { useState, useMemo, useCallback } from 'react';
import { useWorldViewStore } from '../store';
import { format } from 'date-fns';

const PLAYBACK_RATES = [1, 2, 5, 10, 60, 300, 900];

export default function Timeline() {
  const playback = useWorldViewStore((s) => s.playback);
  const togglePlayback = useWorldViewStore((s) => s.togglePlayback);
  const setPlayback = useWorldViewStore((s) => s.setPlayback);
  const setPlaybackRate = useWorldViewStore((s) => s.setPlaybackRate);
  const lastUpdate = useWorldViewStore((s) => s.lastUpdate);
  const dataSource = useWorldViewStore((s) => s.dataSource);
  const setDataSource = useWorldViewStore((s) => s.setDataSource);
  const aircraft = useWorldViewStore((s) => s.aircraft);
  const satellites = useWorldViewStore((s) => s.satellites);
  const vessels = useWorldViewStore((s) => s.vessels);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const correlations = useWorldViewStore((s) => s.correlations);
  const militaryBases = useWorldViewStore((s) => s.militaryBases);

  const [eventFilter, setEventFilter] = useState<string>('all');
  const [showEventMarkers, setShowEventMarkers] = useState(true);

  const progress = playback.endTime > playback.startTime
    ? Math.min(100, Math.max(0, ((playback.currentTime - playback.startTime) / (playback.endTime - playback.startTime)) * 100))
    : 0;

  // Detect if we're in replay mode (currentTime significantly behind real time)
  const isReplaying = playback.currentTime < (Date.now() - 3000);

  const handleScrub = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const time = playback.startTime + pct * (playback.endTime - playback.startTime);
    // Pause and jump to the scrubbed time (enables DVR replay)
    setPlayback({ currentTime: time, isPlaying: false });
  }, [playback.startTime, playback.endTime, setPlayback]);

  // Jump back to live
  const jumpToLive = useCallback(() => {
    const now = Date.now();
    setPlayback({ currentTime: now, endTime: now, isPlaying: true });
  }, [setPlayback]);

  const formatRate = (rate: number) => {
    if (rate >= 60) return `${rate / 60}m/s`;
    return `${rate}x`;
  };

  // Compute event markers on timeline track
  const eventMarkers = useMemo(() => {
    if (!showEventMarkers) return [];
    const range = playback.endTime - playback.startTime;
    if (range <= 0) return [];

    const filtered = eventFilter === 'all'
      ? groundEvents
      : groundEvents.filter(e => e.type === eventFilter);

    return filtered.map(evt => {
      const pct = ((evt.timestamp - playback.startTime) / range) * 100;
      if (pct < 0 || pct > 100) return null;
      const typeColors: Record<string, string> = {
        strike: '#ef4444', clash: '#f97316', explosion: '#dc2626',
        military_movement: '#f59e0b', naval_incident: '#06b6d4',
        protest: '#a855f7', cyber: '#10b981', humanitarian: '#3b82f6',
      };
      return {
        id: evt.id,
        pct,
        color: typeColors[evt.type] || '#9ca3af',
        title: `${evt.type}: ${evt.headline}`,
        severity: evt.severity,
      };
    }).filter(Boolean) as { id: string; pct: number; color: string; title: string; severity: number }[];
  }, [groundEvents, playback.startTime, playback.endTime, eventFilter, showEventMarkers]);

  const eventTypes = ['all', 'strike', 'clash', 'explosion', 'military_movement', 'naval_incident', 'protest', 'cyber', 'humanitarian'];

  return (
    <div className="wv-timeline">
      {/* Controls row */}
      <div className="wv-timeline-controls">
        <button className="wv-timeline-btn" onClick={togglePlayback} title={playback.isPlaying ? 'Pause' : 'Play'}>
          {playback.isPlaying ? '⏸' : '▶'}
        </button>

        {/* Jump to live button (shown when in replay mode) */}
        {isReplaying && (
          <button className="wv-timeline-btn wv-live-btn" onClick={jumpToLive} title="Jump to live">
            ⏩ LIVE
          </button>
        )}

        <div className="wv-timeline-rates">
          {PLAYBACK_RATES.map((rate) => (
            <button
              key={rate}
              className={`wv-rate-btn ${playback.playbackRate === rate ? 'active' : ''}`}
              onClick={() => setPlaybackRate(rate)}
            >
              {formatRate(rate)}
            </button>
          ))}
        </div>

        {/* Data source toggle */}
        <button
          className={`wv-filter-chip ${dataSource === 'live' ? 'active' : ''}`}
          onClick={() => setDataSource(dataSource === 'live' ? 'mock' : 'live')}
          title={dataSource === 'live' ? 'Switch to mock data' : 'Switch to live data (OpenSky)'}
          style={{ marginLeft: '4px' }}
        >
          {dataSource === 'live' ? '🟢 LIVE' : '🟡 MOCK'}
        </button>

        {/* Event filter chips */}
        <div className="wv-timeline-filter-bar">
          <button
            className={`wv-filter-chip ${showEventMarkers ? 'active' : ''}`}
            onClick={() => setShowEventMarkers(!showEventMarkers)}
            title="Toggle event markers on timeline"
          >
            📍
          </button>
          {showEventMarkers && (
            <select
              className="wv-filter-select"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
            >
              {eventTypes.map(t => (
                <option key={t} value={t}>
                  {t === 'all' ? 'All Events' : t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Replay indicator */}
      {isReplaying && (
        <div className="wv-replay-indicator">
          ◀ DVR REPLAY — Click the timeline to scrub, press Play to step forward, or hit ⏩ LIVE to return
        </div>
      )}

      {/* Scrub track with event markers */}
      <div className="wv-timeline-track" onClick={handleScrub} title="Click to scrub — pauses and enters DVR replay mode">
        <div className="wv-timeline-progress" style={{ width: `${progress}%` }} />
        {eventMarkers.map(m => (
          <div
            key={m.id}
            className="wv-timeline-event-marker"
            style={{
              left: `${m.pct}%`,
              backgroundColor: m.color,
              height: `${4 + m.severity * 2}px`,
            }}
            title={m.title}
          />
        ))}
        <div className="wv-timeline-cursor" style={{ left: `${progress}%` }} />
      </div>

      {/* Info row */}
      <div className="wv-timeline-info">
        <div className="wv-timeline-time">
          <span className="wv-time-label">{isReplaying ? 'REPLAY' : 'TIME'}</span>
          <span className="wv-time-value" style={isReplaying ? { color: '#f59e0b' } : undefined}>
            {format(new Date(playback.currentTime), 'yyyy-MM-dd HH:mm:ss')} UTC
          </span>
        </div>
        <div className="wv-timeline-stats">
          <span className="wv-stat">
            <span className="wv-stat-dot" style={{ backgroundColor: dataSource === 'live' ? '#10b981' : '#f59e0b' }} />
            {dataSource === 'live' ? 'LIVE' : 'MOCK'}
          </span>
          <span className="wv-stat" title="Aircraft tracked">✈ {aircraft.size}</span>
          <span className="wv-stat" title="Satellites tracked">🛰 {satellites.length}</span>
          <span className="wv-stat" title="Vessels tracked">🚢 {vessels.length}</span>
          <span className="wv-stat" title="Events">💥 {groundEvents.length}</span>
          <span className="wv-stat" title="Military bases">🏴 {militaryBases.length}</span>
          {correlations.length > 0 && (
            <span className="wv-stat wv-stat-corr" title={`${correlations.length} intel correlations`}>
              🔗 {correlations.length}
            </span>
          )}
          {lastUpdate && (
            <span className="wv-stat wv-stat-dim">
              {format(new Date(lastUpdate), 'HH:mm:ss')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
