import { useState } from 'react';
import { useWorldViewStore } from '../store';

const BASE_MAPS = [
  { id: 'stadia-dark', name: 'Dark (Stadia)', description: 'OSINT dark theme', icon: '🌑' },
  { id: 'bing-aerial', name: 'Satellite (Bing)', description: 'Aerial imagery', icon: '🛰' },
  { id: 'bing-aerial-labels', name: 'Satellite + Labels', description: 'Aerial with roads/cities', icon: '🏷' },
  { id: 'bing-road', name: 'Road Map (Bing)', description: 'Street-level detail', icon: '🗺' },
  { id: 'google-2d', name: 'Google Maps', description: 'Google Maps 2D', icon: '📍' },
];

export default function BaseMapSwitcher() {
  const [open, setOpen] = useState(false);
  const activeBaseMap = useWorldViewStore((s) => s.activeBaseMap);
  const setActiveBaseMap = useWorldViewStore((s) => s.setActiveBaseMap);

  const activeMap = BASE_MAPS.find((m) => m.id === activeBaseMap) ?? BASE_MAPS[0];

  return (
    <div className="wv-basemap-switcher">
      <button
        className="wv-basemap-btn"
        onClick={() => setOpen(!open)}
        title="Switch base map"
      >
        <span className="wv-basemap-icon">{activeMap.icon}</span>
        <span className="wv-basemap-label">{activeMap.name}</span>
        <span className="wv-basemap-arrow">{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div className="wv-basemap-dropdown">
          {BASE_MAPS.map((map) => (
            <button
              key={map.id}
              className={`wv-basemap-option ${map.id === activeBaseMap ? 'active' : ''}`}
              onClick={() => {
                setActiveBaseMap(map.id);
                setOpen(false);
              }}
            >
              <span className="wv-basemap-opt-icon">{map.icon}</span>
              <div className="wv-basemap-opt-text">
                <span className="wv-basemap-opt-name">{map.name}</span>
                <span className="wv-basemap-opt-desc">{map.description}</span>
              </div>
              {map.id === activeBaseMap && <span className="wv-basemap-check">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
