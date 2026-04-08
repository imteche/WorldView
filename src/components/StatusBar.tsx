import { useWorldViewStore } from '../store';

export default function StatusBar() {
  const isLoading = useWorldViewStore((s) => s.isLoading);
  const dataSource = useWorldViewStore((s) => s.dataSource);
  const setDataSource = useWorldViewStore((s) => s.setDataSource);

  return (
    <div className="wv-statusbar">
      <div className="wv-statusbar-left">
        <span className="wv-logo">◈ WORLDVIEW</span>
        <span className="wv-version">v1.0.0</span>
        {isLoading && <span className="wv-loading">● SYNCING</span>}
      </div>
      <div className="wv-statusbar-right">
        <button
          className={`wv-source-btn ${dataSource === 'live' ? 'live' : ''}`}
          onClick={() => setDataSource(dataSource === 'live' ? 'mock' : 'live')}
          title={dataSource === 'live' ? 'Switch to mock data' : 'Switch to live OpenSky data'}
        >
          {dataSource === 'live' ? '● LIVE' : '◌ MOCK'}
        </button>
      </div>
    </div>
  );
}
