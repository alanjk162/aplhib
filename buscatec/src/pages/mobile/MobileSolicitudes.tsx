import { useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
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
  IonSpinner,
  IonToast,
  IonRefresher,
  IonRefresherContent,
  useIonViewWillEnter
} from '@ionic/react';

import {
  arrowBackOutline,
  documentTextOutline,
  timeOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  cubeOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import { peticionMovil } from '../../auth/mobileApi';

import './MobileSolicitudes.css';

interface Solicitud {
  id: number;
  tipo: string;
  descripcion: string;
  estado: string;
  observaciones: string | null;
  created_at: string;
  fecha_revision: string | null;

  objeto: {
    id: number;
    nombre: string;
    categoria: string;
    ubicacion: string;
    imagen: string | null;
  };

  verificador: {
    id: number;
    name: string;
  } | null;
}

const MobileSolicitudes: React.FC = () => {

  const navigate = useNavigate();

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [filtro, setFiltro] = useState('Todas');
  const [cargando, setCargando] = useState(true);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  // CONSULTAR SOLICITUDES DEL ESTUDIANTE

  const cargarSolicitudes = async () => {

    try {

      const respuesta = await peticionMovil(
        '/api/solicitudes'
      );

      if (!respuesta.ok) {
        throw new Error('Error al consultar solicitudes');
      }

      const datos = await respuesta.json();

      setSolicitudes(datos);

    } catch (error) {

      console.error(error);

      mostrarMensaje(
        'No se pudieron cargar tus solicitudes.'
      );

    } finally {

      setCargando(false);

    }
  };

  // ACTUALIZAR CADA VEZ QUE SE ABRE LA PANTALLA

  useIonViewWillEnter(() => {
    setCargando(true);
    cargarSolicitudes();
  });

  // FILTRAR SOLICITUDES

  const solicitudesFiltradas = solicitudes.filter(
    (solicitud) =>
      filtro === 'Todas' ||
      solicitud.estado === filtro
  );

  // CONFIGURACIÓN VISUAL DE CADA ESTADO

  const obtenerEstado = (estado: string) => {

    switch (estado) {

      case 'Pendiente':
        return {
          color: 'warning',
          icono: timeOutline,
          mensaje: 'Tu solicitud está esperando ser revisada.'
        };

      case 'Aprobada':
        return {
          color: 'success',
          icono: checkmarkCircleOutline,
          mensaje: 'Tu solicitud fue aprobada. Consulta las observaciones para coordinar la recuperación.'
        };

      case 'Rechazada':
        return {
          color: 'danger',
          icono: closeCircleOutline,
          mensaje: 'Tu solicitud no fue aprobada.'
        };

      case 'Completada':
        return {
          color: 'primary',
          icono: cubeOutline,
          mensaje: 'La recuperación del objeto ha finalizado.'
        };

      default:
        return {
          color: 'medium',
          icono: documentTextOutline,
          mensaje: ''
        };
    }
  };

  const formatearFecha = (fecha: string) => {

    return new Date(fecha).toLocaleDateString(
      'es-MX',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    );

  };

  return (

    <IonPage>

      <IonHeader>

        <IonToolbar color="primary">

          <IonButtons slot="start">

            <IonButton
              onClick={() => navigate('/mobile/home')}
            >

              <IonIcon
                slot="icon-only"
                icon={arrowBackOutline}
              />

            </IonButton>

          </IonButtons>

          <IonTitle>Mis solicitudes</IonTitle>

        </IonToolbar>

      </IonHeader>

      <IonContent className="mobile-solicitudes-content">

        {/* ACTUALIZAR DESLIZANDO HACIA ABAJO */}

        <IonRefresher
          slot="fixed"
          onIonRefresh={async (e) => {

            await cargarSolicitudes();

            e.detail.complete();

          }}
        >

          <IonRefresherContent />

        </IonRefresher>

        <div className="mobile-solicitudes-container">

          <h1>Mis solicitudes</h1>

          <p className="mobile-solicitudes-subtitle">
            Consulta el estado de recuperación de tus objetos.
          </p>

          {/* ESTADÍSTICAS */}

          <div className="mobile-solicitudes-stats">

            {[
              'Pendiente',
              'Aprobada',
              'Rechazada',
              'Completada'
            ].map((estado) => (

              <div
                className="mobile-solicitud-stat"
                key={estado}
              >

                <IonIcon
                  color={obtenerEstado(estado).color}
                  icon={obtenerEstado(estado).icono}
                />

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
                value={estado}
                key={estado}
              >

                <IonLabel>{estado}</IonLabel>

              </IonSegmentButton>

            ))}

          </IonSegment>

          {/* LISTADO DE SOLICITUDES */}

          {cargando ? (

            <div className="mobile-solicitudes-empty">

              <IonSpinner name="crescent" />

              <p>Cargando solicitudes...</p>

            </div>

          ) : solicitudesFiltradas.length === 0 ? (

            <div className="mobile-solicitudes-empty">

              <IonIcon icon={documentTextOutline} />

              <h3>No hay solicitudes</h3>

              <p>
                Aquí aparecerán tus solicitudes de recuperación.
              </p>

              <IonButton
                onClick={() => navigate('/mobile/home')}
              >
                Buscar objetos
              </IonButton>

            </div>

          ) : (

            solicitudesFiltradas.map((solicitud) => (

              <IonCard
                className="mobile-solicitud-card"
                key={solicitud.id}
              >

                <IonCardHeader>

                  <IonBadge
                    color={
                      obtenerEstado(solicitud.estado).color
                    }
                  >
                    {solicitud.estado}
                  </IonBadge>

                  <IonCardTitle>
                    {solicitud.objeto.nombre}
                  </IonCardTitle>

                </IonCardHeader>

                <IonCardContent>

                  <p>

                    <strong>Solicitud:</strong>{' '}

                    {solicitud.tipo === 'Reclamacion'
                      ? 'Reclamación de propiedad'
                      : 'Objeto localizado'}

                  </p>

                  <p>
                    <strong>Categoría:</strong>{' '}
                    {solicitud.objeto.categoria}
                  </p>

                  <p>
                    <strong>Ubicación:</strong>{' '}
                    {solicitud.objeto.ubicacion}
                  </p>

                  <p>
                    <strong>Fecha:</strong>{' '}
                    {formatearFecha(solicitud.created_at)}
                  </p>

                  <div className="mobile-solicitud-status">

                    <IonIcon
                      color={
                        obtenerEstado(solicitud.estado).color
                      }
                      icon={
                        obtenerEstado(solicitud.estado).icono
                      }
                    />

                    <p>
                      {
                        obtenerEstado(solicitud.estado).mensaje
                      }
                    </p>

                  </div>

                  <div className="mobile-solicitud-description">

                    <strong>Información enviada:</strong>

                    <p>{solicitud.descripcion}</p>

                  </div>

                  {solicitud.observaciones && (

                    <div className="mobile-solicitud-observaciones">

                      <strong>
                        Observaciones del verificador:
                      </strong>

                      <p>{solicitud.observaciones}</p>

                    </div>

                  )}

                  {solicitud.verificador && (

                    <p>
                      <strong>Revisado por:</strong>{' '}
                      {solicitud.verificador.name}
                    </p>

                  )}

                  {solicitud.fecha_revision && (

                    <p>
                      <strong>Fecha de revisión:</strong>{' '}
                      {formatearFecha(solicitud.fecha_revision)}
                    </p>

                  )}

                </IonCardContent>

              </IonCard>

            ))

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

export default MobileSolicitudes;