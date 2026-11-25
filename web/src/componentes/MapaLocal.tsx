import { useEffect, useRef } from 'react';
import L from 'leaflet';

const CENTRO_PADRAO: [number, number] = [-3.6936, -40.3547]; // Sobral-CE

/**
 * Mapa simples (OpenStreetMap) com o ponto do local e o círculo do raio.
 * Clicar no mapa escolhe a coordenada. Serve só para conferir visualmente:
 * a validação real é feita pelo servidor.
 */
export function MapaLocal({
  latitude,
  longitude,
  raio,
  aoEscolher,
}: {
  latitude: number | null;
  longitude: number | null;
  raio: number | null;
  aoEscolher?: (latitude: number, longitude: number) => void;
}) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const camada = useRef<L.LayerGroup | null>(null);
  const escolher = useRef(aoEscolher);
  escolher.current = aoEscolher;

  useEffect(() => {
    if (!div.current || mapa.current) return;
    const m = L.map(div.current, { scrollWheelZoom: false }).setView(CENTRO_PADRAO, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; colaboradores do OpenStreetMap',
    }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => escolher.current?.(+e.latlng.lat.toFixed(7), +e.latlng.lng.toFixed(7)));
    camada.current = L.layerGroup().addTo(m);
    mapa.current = m;
    // O mapa dentro de um <dialog> precisa recalcular o tamanho depois de aparecer.
    const timer = setTimeout(() => m.invalidateSize(), 50);
    return () => {
      clearTimeout(timer);
      m.remove();
      mapa.current = null;
    };
  }, []);

  const valido = latitude != null && longitude != null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

  useEffect(() => {
    const m = mapa.current;
    const c = camada.current;
    if (!m || !c) return;
    c.clearLayers();
    if (!valido) return;
    const centro: [number, number] = [latitude!, longitude!];
    L.circleMarker(centro, { radius: 6, color: '#0054d4', fillColor: '#1a6eff', fillOpacity: 1, weight: 2 }).addTo(c);
    if (raio && raio > 0) {
      const circulo = L.circle(centro, { radius: raio, color: '#1a6eff', weight: 2, fillOpacity: 0.12 }).addTo(c);
      m.fitBounds(circulo.getBounds(), { padding: [24, 24], maxZoom: 18 });
    } else {
      m.setView(centro, 17);
    }
  }, [latitude, longitude, raio, valido]);

  return (
    <div className="relative">
      <div ref={div} className="h-64 w-full overflow-hidden rounded-xl border border-borda" aria-label="Mapa do local" />
      {aoEscolher && (
        <p className="mt-1 text-xs text-texto-suave">Clique no mapa para escolher a coordenada. O círculo mostra o raio aceito.</p>
      )}
    </div>
  );
}
