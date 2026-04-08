import { useState, useEffect, useCallback } from 'react';
import { useWorldViewStore } from '../store';
import {
  saveScenario, loadScenario, listScenarios, deleteScenario,
  createQuickSnapshot, exportScenarioAsJSON, importScenarioFromJSON,
  type SavedScenario,
} from '../data/scenarioPersistence';
import { format } from 'date-fns';

export default function ScenarioManager({ visible }: { visible: boolean }) {
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [saveName, setSaveName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'list' | 'save'>('list');

  const store = useWorldViewStore;

  // Load scenario list
  const refreshList = useCallback(async () => {
    try {
      const list = await listScenarios();
      setScenarios(list);
    } catch (err) {
      console.warn('Failed to list scenarios:', err);
    }
  }, []);

  useEffect(() => {
    if (visible) refreshList();
  }, [visible, refreshList]);

  const handleSave = async () => {
    if (!saveName.trim()) return;
    setIsLoading(true);
    try {
      const state = store.getState();
      const scenario = createQuickSnapshot(
        saveName.trim(),
        {
          aircraft: Array.from(state.aircraft.values()),
          vessels: state.vessels,
          satellites: state.satellites,
          groundEvents: state.groundEvents,
          jammingCells: state.jammingCells,
          airspaceZones: state.airspaceZones,
          blackouts: state.blackouts,
          militaryBases: state.militaryBases,
          correlations: state.correlations,
        },
        {
          cameraPosition: { lon: 25, lat: 35, height: 12000000 },
          cameraHeading: 0,
          cameraPitch: -90,
          activeBaseMap: state.activeBaseMap,
          visibleLayers: state.layers.filter(l => l.visible).map(l => l.id),
          playbackTime: state.playback.currentTime,
          playbackRate: state.playback.playbackRate,
        },
      );
      await saveScenario(scenario);
      setSaveName('');
      setMode('list');
      setMessage('Scenario saved');
      setTimeout(() => setMessage(''), 3000);
      await refreshList();
    } catch (err) {
      setMessage('Failed to save');
    }
    setIsLoading(false);
  };

  const handleLoad = async (id: string) => {
    setIsLoading(true);
    try {
      const scenario = await loadScenario(id);
      if (!scenario) { setMessage('Scenario not found'); return; }

      const state = store.getState();

      // Restore aircraft
      const acMap = new Map();
      scenario.state.aircraft.forEach((ac: any) => acMap.set(ac.icao24, ac));
      state.setAircraft(acMap);
      state.setVessels(scenario.state.vessels);
      state.setSatellites(scenario.state.satellites);
      state.setGroundEvents(scenario.state.groundEvents);
      state.setJammingCells(scenario.state.jammingCells);
      state.setAirspaceZones(scenario.state.airspaceZones);
      state.setBlackouts(scenario.state.blackouts || []);
      state.setMilitaryBases(scenario.state.militaryBases || []);
      state.setCorrelations(scenario.state.correlations || []);

      // Restore view
      state.setActiveBaseMap(scenario.view.activeBaseMap);
      state.setPlayback({
        currentTime: scenario.view.playbackTime,
        playbackRate: scenario.view.playbackRate,
      });

      // Restore layer visibility
      for (const layer of state.layers) {
        const shouldBeVisible = scenario.view.visibleLayers.includes(layer.id);
        if (layer.visible !== shouldBeVisible) {
          state.toggleLayer(layer.id);
        }
      }

      setMessage(`Loaded: ${scenario.name}`);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('Failed to load');
    }
    setIsLoading(false);
  };

  const handleDelete = async (id: string) => {
    await deleteScenario(id);
    await refreshList();
    setMessage('Deleted');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleExport = async (id: string) => {
    const scenario = await loadScenario(id);
    if (!scenario) return;
    const json = exportScenarioAsJSON(scenario);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worldview-${scenario.name.replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const scenario = importScenarioFromJSON(text);
      if (scenario) {
        await saveScenario(scenario);
        await refreshList();
        setMessage('Imported successfully');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Invalid scenario file');
      }
    };
    input.click();
  };

  if (!visible) return null;

  return (
    <div className="wv-panel wv-scenario-panel">
      <div className="wv-panel-header">
        <span className="wv-panel-title">
          <span className="wv-icon">💾</span> SCENARIOS
        </span>
        <span className="wv-scenario-count">{scenarios.length} saved</span>
      </div>

      {/* Actions bar */}
      <div className="wv-scenario-actions">
        <button
          className={`wv-scenario-action-btn ${mode === 'save' ? 'active' : ''}`}
          onClick={() => setMode(mode === 'save' ? 'list' : 'save')}
        >
          {mode === 'save' ? '✕ Cancel' : '💾 Save Current'}
        </button>
        <button className="wv-scenario-action-btn" onClick={handleImport}>
          📥 Import
        </button>
      </div>

      {message && <div className="wv-scenario-message">{message}</div>}

      <div className="wv-panel-body wv-scenario-body">
        {/* Save form */}
        {mode === 'save' && (
          <div className="wv-scenario-save-form">
            <input
              type="text"
              className="wv-scenario-input"
              placeholder="Scenario name..."
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              maxLength={64}
              autoFocus
            />
            <button
              className="wv-scenario-save-btn"
              onClick={handleSave}
              disabled={!saveName.trim() || isLoading}
            >
              {isLoading ? '...' : 'Save'}
            </button>
          </div>
        )}

        {/* Scenario list */}
        {scenarios.length === 0 ? (
          <div className="wv-scenario-empty">
            No saved scenarios. Save the current state to create one.
          </div>
        ) : (
          scenarios.map(s => (
            <div key={s.id} className="wv-scenario-card">
              <div className="wv-scenario-card-header">
                <span className="wv-scenario-name">{s.name}</span>
                <span className="wv-scenario-date">
                  {format(new Date(s.createdAt), 'MMM d, HH:mm')}
                </span>
              </div>
              <div className="wv-scenario-card-meta">
                {s.tags.map(t => (
                  <span key={t} className="wv-intel-tag">{t}</span>
                ))}
              </div>
              <div className="wv-scenario-card-actions">
                <button className="wv-scenario-btn" onClick={() => handleLoad(s.id)}>
                  ▶ Load
                </button>
                <button className="wv-scenario-btn" onClick={() => handleExport(s.id)}>
                  📤 Export
                </button>
                <button className="wv-scenario-btn wv-scenario-btn-danger" onClick={() => handleDelete(s.id)}>
                  🗑
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
