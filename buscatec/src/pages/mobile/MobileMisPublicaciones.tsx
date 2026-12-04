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
  IonImg,
  IonSpinner,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonModal,
  IonToast,
  IonRefresher,
  IonRefresherContent,
  useIonViewWillEnter
} from '@ionic/react';

import {
  arrowBackOutline,
  chatbubblesOutline,
  cubeOutline,
  imageOutline,
  locationOutline,
  addCircleOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import { peticionMovil } from '../../auth/mobileApi';

import './MobileMisPublicaciones.css';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface Publicacion {
  id: number;
  numero_publicacion: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  ubicacion: string;
  tipo: string;
  estado: string;
  imagen: string | null;
  solicitudes_count: number;
  solicitudes_pendientes_count: number;
  solicitudes_aprobadas_count: number;
  estado_aprobacion?: 'Pendiente' | 'Aprobada' | 'Rechazada';
motivo_rechazo?: string | null;

}

interface RespuestaRecibida {
  id: number;
  tipo: string;
  estado: string;
  situacion_hallazgo: string | null;
  created_at: string;

  objeto: {
    id: number;
    nombre: string;
  };
}

const MobileMisPublicaciones: React.FC = () => {

  const navigate = useNavigate();

  const [publicaciones, setPublicaciones] =
    useState<Publicacion[]>([]);

  const [respuestas, setRespuestas] =
    useState<RespuestaRecibida[]>([]);

  const [seleccionado, setSeleccionado] =
    useState<Publicacion | null>(null);

  const [filtro, setFiltro] = useState('Todas');

  const [cargando, setCargando] = useState(true);

  const [mensaje, setMensaje] = useState('');

  // CONSULTAR PUBLICACIONES Y RESPUESTAS

  const cargarPublicaciones = async () => {

    try {

      const [respuestaObjetos, respuestaSolicitudes] =
        await Promise.all([

          peticionMovil('/api/mis-publicaciones'),

          peticionMovil('/api/solicitudes/recibidas')

        ]);

      if (
        !respuestaObjetos.ok ||
        !respuestaSolicitudes.ok
      ) {
        throw new Error('Error al consultar publicaciones');
      }

      setPublicaciones(
        await respuestaObjetos.json()
      );

      setRespuestas(
        await respuestaSolicitudes.json()
      );

    } catch (error) {

      console.error(error);

      setMensaje(
        'No se pudieron cargar tus publicaciones.'
      );

    } finally {

      setCargando(false);

    }
  };

  useIonViewWillEnter(() => {

    setCargando(true);

    cargarPublicaciones();

  });

  // FILTRAR PUBLICACIONES

  const publicacionesFiltradas =
    publicaciones.filter((objeto) =>

      filtro === 'Todas' ||
      objeto.tipo === filtro ||
      objeto.estado === filtro

    );

  // OBTENER RESPUESTAS DEL OBJETO SELECCIONADO

  const respuestasObjeto = respuestas.filter(
    (respuesta) =>
      respuesta.objeto.id === seleccionado?.id
  );

  const obtenerColor = (estado: string) => {

    switch (estado) {

      case 'Publicado':
        return 'primary';

      case 'Pendiente':
        return 'warning';

      case 'En revisión':
        return 'warning';

      case 'Aprobada':
        return 'success';

      case 'Rechazada':
        return 'danger';

      case 'Entregado':
      case 'Completada':
        return 'success';

      default:
        return 'medium';

    }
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

          <IonTitle>Mis publicaciones</IonTitle>

        </IonToolbar>

      </IonHeader>

      <IonContent className="mis-publicaciones-content">

        <IonRefresher
          slot="fixed"
          onIonRefresh={async (e) => {

            await cargarPublicaciones();

            e.detail.complete();

          }}
        >

          <IonRefresherContent />

        </IonRefresher>

        <div className="mis-publicaciones-container">

          <h1>Mis publicaciones</h1>

          <p>
            Consulta tus reportes y las respuestas
            de otros estudiantes.
          </p>

          <div className="mis-publicaciones-stats">

            <div>
              <strong>{publicaciones.length}</strong>
              <span>Publicaciones</span>
            </div>

            <div>
              <strong>
                {publicaciones.filter(
                  (o) => o.estado === 'En revisión'
                ).length}
              </strong>
              <span>En revisión</span>
            </div>

            <div>
              <strong>
                {publicaciones.filter(
                  (o) => o.estado === 'Entregado'
                ).length}
              </strong>
              <span>Recuperados</span>
            </div>

            <div>
              <strong>{respuestas.length}</strong>
              <span>Respuestas</span>
            </div>

          </div>

          <IonSegment
            scrollable
            value={filtro}
            onIonChange={(e) =>
              setFiltro(String(e.detail.value))
            }
          >

            {[
              'Todas',
              'Perdido',
              'Encontrado',
              'En revisión',
              'Entregado'
            ].map((opcion) => (

              <IonSegmentButton
                key={opcion}
                value={opcion}
              >

                <IonLabel>{opcion}</IonLabel>

              </IonSegmentButton>

            ))}

          </IonSegment>

          {cargando ? (

            <div className="mis-publicaciones-empty">

              <IonSpinner />

              <p>Cargando publicaciones...</p>

            </div>

          ) : publicacionesFiltradas.length === 0 ? (

            <div className="mis-publicaciones-empty">

              <IonIcon icon={cubeOutline} />

              <h3>No hay publicaciones</h3>

              <IonButton
                onClick={() =>
                  navigate('/mobile/publicar')
                }
              >

                <IonIcon
                  slot="start"
                  icon={addCircleOutline}
                />

                Reportar objeto

              </IonButton>

            </div>

          ) : (

            publicacionesFiltradas.map((objeto) => (

              <IonCard
                key={objeto.id}
                className="mi-publicacion-card"
              >

                <div className="mi-publicacion-imagen">

                  {objeto.imagen ? (

                    <IonImg
                      src={`${API_URL}/storage/${objeto.imagen}`}
                      alt={objeto.nombre}
                    />

                  ) : (

                    <IonIcon icon={imageOutline} />

                  )}

                </div>

                <IonCardHeader>

                  <div className="mi-publicacion-badges">

                    <IonBadge
                      color={
                        objeto.tipo === 'Perdido'
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {objeto.tipo}
                    </IonBadge>

                    <IonBadge
                      color={obtenerColor(objeto.estado)}
                    >
                      {objeto.estado}
                    </IonBadge>

                  </div>

                  <IonCardTitle>
                    {objeto.nombre}
                  </IonCardTitle>

                </IonCardHeader>

                <IonCardContent>

                  <p>{objeto.descripcion}</p>

                  <div className="estado-revision">

  <strong>Estado de aprobación</strong>

  <span
    className={`revision-etiqueta ${
      (objeto.estado_aprobacion ?? 'Pendiente').toLowerCase()
    }`}
  >
    {objeto.estado_aprobacion ?? 'Pendiente'}
  </span>

  {objeto.estado_aprobacion === 'Pendiente' && (
    <p>
      Tu publicación está siendo revisada
      por el administrador.
    </p>
  )}

  {objeto.estado_aprobacion === 'Aprobada' && (
    <p>
      Tu publicación ya es visible para
      los demás estudiantes.
    </p>
  )}

  {objeto.estado_aprobacion === 'Rechazada' && (
    <p>
      <strong>Motivo: </strong>
      {objeto.motivo_rechazo ||
        'No se especificó un motivo.'}
    </p>
  )}

</div>

                  <p>

                    <IonIcon icon={locationOutline} />

                    {' '}{objeto.ubicacion}

                  </p>

                  <small>

                    Publicación #{objeto.numero_publicacion}

                  </small>

                  <div className="mi-publicacion-resumen">

                    <strong>
                      {objeto.solicitudes_count} respuestas
                    </strong>

                    <span>

                      {objeto.solicitudes_pendientes_count}
                      {' '}pendientes de revisión

                    </span>

                  </div>

                  <IonButton
                    expand="block"
                    onClick={() => setSeleccionado(objeto)}
                  >

                    <IonIcon
                      slot="start"
                      icon={chatbubblesOutline}
                    />

                    Consultar respuestas

                  </IonButton>

                </IonCardContent>

              </IonCard>

            ))

          )}

        </div>

        {/* VENTANA DE RESPUESTAS RECIBIDAS */}

        <IonModal
          isOpen={seleccionado !== null}
          onDidDismiss={() => setSeleccionado(null)}
        >

          <IonHeader>

            <IonToolbar color="primary">

              <IonTitle>Respuestas recibidas</IonTitle>

              <IonButtons slot="end">

                <IonButton
                  onClick={() => setSeleccionado(null)}
                >
                  Cerrar
                </IonButton>

              </IonButtons>

            </IonToolbar>

          </IonHeader>

          <IonContent className="ion-padding">

            <h2>{seleccionado?.nombre}</h2>

            {respuestasObjeto.length === 0 ? (

              <div className="mis-publicaciones-empty">

                <IonIcon icon={chatbubblesOutline} />

                <h3>Todavía no hay respuestas</h3>

                <p>
                  Cuando otro estudiante responda,
                  podrás consultar el progreso aquí.
                </p>

              </div>

            ) : (

              respuestasObjeto.map((respuesta) => (

                <IonCard
                  key={respuesta.id}
                  className="mi-publicacion-card"
                >

                  <IonCardHeader>

                    <IonBadge
                      color={obtenerColor(respuesta.estado)}
                    >
                      {respuesta.estado}
                    </IonBadge>

                    <IonCardTitle>

                      {respuesta.tipo === 'Avistamiento'
                        ? 'Un estudiante reportó un hallazgo'
                        : 'Un estudiante reclama este objeto'}

                    </IonCardTitle>

                  </IonCardHeader>

                  <IonCardContent>

                    {respuesta.situacion_hallazgo && (

                      <p>

                        <strong>Situación:</strong>{' '}

                        {respuesta.situacion_hallazgo}

                      </p>

                    )}

                    <p>

                      <strong>Fecha:</strong>{' '}

                      {new Date(
                        respuesta.created_at
                      ).toLocaleDateString('es-MX')}

                    </p>

                    <p>

                      {respuesta.estado === 'Pendiente'
                        ? 'Un verificador revisará la información.'
                        : respuesta.estado === 'Aprobada'
                          ? 'La recuperación está siendo coordinada.'
                          : respuesta.estado === 'Completada'
                            ? 'La recuperación ha finalizado.'
                            : 'La respuesta no fue aprobada.'}

                    </p>

                  </IonCardContent>

                </IonCard>

              ))

            )}

          </IonContent>

        </IonModal>

        <IonToast
          isOpen={mensaje !== ''}
          message={mensaje}
          duration={3000}
          onDidDismiss={() => setMensaje('')}
        />

      </IonContent>

    </IonPage>

  );

};

export default MobileMisPublicaciones;