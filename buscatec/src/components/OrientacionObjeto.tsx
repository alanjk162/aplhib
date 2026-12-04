import { useEffect, useRef, useState } from 'react';

import {
  IonButton,
  IonIcon,
  IonToast
} from '@ionic/react';

import {
  compassOutline,
  refreshOutline
} from 'ionicons/icons';

import { Motion } from '@capacitor/motion';
import { Capacitor } from '@capacitor/core';

import type {
  PluginListenerHandle
} from '@capacitor/core';

import './OrientacionObjeto.css';

const OrientacionObjeto: React.FC = () => {

  const [activo, setActivo] = useState(false);
  const [iniciando, setIniciando] = useState(false);

  const [rotacion, setRotacion] = useState(0);

  const [ejes, setEjes] = useState({
    x: 0,
    y: 0,
    z: 0
  });

  const [mensaje, setMensaje] = useState('');

  const listener =
    useRef<PluginListenerHandle | null>(null);

  const angulo = useRef(0);

  const montado = useRef(true);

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

        setMensaje(
          'Sensor de movimiento no disponible.'
        );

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

          setMensaje(
            'Permiso de movimiento denegado.'
          );

          return;
        }
      }

      let ultimaLectura = performance.now();

      const sensor = await Motion.addListener(
        'accel',
        (evento) => {

          const giro = evento.rotationRate;

          const ahora = performance.now();

          const segundos = Math.min(
            (ahora - ultimaLectura) / 1000,
            0.1
          );

          ultimaLectura = ahora;

          if (!montado.current || !giro || document.hidden) {
            return;
          }

          const { alpha, beta, gamma } = giro;

          if (
            ![alpha, beta, gamma].every(Number.isFinite)
          ) {
            return;
          }

          // Velocidad angular de los tres ejes

          setEjes({
            x: beta,
            y: gamma,
            z: alpha
          });

          // Rotación relativa del dispositivo

          angulo.current += alpha * segundos;

          setRotacion(angulo.current);

        }
      );

      if (!montado.current) {
        await sensor.remove();
        return;
      }

      listener.current = sensor;

      setActivo(true);

    } catch (error) {

      console.error(error);

      if (montado.current) {
        setMensaje(
          'No se pudo activar el giroscopio.'
        );
      }

    } finally {

      if (montado.current) {
        setIniciando(false);
      }

    }
  };

  // DESACTIVAR GIROSCOPIO

  const detenerSensor = async () => {

    const sensor = listener.current;

    listener.current = null;

    if (sensor) {
      await sensor.remove();
    }

    setActivo(false);

    setEjes({
      x: 0,
      y: 0,
      z: 0
    });

  };

  // REINICIAR ORIENTACIÓN

  const reiniciarOrientacion = () => {

    angulo.current = 0;

    setRotacion(0);

  };

  // LIBERAR SENSOR AL CERRAR COMPONENTE

  useEffect(() => {

    montado.current = true;

    return () => {

      montado.current = false;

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