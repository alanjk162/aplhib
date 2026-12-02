import { useEffect, useRef, useState } from 'react';

import {
  IonButton,
  IonIcon,
  IonToast
} from '@ionic/react';

import {
  compassOutline,
  locationOutline,
  refreshOutline
} from 'ionicons/icons';

import { Motion } from '@capacitor/motion';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';

import type {
  PluginListenerHandle
} from '@capacitor/core';

import './OrientacionObjeto.css';

interface Props {
  latitud: number;
  longitud: number;
}

const OrientacionObjeto: React.FC<Props> = ({
  latitud,
  longitud
}) => {

  const [activo, setActivo] = useState(false);
  const [iniciando, setIniciando] = useState(false);

  const [rotacion, setRotacion] = useState(0);

  const [ejes, setEjes] = useState({
    x: 0,
    y: 0,
    z: 0
  });

  const [distancia, setDistancia] =
    useState<number | null>(null);

  const [mensaje, setMensaje] = useState('');

  const listener =
    useRef<PluginListenerHandle | null>(null);

  const angulo = useRef(0);

  // CALCULAR DISTANCIA MEDIANTE HAVERSINE

  const calcularDistancia = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ) => {

    const radioTierra = 6371000;

    const radianes = (valor: number) =>
      valor * Math.PI / 180;

    const diferenciaLatitud =
      radianes(lat2 - lat1);

    const diferenciaLongitud =
      radianes(lon2 - lon1);

    const a =
      Math.sin(diferenciaLatitud / 2) ** 2 +
      Math.cos(radianes(lat1)) *
      Math.cos(radianes(lat2)) *
      Math.sin(diferenciaLongitud / 2) ** 2;

    return radioTierra * 2 *
      Math.asin(Math.sqrt(Math.min(1, a)));
  };

  // CONSULTAR DISTANCIA CON GPS

  const obtenerDistancia = async () => {

    try {

      let permisos =
        await Geolocation.checkPermissions();

      if (
        permisos.location !== 'granted' &&
        permisos.coarseLocation !== 'granted'
      ) {
        permisos =
          await Geolocation.requestPermissions();
      }

      if (
        permisos.location !== 'granted' &&
        permisos.coarseLocation !== 'granted'
      ) {
        setMensaje('Permiso de ubicación denegado.');
        return;
      }

      const posicion =
        await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 20000
        });

      const resultado = calcularDistancia(
        posicion.coords.latitude,
        posicion.coords.longitude,
        latitud,
        longitud
      );

      setDistancia(resultado);

    } catch (error) {

      console.error(error);

      setMensaje(
        'No se pudo calcular la distancia.'
      );

    }
  };

  // ACTIVAR GIROSCOPIO

  const activarSensor = async () => {

    if (listener.current || iniciando) return;

    if (!Capacitor.isNativePlatform()) {
      setMensaje(
        'Utiliza la aplicación instalada en tu teléfono.'
      );
      return;
    }

    setIniciando(true);

    try {

      if (typeof DeviceMotionEvent === 'undefined') {
        setMensaje('Sensor de movimiento no disponible.');
        return;
      }

      const movimiento = DeviceMotionEvent as
        typeof DeviceMotionEvent & {
          requestPermission?: () => Promise<string>;
        };

      if (
        typeof movimiento.requestPermission === 'function'
      ) {

        const permiso =
          await movimiento.requestPermission();

        if (permiso !== 'granted') {
          setMensaje('Permiso de movimiento denegado.');
          return;
        }
      }

      let ultimaLectura = performance.now();

      listener.current =
        await Motion.addListener('accel', (evento) => {

          const giro = evento.rotationRate;

          if (!giro || document.hidden) return;

          const { alpha, beta, gamma } = giro;

          if (![alpha, beta, gamma].every(Number.isFinite)) {
            return;
          }

          const ahora = performance.now();

          const segundos = Math.min(
            (ahora - ultimaLectura) / 1000,
            0.1
          );

          ultimaLectura = ahora;

          // Velocidad angular de los tres ejes
          setEjes({
            x: beta,
            y: gamma,
            z: alpha
          });

          // Calcular rotación relativa
          angulo.current += alpha * segundos;

          setRotacion(angulo.current);

        });

      setActivo(true);

    } catch (error) {

      console.error(error);

      setMensaje(
        'No se pudo activar el giroscopio.'
      );

    } finally {

      setIniciando(false);

    }
  };

  // DESACTIVAR SENSOR

  const detenerSensor = async () => {

    const sensor = listener.current;

    listener.current = null;

    if (sensor) {
      await sensor.remove();
    }

    setActivo(false);
  };

  const reiniciarOrientacion = () => {

    angulo.current = 0;

    setRotacion(0);

  };

  // LIBERAR SENSOR AL CERRAR COMPONENTE

  useEffect(() => {

    return () => {
      void listener.current?.remove();
      listener.current = null;
    };

  }, []);

  return (

    <div className="orientacion-container">

      <h2>
        <IonIcon icon={compassOutline} />
        {' '}Orientación del dispositivo
      </h2>

      <div className="orientacion-circulo">

        <div
          className="orientacion-flecha"
          style={{
            transform: `rotate(${rotacion}deg)`
          }}
        >
          ↑
        </div>

      </div>

      <p className="orientacion-grados">
        {((rotacion % 360 + 360) % 360).toFixed(0)}°
      </p>

      <div className="orientacion-ejes">

        <div>
          <strong>X</strong>
          <span>{ejes.x.toFixed(1)} °/s</span>
        </div>

        <div>
          <strong>Y</strong>
          <span>{ejes.y.toFixed(1)} °/s</span>
        </div>

        <div>
          <strong>Z</strong>
          <span>{ejes.z.toFixed(1)} °/s</span>
        </div>

      </div>

      <IonButton
        expand="block"
        disabled={iniciando}
        color={activo ? 'danger' : 'primary'}
        onClick={
          activo
            ? detenerSensor
            : activarSensor
        }
      >
        {activo
          ? 'Desactivar giroscopio'
          : 'Activar giroscopio'}
      </IonButton>

      <IonButton
        expand="block"
        fill="outline"
        onClick={reiniciarOrientacion}
      >

        <IonIcon
          slot="start"
          icon={refreshOutline}
        />

        Reiniciar orientación

      </IonButton>

      <div className="orientacion-distancia">

        <IonIcon icon={locationOutline} />

        <h3>Distancia al lugar del reporte</h3>

        <strong>

          {distancia === null
            ? 'Sin calcular'
            : distancia >= 1000
              ? `${(distancia / 1000).toFixed(2)} km`
              : `${distancia.toFixed(0)} metros`}

        </strong>

        <IonButton
          expand="block"
          fill="outline"
          onClick={obtenerDistancia}
        >
          Calcular distancia GPS
        </IonButton>

      </div>

      <small>
        La orientación es relativa al movimiento del
        dispositivo. No representa una brújula geográfica.
      </small>

      <IonToast
        isOpen={mensaje !== ''}
        message={mensaje}
        duration={3000}
        onDidDismiss={() => setMensaje('')}
      />

    </div>

  );
};

export default OrientacionObjeto;