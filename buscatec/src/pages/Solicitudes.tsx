import { useEffect, useState } from 'react';

import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonBadge,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonToast,
  IonSpinner
} from '@ionic/react';

import {
  arrowBackOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  cubeOutline,
  documentTextOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import {
  obtenerCsrf,
  peticionWeb
} from '../auth/webApi';

import './Solicitudes.css';

interface Solicitud {
  id: number;
  tipo: string;
  descripcion: string;
  estado: string;
  observaciones: string | null;
  created_at: string;

  objeto: {
    id: number;
    nombre: string;
    ubicacion: string;
    imagen: string | null;
  };

  usuario: {
    id: number;
    name: string;
  };
}

const Solicitudes: React.FC = () => {

  const navigate = useNavigate();

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [filtro, setFiltro] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  // Cargar solicitudes desde MariaDB
  const cargarSolicitudes = async () => {

    try {

      const respuesta = await peticionWeb('/api/solicitudes');

      if (!respuesta.ok) {
        throw new Error('Error al consultar solicitudes');
      }

      const datos = await respuesta.json();

      setSolicitudes(datos);

    } catch (error) {

      console.error(error);
      mostrarMensaje('No se pudieron cargar las solicitudes.');

    } finally {

      setCargando(false);

    }
  };

  useEffect(() => {
    cargarSolicitudes();
  }, []);

  // Aprobar o rechazar solicitudes
  const revisarSolicitud = async (
    id: number,
    estado: 'Aprobada' | 'Rechazada'
  ) => {

    if (procesando) return;

    const observaciones = window.prompt(
      estado === 'Aprobada'
        ? 'Escribe las observaciones de aprobación:'
        : 'Escribe el motivo del rechazo:'
    );

    if (observaciones === null) return;

    setProcesando(true);

    try {

      await obtenerCsrf();

      const respuesta = await peticionWeb(
        `/api/solicitudes/${id}/revisar`,
        {
          method: 'PUT',
          body: JSON.stringify({
            estado,
            observaciones
          })
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          datos.mensaje ||
          datos.message ||
          'No se pudo revisar la solicitud.'
        );
        return;
      }

      mostrarMensaje('¡Solicitud revisada correctamente!');

      await cargarSolicitudes();

    } catch (error) {

      console.error(error);
      mostrarMensaje('Error al conectar con el servidor.');

    } finally {

      setProcesando(false);

    }
  };

  // Confirmar la entrega
  const confirmarEntrega = async (id: number) => {

    if (procesando) return;

    const confirmar = window.confirm(
      '¿Confirmas que el objeto fue entregado a su propietario?'
    );

    if (!confirmar) return;

    setProcesando(true);

    try {

      await obtenerCsrf();

      const respuesta = await peticionWeb(
        `/api/solicitudes/${id}/entregar`,
        {
          method: 'PUT'
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          datos.mensaje ||
          datos.message ||
          'No se pudo confirmar la entrega.'
        );
        return;
      }

      mostrarMensaje('¡Entrega confirmada correctamente!');

      await cargarSolicitudes();

    } catch (error) {

      console.error(error);
      mostrarMensaje('Error al confirmar la entrega.');

    } finally {

      setProcesando(false);

    }
  };

  // Filtrar por estado
  const solicitudesFiltradas = solicitudes.filter(
    (solicitud) =>
      filtro === 'Todas' ||
      solicitud.estado === filtro
  );

  // Colores de los estados
  const obtenerColor = (estado: string) => {

    switch (estado) {
      case 'Pendiente':
        return 'warning';

      case 'Aprobada':
        return 'success';

      case 'Rechazada':
        return 'danger';

      case 'Completada':
        return 'primary';

      default:
        return 'medium';
    }
  };

  return (
    <IonPage>

      <IonHeader>
        <IonToolbar color="primary">

          <IonButtons slot="start">
            <IonButton onClick={() => navigate('/home')}>
              <IonIcon
                slot="icon-only"
                icon={arrowBackOutline}
              />
            </IonButton>
          </IonButtons>

          <IonTitle>Solicitudes de recuperación</IonTitle>

        </IonToolbar>
      </IonHeader>

      <IonContent className="solicitudes-content">

        <div className="solicitudes-container">

          <h1>Gestión de solicitudes</h1>

          <p className="solicitudes-subtitle">
            Revisa las solicitudes y verifica la recuperación
            de objetos.
          </p>

          {/* ESTADÍSTICAS */}

          <div className="solicitudes-stats">

            {['Pendiente', 'Aprobada', 'Rechazada', 'Completada']
              .map((estado) => (

                <div className="solicitud-stat" key={estado}>

                  <strong>
                    {
                      solicitudes.filter(
                        (s) => s.estado === estado
                      ).length
                    }
                  </strong>

                  <span>{estado}</span>

                </div>

              ))}

          </div>

          {/* FILTROS */}

          <IonSegment
            scrollable
            value={filtro}
            onIonChange={(e) =>
              setFiltro(String(e.detail.value))
            }
          >

            {[
              'Todas',
              'Pendiente',
              'Aprobada',
              'Rechazada',
              'Completada'
            ].map((estado) => (

              <IonSegmentButton
                key={estado}
                value={estado}
              >
                <IonLabel>{estado}</IonLabel>
              </IonSegmentButton>

            ))}

          </IonSegment>

          {/* LISTADO */}

          {cargando ? (

            <div className="solicitudes-empty">
              <IonSpinner name="crescent" />
              <p>Cargando solicitudes...</p>
            </div>

          ) : solicitudesFiltradas.length === 0 ? (

            <div className="solicitudes-empty">

              <IonIcon icon={documentTextOutline} />

              <h3>No hay solicitudes</h3>

              <p>
                Las solicitudes de recuperación aparecerán aquí.
              </p>

            </div>

          ) : (

            <div className="solicitudes-grid">

              {solicitudesFiltradas.map((solicitud) => (

                <IonCard
                  key={solicitud.id}
                  className="solicitud-card"
                >

                  <IonCardHeader>

                    <IonBadge
                      color={obtenerColor(solicitud.estado)}
                    >
                      {solicitud.estado}
                    </IonBadge>

                    <IonCardTitle>
                      {solicitud.objeto.nombre}
                    </IonCardTitle>

                  </IonCardHeader>

                  <IonCardContent>

                    <p>
                      <strong>Solicitante:</strong>{' '}
                      {solicitud.usuario.name}
                    </p>

                    <p>
                      <strong>Tipo:</strong>{' '}
                      {solicitud.tipo === 'Reclamacion'
                        ? 'Reclamación de propiedad'
                        : 'Objeto localizado'}
                    </p>

                    <p>
                      <strong>Ubicación:</strong>{' '}
                      {solicitud.objeto.ubicacion}
                    </p>

                    <div className="solicitud-descripcion">

                      <strong>Información proporcionada:</strong>

                      <p>{solicitud.descripcion}</p>

                    </div>

                    {solicitud.observaciones && (

                      <div className="solicitud-observaciones">

                        <strong>Observaciones:</strong>

                        <p>{solicitud.observaciones}</p>

                      </div>

                    )}

                    {solicitud.estado === 'Pendiente' && (

                      <>

                        <IonButton
                          expand="block"
                          color="success"
                          disabled={procesando}
                          onClick={() =>
                            revisarSolicitud(
                              solicitud.id,
                              'Aprobada'
                            )
                          }
                        >
                          <IonIcon
                            slot="start"
                            icon={checkmarkCircleOutline}
                          />
                          Aprobar solicitud
                        </IonButton>

                        <IonButton
                          expand="block"
                          fill="outline"
                          color="danger"
                          disabled={procesando}
                          onClick={() =>
                            revisarSolicitud(
                              solicitud.id,
                              'Rechazada'
                            )
                          }
                        >
                          <IonIcon
                            slot="start"
                            icon={closeCircleOutline}
                          />
                          Rechazar solicitud
                        </IonButton>

                      </>

                    )}

                    {solicitud.estado === 'Aprobada' && (

                      <IonButton
                        expand="block"
                        color="primary"
                        disabled={procesando}
                        onClick={() =>
                          confirmarEntrega(solicitud.id)
                        }
                      >
                        <IonIcon
                          slot="start"
                          icon={cubeOutline}
                        />
                        Confirmar entrega
                      </IonButton>

                    )}

                  </IonCardContent>

                </IonCard>

              ))}

            </div>

          )}

        </div>

        <IonToast
          isOpen={toastAbierto}
          message={mensaje}
          duration={3000}
          onDidDismiss={() => setToastAbierto(false)}
        />

      </IonContent>

    </IonPage>
  );
};

export default Solicitudes;