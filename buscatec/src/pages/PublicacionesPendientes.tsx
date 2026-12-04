import { useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonSpinner,
  IonToast,
  IonBackButton,
  IonButtons,
  useIonViewWillEnter
} from '@ionic/react';

import {
  checkmarkCircleOutline,
  closeCircleOutline,
  timeOutline,
  chatbubbleOutline
} from 'ionicons/icons';

import {
  peticionWeb
} from '../auth/webApi';

import MapaUbicacion from '../components/MapaUbicacion';

import './PublicacionesPendientes.css';

interface Publicacion {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  ubicacion: string;
  tipo: string;
  estado_aprobacion: string;
  latitud?: number | string | null;
  longitud?: number | string | null;
  usuario: {
    name: string;
    email: string;
  };
}

const PublicacionesPendientes: React.FC = () => {

  const [publicaciones, setPublicaciones] =
    useState<Publicacion[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [procesando, setProcesando] =
    useState<number | null>(null);

  const [mensaje, setMensaje] =
    useState('');

  const cargarPublicaciones = async () => {

    setCargando(true);

    try {

      const respuesta = await peticionWeb(
        '/api/publicaciones/pendientes'
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || 'No se pudieron cargar las publicaciones.'
        );
      }

      setPublicaciones(datos);

    } catch (error) {

      setMensaje(
        error instanceof Error
          ? error.message
          : 'Error al cargar publicaciones.'
      );

    } finally {

      setCargando(false);

    }
  };

  useIonViewWillEnter(() => {
    void cargarPublicaciones();
  });

  const revisarPublicacion = async (
    id: number,
    estado: 'Aprobada' | 'Rechazada'
  ) => {

    let motivo = '';

    if (estado === 'Rechazada') {

      const respuesta = window.prompt(
        'Escribe el motivo del rechazo:'
      );

      if (!respuesta?.trim()) return;

      motivo = respuesta.trim();

    } else {

      if (!window.confirm(
        '¿Deseas aprobar esta publicación?'
      )) return;

    }

    setProcesando(id);

    try {

      const respuesta = await peticionWeb(
        `/api/publicaciones/${id}/revisar`,
        {
          method: 'PUT',
          body: JSON.stringify({
            estado_aprobacion: estado,
            motivo_rechazo: motivo || null
          })
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {

        setMensaje(
          datos.mensaje ||
          datos.message ||
          'No se pudo revisar la publicación.'
        );

        return;

      }

      setPublicaciones(anterior =>
        anterior.filter(p => p.id !== id)
      );

      setMensaje(datos.mensaje);

    } catch (error) {

      console.error(error);

      setMensaje('Error al conectar con el servidor.');

    } finally {

      setProcesando(null);

    }
  };

  return (

    <IonPage>

      <IonHeader>
        <IonToolbar color="primary">

          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" />
          </IonButtons>

          <IonTitle>
            Publicaciones pendientes
          </IonTitle>

        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">

        <div className="revision-resumen">

          <IonIcon icon={timeOutline} />

          <div>
            <h2>{publicaciones.length}</h2>
            <p>Publicaciones por revisar</p>
          </div>

        </div>

        {cargando ? (

          <IonSpinner />

        ) : publicaciones.length === 0 ? (

          <div className="revision-vacia">

            <IonIcon
              icon={checkmarkCircleOutline}
            />

            <h3>Todo al día</h3>

            <p>
              No hay publicaciones pendientes.
            </p>

          </div>

        ) : (

          publicaciones.map(publicacion => (

            <div
              className="revision-card"
              key={publicacion.id}
            >

              <div className="revision-encabezado">

                <h2>{publicacion.nombre}</h2>

                <span className="revision-pendiente">
                  Pendiente
                </span>

              </div>

              <p>
                <strong>Usuario: </strong>
                {publicacion.usuario.name}
              </p>

              <p>
                <strong>Correo: </strong>
                {publicacion.usuario.email}
              </p>

              <p>
                <strong>Categoría: </strong>
                {publicacion.categoria}
              </p>

              <p>
                <strong>Tipo: </strong>
                {publicacion.tipo}
              </p>

              <p>
                <strong>Descripción: </strong>
                {publicacion.descripcion}
              </p>

              <p>
                <strong>Ubicación: </strong>
                {publicacion.ubicacion}
              </p>

              {publicacion.latitud != null &&
               publicacion.longitud != null && (

                <MapaUbicacion
                  soloLectura={true}
                  coordenadas={{
                    latitud: Number(publicacion.latitud),
                    longitud: Number(publicacion.longitud)
                  }}
                />

              )}

              <IonButton
                expand="block"
                fill="outline"
                onClick={() =>
                  setMensaje(
                    'El chat estará disponible en la siguiente fase.'
                  )
                }
              >

                <IonIcon
                  slot="start"
                  icon={chatbubbleOutline}
                />

                Conversar con el usuario

              </IonButton>

              <div className="revision-acciones">

                <IonButton
                  color="success"
                  disabled={procesando !== null}
                  onClick={() =>
                    revisarPublicacion(
                      publicacion.id,
                      'Aprobada'
                    )
                  }
                >

                  <IonIcon
                    slot="start"
                    icon={checkmarkCircleOutline}
                  />

                  Aprobar

                </IonButton>

                <IonButton
                  color="danger"
                  disabled={procesando !== null}
                  onClick={() =>
                    revisarPublicacion(
                      publicacion.id,
                      'Rechazada'
                    )
                  }
                >

                  <IonIcon
                    slot="start"
                    icon={closeCircleOutline}
                  />

                  Rechazar

                </IonButton>

              </div>

            </div>

          ))

        )}

        <IonToast
          isOpen={mensaje !== ''}
          message={mensaje}
          duration={3500}
          onDidDismiss={() => setMensaje('')}
        />

      </IonContent>

    </IonPage>

  );

};

export default PublicacionesPendientes;