// Canvas-rendered entity icons for CesiumJS billboards
// Generates small rotatable icons as data URIs for aircraft, vessels, satellites

const ICON_CACHE = new Map<string, string>();

function getOrCreate(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): string {
  if (ICON_CACHE.has(key)) return ICON_CACHE.get(key)!;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const dataUrl = canvas.toDataURL();
  ICON_CACHE.set(key, dataUrl);
  return dataUrl;
}

// ─── Aircraft Icon (top-down airplane silhouette) ───
export function createAircraftIcon(color: string, size = 32): string {
  return getOrCreate(`ac-${color}-${size}`, size, (ctx, s) => {
    const cx = s / 2, cy = s / 2;
    ctx.save();
    ctx.translate(cx, cy);

    // Fuselage
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.42);    // nose
    ctx.lineTo(s * 0.06, -s * 0.15);
    ctx.lineTo(s * 0.06, s * 0.30);
    ctx.lineTo(0, s * 0.38);     // tail
    ctx.lineTo(-s * 0.06, s * 0.30);
    ctx.lineTo(-s * 0.06, -s * 0.15);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.05);
    ctx.lineTo(-s * 0.06, -s * 0.08);
    ctx.lineTo(s * 0.06, -s * 0.08);
    ctx.lineTo(s * 0.42, s * 0.05);
    ctx.lineTo(s * 0.06, s * 0.02);
    ctx.lineTo(-s * 0.06, s * 0.02);
    ctx.closePath();
    ctx.fill();

    // Tail fins
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, s * 0.32);
    ctx.lineTo(-s * 0.04, s * 0.22);
    ctx.lineTo(s * 0.04, s * 0.22);
    ctx.lineTo(s * 0.18, s * 0.32);
    ctx.lineTo(s * 0.04, s * 0.28);
    ctx.lineTo(-s * 0.04, s * 0.28);
    ctx.closePath();
    ctx.fill();

    // Outline
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  });
}

// ─── Vessel Icon (top-down ship silhouette) ───
export function createVesselIcon(color: string, size = 28): string {
  return getOrCreate(`vessel-${color}-${size}`, size, (ctx, s) => {
    const cx = s / 2, cy = s / 2;
    ctx.save();
    ctx.translate(cx, cy);

    ctx.fillStyle = color;
    ctx.beginPath();
    // Ship hull — pointed bow, flat stern
    ctx.moveTo(0, -s * 0.40);         // bow point
    ctx.lineTo(s * 0.14, -s * 0.15);   // starboard bow
    ctx.lineTo(s * 0.16, s * 0.25);    // starboard side
    ctx.lineTo(s * 0.12, s * 0.35);    // starboard stern
    ctx.lineTo(-s * 0.12, s * 0.35);   // port stern
    ctx.lineTo(-s * 0.16, s * 0.25);   // port side
    ctx.lineTo(-s * 0.14, -s * 0.15);  // port bow
    ctx.closePath();
    ctx.fill();

    // Superstructure
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(-s * 0.08, s * 0.0, s * 0.16, s * 0.12);

    // Outline
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  });
}

// ─── Satellite Icon (diamond with solar panels) ───
export function createSatelliteIcon(color: string, size = 24): string {
  return getOrCreate(`sat-${color}-${size}`, size, (ctx, s) => {
    const cx = s / 2, cy = s / 2;
    ctx.save();
    ctx.translate(cx, cy);

    // Body (diamond)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.18);
    ctx.lineTo(s * 0.12, 0);
    ctx.lineTo(0, s * 0.18);
    ctx.lineTo(-s * 0.12, 0);
    ctx.closePath();
    ctx.fill();

    // Solar panels
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-s * 0.45, -s * 0.10, s * 0.28, s * 0.20);  // left panel
    ctx.fillRect(s * 0.17, -s * 0.10, s * 0.28, s * 0.20);   // right panel
    ctx.globalAlpha = 1.0;

    // Panel lines
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-s * 0.45, -s * 0.10, s * 0.28, s * 0.20);
    ctx.strokeRect(s * 0.17, -s * 0.10, s * 0.28, s * 0.20);

    ctx.restore();
  });
}
