import { useEffect, useRef, useCallback, useState } from 'react';
import Globe from './components/Globe';
import LayerPanel from './components/LayerPanel';
import EntityPanel from './components/EntityPanel';
import Timeline from './components/Timeline';
import StatusBar from './components/StatusBar';
import BaseMapSwitcher from './components/BaseMapSwitcher';
import IntelFeed from './components/IntelFeed';
import ScenarioManager from './components/ScenarioManager';
import AOIManager from './components/AOIManager';
import Dashboard from './components/Dashboard';
import AlertSystem from './components/AlertSystem';
import SearchPanel from './components/SearchPanel';
import ExportTools from './components/ExportTools';
import { useWorldViewStore } from './store';
import { mockAircraft, animateAircraft } from './data/mockAircraft';
import { getSatellitePositions, SATELLITE_TLES } from './data/mockSatellites';
import { mockVessels, animateVessels } from './data/mockMaritime';
import { mockJammingCells, animateJamming } from './data/mockJamming';
import { mockEvents } from './data/mockEvents';
import { enhancedAirspaceZones } from './data/notamParser';
import { mockBlackouts } from './data/internetBlackouts';
import { militaryBases } from './data/militaryBases';
import { runCorrelationEngine } from './data/correlationEngine';
import { detectCurrentFlyovers, defaultAOIs } from './data/satelliteFlyover';
import { historicalData } from './data/historicalLoader';
import { tryFetchLive } from './data/openSkyClient';
import { fetchTLEs, propagateTLEs } from './data/celestrakClient';
import { useComputeWorker } from './workers/useComputeWorker';
import { announce } from './utils/accessibility';
import type { AircraftState } from './types';
import type { VesselState } from './data/mockMaritime';
import type { JammingCell } from './data/mockJamming';
import './styles/worldview.css';

