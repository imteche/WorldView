import { useState, useEffect, useCallback, useRef } from 'react';
import { useWorldViewStore } from '../store';

interface Alert {
  id: string;
  title: string;
  description: string;
  severity: 1 | 2 | 3 | 4 | 5;
  timestamp: number;
  type: string;
  dismissed: boolean;
  location?: { lat: number; lon: number };
}

const SEVERITY_COLORS = ['', '#9ca3af', '#f59e0b', '#f97316', '#ef4444', '#dc2626'];
const ALERT_SOUND_THRESHOLD = 4; // severity >= 4 gets visual flash

export default function AlertSystem() {
  const correlations = useWorldViewStore((s) => s.correlations);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [showAlerts, setShowAlerts] = useState(true);
  const prevCorrelationIds = useRef(new Set<string>());

  // Generate alerts from new correlations
  useEffect(() => {
    const currentIds = new Set(correlations.map(c => c.id));
    const newCorrelations = correlations.filter(c => !prevCorrelationIds.current.has(c.id));
    prevCorrelationIds.current = currentIds;

    if (newCorrelations.length === 0) return;

    const newAlerts: Alert[] = newCorrelations
      .filter(c => c.severity >= 3 && c.confidence > 0.4)
      .map(c => ({
        id: `alert-${c.id}-${Date.now()}`,
        title: c.title,
        description: c.description,
        severity: c.severity as 1 | 2 | 3 | 4 | 5,
        timestamp: Date.now(),
        type: c.type,
        dismissed: false,
        location: c.location,
      }));

    if (newAlerts.length > 0) {
      setAlerts(prev => [...newAlerts, ...prev].slice(0, 20));
    }
  }, [correlations]);

  // Also generate alerts from high-severity events
  useEffect(() => {
    const highSevEvents = groundEvents.filter(e => e.severity >= 4);
    // Only alert on first load, not continuously
    if (alerts.length === 0 && highSevEvents.length > 0) {
      const eventAlerts: Alert[] = highSevEvents.slice(0, 5).map(e => ({
        id: `alert-evt-${e.id}`,
        title: `${e.type.replace(/_/g, ' ').toUpperCase()}: ${e.country}`,
        description: e.headline,
        severity: e.severity as 1 | 2 | 3 | 4 | 5,
        timestamp: e.timestamp,
        type: e.type,
        dismissed: false,
        location: { lat: e.latitude, lon: e.longitude },
      }));
      setAlerts(eventAlerts);
    }
  }, [groundEvents]); // eslint-disable-line react-hooks/exhaustive-deps

  const dismissAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, dismissed: true } : a));
  }, []);

  const dismissAll = useCallback(() => {
    setAlerts(prev => prev.map(a => ({ ...a, dismissed: true })));
  }, []);

  const handleAlertClick = useCallback((alert: Alert) => {
    if (alert.location) {
      selectEntity({
        id: alert.id,
        source: 'manual' as any,
        timestamp: alert.timestamp,
        lat: alert.location.lat,
        lon: alert.location.lon,
        entity_type: 'event',
        entity_subtype: alert.type,
        metadata: {
          headline: alert.title,
          description: alert.description,
          severity: alert.severity,
        },
      });
    }
    dismissAlert(alert.id);
  }, [selectEntity, dismissAlert]);

  const activeAlerts = alerts.filter(a => !a.dismissed);

  if (activeAlerts.length === 0) return null;

  return (
    <div className="wv-alert-container">
      <div className="wv-alert-header">
        <span className="wv-alert-header-title">
          <span className="wv-alert-pulse" />
          {activeAlerts.length} ALERT{activeAlerts.length > 1 ? 'S' : ''}
        </span>
        <div className="wv-alert-header-actions">
          <button className="wv-alert-toggle" onClick={() => setShowAlerts(!showAlerts)}>
            {showAlerts ? '▾' : '▸'}
          </button>
          <button className="wv-alert-dismiss-all" onClick={dismissAll}>
            Clear All
          </button>
        </div>
      </div>

      {showAlerts && (
        <div className="wv-alert-list">
          {activeAlerts.slice(0, 5).map(alert => (
            <div
              key={alert.id}
              className={`wv-alert-item ${alert.severity >= ALERT_SOUND_THRESHOLD ? 'critical' : ''}`}
              onClick={() => handleAlertClick(alert)}
            >
              <div className="wv-alert-severity-bar" style={{ backgroundColor: SEVERITY_COLORS[alert.severity] }} />
              <div className="wv-alert-content">
                <div className="wv-alert-title">{alert.title}</div>
                <div className="wv-alert-desc">{alert.description}</div>
              </div>
              <button
                className="wv-alert-dismiss"
                onClick={(e) => { e.stopPropagation(); dismissAlert(alert.id); }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
