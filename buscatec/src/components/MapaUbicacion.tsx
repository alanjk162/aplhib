import { useEffect, useRef } from 'react';
import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

import iconoMarcador from 'leaflet/dist/images/marker-icon.png';
import iconoRetina from 'leaflet/dist/images/marker-icon-2x.png';
import sombraMarcador from 'leaflet/dist/images/marker-shadow.png';

export interface Coordenadas {
  latitud: number;
  longitud: number;
  precision_gps?: number | null;
}

interface Props {
  coordenadas: Coordenadas | null;
  onChange?: (coordenadas: Coordenadas) => void;
  soloLectura?: boolean;
}

const icono = L.icon({
  iconUrl: iconoMarcador,
  iconRetinaUrl: iconoRetina,
  shadowUrl: sombraMarcador,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41]
});

const MapaUbicacion: React.FC<Props> = ({
  coordenadas,
  onChange,
  soloLectura = false
}) => {

  const contenedor = useRef<HTMLDivElement>(null);

  const mapa = useRef<L.Map | null>(null);

  const marcador = useRef<L.Marker | null>(null);

  const cambio = useRef(onChange);

  useEffect(() => {
    cambio.current = onChange;
  }, [onChange]);

  useEffect(() => {

    if (!contenedor.current) return;

    // Vista inicial de Cancún
    const instancia = L.map(
      contenedor.current
    ).setView([21.1619, -86.8515], 14);

    mapa.current = instancia;

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',

        maxZoom: 19
      }
    ).addTo(instancia);

    instancia.on('click', (evento: L.LeafletMouseEvent) => {

  if (soloLectura) return;

  cambio.current?.({
    latitud: evento.latlng.lat,
    longitud: evento.latlng.lng,
    precision_gps: null
  });

});

    const observador = new ResizeObserver(() => {
      instancia.invalidateSize();
    });

    observador.observe(contenedor.current);

    return () => {

      observador.disconnect();

      instancia.remove();

      mapa.current = null;

      marcador.current = null;

    };

  }, []);

  useEffect(() => {

    if (!mapa.current) return;

    if (!coordenadas) {

      marcador.current?.remove();

      marcador.current = null;

      return;

    }

    const posicion: L.LatLngTuple = [
      coordenadas.latitud,
      coordenadas.longitud
    ];

    if (!marcador.current) {

      marcador.current = L.marker(posicion, {
        icon: icono,
        draggable:  !soloLectura
      }).addTo(mapa.current);

      // Permitir mover el marcador
      marcador.current.on('dragend', () => {

        const punto = marcador.current?.getLatLng();

        if (!punto) return;

        cambio.current?.({
          latitud: punto.lat,
          longitud: punto.lng,
          precision_gps: null
        });

      });

    } else {

      marcador.current.setLatLng(posicion);

    }

    mapa.current.setView(
      posicion,
      Math.max(mapa.current.getZoom(), 17)
    );

  }, [coordenadas]);

  return (

    <div
      ref={contenedor}
      className="buscatec-mapa"
    />

  );

};

export default MapaUbicacion;