import { useWorldViewStore } from '../store';

export default function LayerPanel() {
  const layers = useWorldViewStore((s) => s.layers);
  const toggleLayer = useWorldViewStore((s) => s.toggleLayer);
  const layerPanelOpen = useWorldViewStore((s) => s.layerPanelOpen);
  const setLayerPanelOpen = useWorldViewStore((s) => s.setLayerPanelOpen);

  return (
    <div className="wv-panel wv-layer-panel">
      <div className="wv-panel-header" onClick={() => setLayerPanelOpen(!layerPanelOpen)}>
        <span className="wv-panel-title">
          <span className="wv-icon">◉</span> LAYERS
        </span>
        <span className="wv-toggle">{layerPanelOpen ? '▾' : '▸'}</span>
      </div>
      {layerPanelOpen && (
        <div className="wv-panel-body">
          {layers.map((layer) => (
            <div
              key={layer.id}
              className={`wv-layer-row ${layer.visible ? 'active' : ''}`}
              onClick={() => toggleLayer(layer.id)}
            >
              <div className="wv-layer-toggle">
                <div
                  className={`wv-layer-dot ${layer.visible ? 'on' : 'off'}`}
                  style={{ backgroundColor: layer.visible ? layer.color : 'transparent', borderColor: layer.color }}
                />
              </div>
              <span className="wv-layer-icon">{layer.icon}</span>
              <span className="wv-layer-name">{layer.name}</span>
              <span className="wv-layer-count">{layer.count > 0 ? layer.count.toLocaleString() : '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