function App() {
  const setAircraft = useWorldViewStore((s) => s.setAircraft);
  const setSatellites = useWorldViewStore((s) => s.setSatellites);
  const setVessels = useWorldViewStore((s) => s.setVessels);
  const setJammingCells = useWorldViewStore((s) => s.setJammingCells);
  const setGroundEvents = useWorldViewStore((s) => s.setGroundEvents);
  const setAirspaceZones = useWorldViewStore((s) => s.setAirspaceZones);
  const setBlackouts = useWorldViewStore((s) => s.setBlackouts);
  const setMilitaryBases = useWorldViewStore((s) => s.setMilitaryBases);
  const setCorrelations = useWorldViewStore((s) => s.setCorrelations);
  const setFlyoverPredictions = useWorldViewStore((s) => s.setFlyoverPredictions);
  const setLayerCount = useWorldViewStore((s) => s.setLayerCount);
  const setIsLoading = useWorldViewStore((s) => s.setIsLoading);
  const setLastUpdate = useWorldViewStore((s) => s.setLastUpdate);
  const setPlayback = useWorldViewStore((s) => s.setPlayback);
  const dataSource = useWorldViewStore((s) => s.dataSource);
  const playback = useWorldViewStore((s) => s.playback);
  const togglePlayback = useWorldViewStore((s) => s.togglePlayback);
  const setPlaybackRate = useWorldViewStore((s) => s.setPlaybackRate);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);

  // Panel visibility toggles
  const [showIntelFeed, setShowIntelFeed] = useState(false);
  const [showScenarios, setShowScenarios] = useState(false);
  const [showAOI, setShowAOI] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const closeAllPanels = () => {
    setShowIntelFeed(false); setShowScenarios(false); setShowAOI(false);
    setShowDashboard(false); setShowSearch(false); setShowExport(false);
  };

  const aircraftDataRef = useRef<AircraftState[]>([]);
  const vesselDataRef = useRef<VesselState[]>([]);
  const jammingDataRef = useRef<JammingCell[]>([]);
  const animFrameRef = useRef<number>(0);
  const lastTickRef = useRef<number>(Date.now());
  const correlationCounterRef = useRef(0);
  const isReplayingRef = useRef(false);
  const liveTLEsRef = useRef<any[]>([]);

  // WebWorker for offloading SGP4 and correlation computation
  const { postMessage: workerPost, onMessage: workerOn, isAvailable: workerAvailable } = useComputeWorker();

  // Listen for worker results
  useEffect(() => {
    workerOn('propagate_result', (data: any) => {
      if (data.positions) {
        setSatellites(data.positions);
      }
    });
    workerOn('correlate_result', (data: any) => {
      if (data.correlations) {
        setCorrelations(data.correlations);
        setLayerCount('correlations', data.correlations.length);
      }
    });
  }, [workerOn, setSatellites, setCorrelations, setLayerCount]);

  const updateCounts = useCallback((acList: AircraftState[]) => {
    let commercial = 0, military = 0, cargo = 0;
    for (const ac of acList) {
      if (ac.subtype === 'military') military++;
      else if (ac.subtype === 'cargo') cargo++;
      else commercial++;
    }
    setLayerCount('commercial-aviation', commercial);
    setLayerCount('military-aviation', military);
    setLayerCount('cargo-aviation', cargo);
  }, [setLayerCount]);

  // ─── Data initialization ───
  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setIsLoading(true);

      // Aircraft — live or mock
      if (dataSource === 'live') {
        const liveData = await tryFetchLive();
        if (!cancelled && liveData) {
          aircraftDataRef.current = liveData;
          const map = new Map<string, AircraftState>();
          liveData.forEach((ac) => map.set(ac.icao24, ac));
          setAircraft(map);
          updateCounts(liveData);
        }
      }
      if (dataSource === 'mock' || aircraftDataRef.current.length === 0) {
        aircraftDataRef.current = [...mockAircraft];
        const map = new Map<string, AircraftState>();
        mockAircraft.forEach((ac) => map.set(ac.icao24, ac));
        setAircraft(map);
        updateCounts(mockAircraft);
      }

      // Satellites — try live CelesTrak TLEs first, fallback to mock
      let sats;
      if (dataSource === 'live') {
        try {
          const tles = await fetchTLEs(300);
          if (!cancelled && tles.length > 0) {
            liveTLEsRef.current = tles;
            sats = propagateTLEs(tles);
            console.log(`[CelesTrak] Loaded ${tles.length} TLEs, propagated ${sats.length} satellites`);
          }
        } catch (err) {
          console.warn('[CelesTrak] Failed to fetch TLEs, using mock:', err);
        }
      }
      if (!sats || sats.length === 0) {
        sats = getSatellitePositions();
      }
      if (!cancelled) {
        setSatellites(sats);
        setLayerCount('satellites', sats.length);
      }

      // Maritime — mock
      vesselDataRef.current = [...mockVessels];
      if (!cancelled) {
        setVessels(mockVessels);
        setLayerCount('maritime', mockVessels.length);
      }

      // Jamming
      jammingDataRef.current = [...mockJammingCells];
      if (!cancelled) {
        setJammingCells(mockJammingCells);
        setLayerCount('gps-jamming', mockJammingCells.length);
      }

      // Ground events
      if (!cancelled) {
        setGroundEvents(mockEvents);
        setLayerCount('events', mockEvents.length);
      }

      // Airspace zones — now with polygon support from enhanced NOTAM parser
      if (!cancelled) {
        setAirspaceZones(enhancedAirspaceZones);
        setLayerCount('airspace', enhancedAirspaceZones.length);
      }

      // Military bases
      if (!cancelled) {
        setMilitaryBases(militaryBases);
        setLayerCount('military-bases', militaryBases.length);
      }

      // Internet blackouts
      if (!cancelled) {
        setBlackouts(mockBlackouts);
        setLayerCount('internet-blackouts', mockBlackouts.length);
      }

      // Satellite flyover detection
      if (!cancelled) {
        const flyovers = detectCurrentFlyovers(sats, defaultAOIs);
        setFlyoverPredictions(flyovers);
      }

      // Run initial correlation engine
      if (!cancelled) {
        const correlations = runCorrelationEngine({
          satellites: sats,
          aircraft: aircraftDataRef.current,
          vessels: mockVessels,
          groundEvents: mockEvents,
          jammingCells: mockJammingCells,
          blackouts: mockBlackouts,
          airspaceZones: enhancedAirspaceZones,
        });
        setCorrelations(correlations);
        setLayerCount('correlations', correlations.length);
      }

      // Start historical data recording
      if (!cancelled) {
        historicalData.startRecording(
          () => aircraftDataRef.current,
          () => vesselDataRef.current,
          () => useWorldViewStore.getState().satellites,
          () => useWorldViewStore.getState().groundEvents,
          2000,  // Record every 2s for smooth DVR replay
        );
      }

      if (!cancelled) {
        setIsLoading(false);
        setLastUpdate(Date.now());
        setPlayback({ currentTime: Date.now() });
      }
    };

    loadData();

    // Refresh live data periodically
    let interval: ReturnType<typeof setInterval> | null = null;
    if (dataSource === 'live') {
      interval = setInterval(loadData, 10000);
    }

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      historicalData.stopRecording();
    };
  }, [dataSource, setAircraft, setSatellites, setVessels, setJammingCells, setGroundEvents, setAirspaceZones, setBlackouts, setMilitaryBases, setCorrelations, setFlyoverPredictions, setIsLoading, setLastUpdate, setPlayback, setLayerCount, updateCounts]);

  // ─── DVR Replay: load historical state when scrubbing to past ───
  const loadHistoricalState = useCallback((targetTime: number) => {
    const state = historicalData.getStateAtTime(targetTime);
    if (state.aircraft) {
      const acMap = new Map<string, AircraftState>();
      state.aircraft.forEach((ac) => acMap.set(ac.icao24, ac));
      setAircraft(acMap);
      updateCounts(state.aircraft);
    }
    if (state.vessels) setVessels(state.vessels);
    // Re-propagate satellites to the historical time
    const sats = liveTLEsRef.current.length > 0
      ? propagateTLEs(liveTLEsRef.current, new Date(targetTime))
      : getSatellitePositions(new Date(targetTime));
    setSatellites(sats);
    setLayerCount('satellites', sats.length);
  }, [setAircraft, setVessels, setSatellites, setLayerCount, updateCounts]);

  // ─── Animation loop ───
  useEffect(() => {
    let satUpdateCounter = 0;
    let jammingUpdateCounter = 0;

    const animate = () => {
      const now = Date.now();
      const delta = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      const currentPlayback = useWorldViewStore.getState().playback;

      // Check if user is scrubbing to the past (DVR replay mode)
      const isReplaying = currentPlayback.currentTime < (now - 3000); // >3s behind = replay mode
      if (isReplaying !== isReplayingRef.current) {
        isReplayingRef.current = isReplaying;
      }

      if (isReplaying && !currentPlayback.isPlaying) {
        // DVR REPLAY: User paused and scrubbed — load historical snapshot
        loadHistoricalState(currentPlayback.currentTime);
        animFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      // LIVE mode: only animate when playing and delta is sane
      if (currentPlayback.isPlaying && delta > 0 && delta < 5) {
        const effectiveDelta = delta * currentPlayback.playbackRate;

        // If replaying forward (user hit play while in past), step through time
        if (isReplaying) {
          const newTime = currentPlayback.currentTime + effectiveDelta * 1000;
          loadHistoricalState(newTime);
          setPlayback({ currentTime: newTime });
          animFrameRef.current = requestAnimationFrame(animate);
          return;
        }

        // ── LIVE FORWARD ANIMATION ──

        // Animate aircraft (every frame)
        if (dataSource === 'mock') {
          aircraftDataRef.current = animateAircraft(aircraftDataRef.current, effectiveDelta);
        }
        const acMap = new Map<string, AircraftState>();
        aircraftDataRef.current.forEach((ac) => acMap.set(ac.icao24, ac));
        setAircraft(acMap);

        // Animate vessels (every frame)
        vesselDataRef.current = animateVessels(vesselDataRef.current, effectiveDelta);
        setVessels([...vesselDataRef.current]);

        // Update satellites (every ~30 frames for perf — SGP4 is expensive)
        satUpdateCounter++;
        if (satUpdateCounter >= 30) {
          satUpdateCounter = 0;
          // Use live TLEs if available, otherwise mock
          const tleSource = liveTLEsRef.current.length > 0
            ? liveTLEsRef.current.map(s => ({ name: s.name, operator: s.operator, country: s.country, purpose: s.purpose, tle1: s.tle1, tle2: s.tle2 }))
            : SATELLITE_TLES.map(s => ({ name: s.name, operator: s.operator, country: s.country, purpose: s.purpose, tle1: s.tle1, tle2: s.tle2 }));
          if (workerAvailable()) {
            workerPost({
              type: 'propagate',
              tles: tleSource,
              timestamp: now,
            });
          } else {
            if (liveTLEsRef.current.length > 0) {
              const sats = propagateTLEs(liveTLEsRef.current, new Date(now));
              setSatellites(sats);
            } else {
              const sats = getSatellitePositions(new Date(now));
              setSatellites(sats);
            }
          }
        }

        // Animate jamming intensity (every ~60 frames)
        jammingUpdateCounter++;
        if (jammingUpdateCounter >= 60) {
          jammingUpdateCounter = 0;
          jammingDataRef.current = animateJamming(jammingDataRef.current);
          setJammingCells([...jammingDataRef.current]);
        }

        // Re-run correlation engine periodically (every ~300 frames ≈ 5s)
        correlationCounterRef.current++;
        if (correlationCounterRef.current >= 300) {
          correlationCounterRef.current = 0;
          const state = useWorldViewStore.getState();
          if (workerAvailable()) {
            workerPost({
              type: 'correlate',
              satellites: state.satellites,
              aircraft: aircraftDataRef.current,
              vessels: vesselDataRef.current,
              groundEvents: state.groundEvents,
              jammingCells: jammingDataRef.current,
              blackouts: state.blackouts,
              airspaceZones: state.airspaceZones,
            });
          } else {
            const results = runCorrelationEngine({
              satellites: state.satellites,
              aircraft: aircraftDataRef.current,
              vessels: vesselDataRef.current,
              groundEvents: state.groundEvents,
              jammingCells: jammingDataRef.current,
              blackouts: state.blackouts,
              airspaceZones: state.airspaceZones as any,
            });
            setCorrelations(results);
            setLayerCount('correlations', results.length);
          }
        }

        // Advance timeline
        setPlayback({ currentTime: now, endTime: now });
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [dataSource, playback.isPlaying, playback.playbackRate, setAircraft, setVessels, setSatellites, setJammingCells, setCorrelations, setLayerCount, setPlayback, workerPost, workerAvailable, loadHistoricalState]);

  // ─── Keyboard shortcuts ───
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlayback();
          announce(playback.isPlaying ? 'Timeline paused' : 'Timeline playing');
          break;
        case 'Escape':
          selectEntity(null);
          closeAllPanels();
          announce('All panels closed');
          break;
        case 'i':
        case 'I':
          closeAllPanels();
          setShowIntelFeed(v => { announce(v ? 'Intel feed closed' : 'Intel feed opened'); return !v; });
          break;
        case 's':
        case 'S':
          if (!e.ctrlKey && !e.metaKey) {
            closeAllPanels();
            setShowScenarios(v => { announce(v ? 'Scenarios closed' : 'Scenarios opened'); return !v; });
          }
          break;
        case 'a':
        case 'A':
          closeAllPanels();
          setShowAOI(v => { announce(v ? 'AOI monitor closed' : 'AOI monitor opened'); return !v; });
          break;
        case 'd':
        case 'D':
          closeAllPanels();
          setShowDashboard(v => { announce(v ? 'Dashboard closed' : 'Dashboard opened'); return !v; });
          break;
        case '/':
          e.preventDefault();
          closeAllPanels();
          setShowSearch(v => { announce(v ? 'Search closed' : 'Search opened'); return !v; });
          break;
        case 'x':
        case 'X':
          closeAllPanels();
          setShowExport(v => { announce(v ? 'Export closed' : 'Export opened'); return !v; });
          break;
        case '+':
        case '=': {
          const rates = [1, 2, 5, 10, 60, 300, 900];
          const idx = rates.indexOf(playback.playbackRate);
          if (idx < rates.length - 1) setPlaybackRate(rates[idx + 1]);
          break;
        }
        case '-': {
          const rates = [1, 2, 5, 10, 60, 300, 900];
          const idx = rates.indexOf(playback.playbackRate);
          if (idx > 0) setPlaybackRate(rates[idx - 1]);
          break;
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [togglePlayback, selectEntity, setPlaybackRate, playback.playbackRate]);

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0a0e17', overflow: 'hidden' }} role="application" aria-label="WorldView OSINT Command Center">
      <a href="#worldview-globe" className="wv-skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('worldview-globe')?.focus(); }}>Skip to globe view</a>
      <Globe />
      <StatusBar />
      <LayerPanel />
      <EntityPanel />
      <Timeline />
      <BaseMapSwitcher />
      <IntelFeed visible={showIntelFeed} />
      <ScenarioManager visible={showScenarios} />
      <AOIManager visible={showAOI} />
      <Dashboard visible={showDashboard} />
      <SearchPanel visible={showSearch} onClose={() => setShowSearch(false)} />
      <ExportTools visible={showExport} onClose={() => setShowExport(false)} />
      <AlertSystem />

      {/* Panel toggle toolbar */}
      <div className="wv-panel-toolbar">
        <button
          className={`wv-toolbar-btn ${showDashboard ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowDashboard(v => !v); }}
          title="Dashboard (D)"
        >
          📊
        </button>
        <button
          className={`wv-toolbar-btn ${showIntelFeed ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowIntelFeed(v => !v); }}
          title="Intel Feed (I)"
        >
          🔗
        </button>
        <button
          className={`wv-toolbar-btn ${showAOI ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowAOI(v => !v); }}
          title="AOI Monitor (A)"
        >
          🎯
        </button>
        <button
          className={`wv-toolbar-btn ${showSearch ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowSearch(v => !v); }}
          title="Search (/)"
        >
          🔍
        </button>
        <button
          className={`wv-toolbar-btn ${showExport ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowExport(v => !v); }}
          title="Export (X)"
        >
          📤
        </button>
        <button
          className={`wv-toolbar-btn ${showScenarios ? 'active' : ''}`}
          onClick={() => { closeAllPanels(); setShowScenarios(v => !v); }}
          title="Scenarios (S)"
        >
          💾
        </button>
      </div>

      <div className="wv-shortcut-hint">
        <kbd>Space</kbd> Play &nbsp;
        <kbd>+</kbd><kbd>-</kbd> Speed &nbsp;
        <kbd>D</kbd> Dash &nbsp;
        <kbd>I</kbd> Intel &nbsp;
        <kbd>A</kbd> AOI &nbsp;
        <kbd>/</kbd> Search &nbsp;
        <kbd>X</kbd> Export &nbsp;
        <kbd>S</kbd> Save &nbsp;
        <kbd>Esc</kbd> Close
      </div>
    </div>
  );
}

export default App;
