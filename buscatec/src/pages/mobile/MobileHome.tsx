import { useEffect, useState, useRef } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonButtons,
  IonIcon,
  IonSearchbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonBadge,
  IonImg,
  IonChip,
  IonToast,
  IonSpinner,
  IonModal,
  IonTextarea,
  IonRadio,
IonRadioGroup,
IonItem,
IonToggle,
useIonViewDidLeave,
IonLabel,
IonInput
} from '@ionic/react';

import {
  logOutOutline,
  addCircleOutline,
  clipboardOutline,
  locationOutline,
  searchOutline,
  handLeftOutline,
  imageOutline,
  navigateOutline,
  phonePortraitOutline,
  albumsOutline,
  compassOutline,
  chatbubblesOutline,
checkmarkCircleOutline
} from 'ionicons/icons';

import { useNavigate, useLocation } from 'react-router-dom';
import OrientacionObjeto from '../../components/OrientacionObjeto';

import {
  peticionMovil,
  eliminarTokenMovil
} from '../../auth/mobileApi';

import {
  useUsuario,
  cerrarSesionLocal
} from '../../auth/session';

import './MobileHome.css';
import { Geolocation } from '@capacitor/geolocation';
import { Motion } from '@capacitor/motion';
import { Capacitor } from '@capacitor/core';
import MapaUbicacion from '../../components/MapaUbicacion';
import type { PluginListenerHandle } from '@capacitor/core';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface Objeto {
  id: number;
  numero_publicacion: number;
  user_id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  ubicacion: string;
  tipo: string;
  estado: string;
  imagen: string | null;
  latitud?: number | string | null;
longitud?: number | string | null;
precision_gps?: number | string | null;
}

const categorias = [
  'Todos',
  'Electrónicos',
  'Escolares',
  'Accesorios'
];

const MobileHome: React.FC = () => {

  const navigate = useNavigate();
  const location = useLocation();
  const usuario = useUsuario();

  const [objetos, setObjetos] = useState<Objeto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [cargando, setCargando] = useState(true);
  const [sensorActivo, setSensorActivo] =
  useState(false);
  const [objetoOrientacion, setObjetoOrientacion] =
  useState<Objeto | null>(null);

const sensorMovimiento =
  useRef<PluginListenerHandle | null>(null);

const ultimoMovimiento = useRef(0);

const iniciandoSensor = useRef(false);

  const [objetoSeleccionado, setObjetoSeleccionado] =
    useState<Objeto | null>(null);

  const [descripcionSolicitud, setDescripcionSolicitud] =
    useState('');
  
  const [situacionHallazgo, setSituacionHallazgo] =
  useState('En posesion');

const [ubicacionHallazgo, setUbicacionHallazgo] =
  useState('');

const [coordenadas, setCoordenadas] = useState<{
  latitud: number;
  longitud: number;
  precision_gps?: number | null;
} | null>(null);

const [obteniendoGPS, setObteniendoGPS] =
  useState(false);  

  const [enviando, setEnviando] = useState(false);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  const desactivarAcelerometro = async () => {

  const listener = sensorMovimiento.current;

  sensorMovimiento.current = null;

  setSensorActivo(false);

  if (listener) {
    await listener.remove();
  }

};

const activarAcelerometro = async () => {

  if (
    sensorMovimiento.current ||
    iniciandoSensor.current
  ) return;

  if (!Capacitor.isNativePlatform()) {

    mostrarMensaje(
      'Esta función está disponible en la aplicación móvil.'
    );

    return;
  }

  iniciandoSensor.current = true;

  try {

    // Solicitar permiso cuando el sistema lo requiera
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

        mostrarMensaje(
          'No se concedió permiso para detectar movimiento.'
        );

        return;
      }
    }

    sensorMovimiento.current =
      await Motion.addListener('accel', (evento) => {

        const aceleracion =
          evento.accelerationIncludingGravity;

        if (!aceleracion) return;

        const { x, y, z } = aceleracion;

        if (![x, y, z].every(Number.isFinite)) return;

        const intensidad = Math.sqrt(
          x * x +
          y * y +
          z * z
        );

        const ahora = Date.now();

        // Detectar una agitación suficientemente fuerte
        if (
          intensidad > 25 &&
          ahora - ultimoMovimiento.current > 2500 &&
          !document.hidden
        ) {

          ultimoMovimiento.current = ahora;

          void desactivarAcelerometro();

          navigate('/mobile/publicar');

        }

      });

    setSensorActivo(true);

    mostrarMensaje(
      'Acelerómetro activado. Agita el teléfono para reportar.'
    );

  } catch (error) {

    console.error('Error del acelerómetro:', error);

    mostrarMensaje(
      'No se pudo activar el sensor de movimiento.'
    );

  } finally {

    iniciandoSensor.current = false;

  }

};

useIonViewDidLeave(() => {

  void desactivarAcelerometro();

});

useEffect(() => {

  return () => {

    void sensorMovimiento.current?.remove();

    sensorMovimiento.current = null;

  };

}, []);

  const cargarObjetos = async () => {

    try {

      const respuesta = await peticionMovil('/api/objetos');

      if (!respuesta.ok) {
        throw new Error('Error al cargar objetos');
      }

      const datos = await respuesta.json();

      setObjetos(datos);

    } catch (error) {

      console.error(error);
      mostrarMensaje('No se pudieron cargar los objetos.');

    } finally {

      setCargando(false);

    }
  };

  useEffect(() => {

  const parametros = new URLSearchParams(location.search);

  const buscar = parametros.get('buscar');

  if (buscar !== null) {
    setBusqueda(buscar);
    setCategoria('Todos');
  }

  cargarObjetos();

}, [location.key, location.search]);

  // BUSCAR Y FILTRAR OBJETOS
  const objetosFiltrados = objetos.filter((objeto) => {

    const texto = busqueda.toLowerCase();

    const coincideTexto =
      objeto.nombre.toLowerCase().includes(texto) ||
      objeto.descripcion.toLowerCase().includes(texto) ||
      objeto.ubicacion.toLowerCase().includes(texto);

    const coincideCategoria =
      categoria === 'Todos' ||
      objeto.categoria === categoria;

    return (
      coincideTexto &&
      coincideCategoria &&
      objeto.estado !== 'Entregado'
    );
  });

  const obtenerUbicacionGPS = async () => {

  if (obteniendoGPS) return;

  setObteniendoGPS(true);

  try {

    const permisos = await Geolocation.checkPermissions();

    if (
      permisos.location !== 'granted' &&
      permisos.coarseLocation !== 'granted'
    ) {

      const nuevosPermisos =
        await Geolocation.requestPermissions();

      if (
        nuevosPermisos.location !== 'granted' &&
        nuevosPermisos.coarseLocation !== 'granted'
      ) {

        mostrarMensaje(
          'Debes permitir el acceso a la ubicación.'
        );

        return;
      }
    }

    const posicion = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    });

    setCoordenadas({
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
      precision_gps: posicion.coords.accuracy
    });

    mostrarMensaje(
      'Ubicación GPS obtenida correctamente.'
    );

  } catch (error) {

    console.error('Error GPS:', error);

    mostrarMensaje(
      'No se pudo obtener la ubicación. Comprueba que el GPS esté activado.'
    );

  } finally {

    setObteniendoGPS(false);

  }
};

  // ABRIR SOLICITUD
  const abrirSolicitud = (objeto: Objeto) => {

  setObjetoSeleccionado(objeto);

  setDescripcionSolicitud('');

  setSituacionHallazgo('En posesion');

  setUbicacionHallazgo('');

  setCoordenadas(null);

};

const enviarSolicitud = async () => {

  if (
    !objetoSeleccionado ||
    enviando ||
    obteniendoGPS
  ) return;

  const esHallazgo =
    objetoSeleccionado.tipo === 'Perdido';

  if (descripcionSolicitud.trim().length < 10) {

    mostrarMensaje(
      'Escribe una descripción de al menos 10 caracteres.'
    );

    return;
  }

  if (esHallazgo && !ubicacionHallazgo.trim()) {

    mostrarMensaje(
      'Indica dónde encontraste el objeto.'
    );

    return;
  }

  setEnviando(true);

  try {

    const respuesta = await peticionMovil(
      '/api/solicitudes',
      {
        method: 'POST',

        body: JSON.stringify({

          objeto_id: objetoSeleccionado.id,

          descripcion: descripcionSolicitud.trim(),

          situacion_hallazgo: esHallazgo
            ? situacionHallazgo
            : null,

          ubicacion_hallazgo: esHallazgo
            ? ubicacionHallazgo.trim()
            : null,

          latitud: esHallazgo
            ? coordenadas?.latitud ?? null
            : null,

          longitud: esHallazgo
            ? coordenadas?.longitud ?? null
            : null,

          precision_gps: esHallazgo
            ? coordenadas?.precision_gps ?? null
            : null

        })
      }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {

      mostrarMensaje(
        datos.mensaje ||
        datos.message ||
        'No se pudo enviar la solicitud.'
      );

      return;
    }

    setObjetoSeleccionado(null);

    setDescripcionSolicitud('');

    setUbicacionHallazgo('');

    setCoordenadas(null);

    mostrarMensaje(
      esHallazgo
        ? '¡Hallazgo reportado correctamente!'
        : '¡Reclamación enviada correctamente!'
    );

    await cargarObjetos();

  } catch (error) {

    console.error(error);

    mostrarMensaje(
      'Error al conectar con el servidor.'
    );

  } finally {

    setEnviando(false);

  }
};

  // CERRAR SESIÓN MÓVIL
  const cerrarSesion = async () => {

    try {

      const respuesta = await peticionMovil(
        '/api/logout',
        {
          method: 'POST'
        }
      );

      if (!respuesta.ok && respuesta.status !== 401) {

        mostrarMensaje('No se pudo cerrar la sesión.');
        return;

      }

      eliminarTokenMovil();
      cerrarSesionLocal();

      navigate('/mobile/login', {
        replace: true
      });

    } catch (error) {

      console.error(error);
      mostrarMensaje('No se pudo conectar con el servidor.');

    }
  };

  return (
    <IonPage>

      {/* ENCABEZADO */}

      <IonHeader>

        <IonToolbar className="mobile-toolbar">

          <IonTitle>BUSCATEC</IonTitle>

          <IonButtons slot="end">

            <IonButton
              aria-label="Cerrar sesión"
              onClick={cerrarSesion}
            >
              <IonIcon
                slot="icon-only"
                icon={logOutOutline}
              />
            </IonButton>

          </IonButtons>

        </IonToolbar>

      </IonHeader>

      <IonContent className="mobile-home-content">

        {/* BIENVENIDA */}

        <section className="mobile-hero">

          <span>COMUNIDAD ESTUDIANTIL</span>

          <h1>Hola, {usuario?.name}</h1>

          <p>
            Encuentra tus pertenencias y ayuda a otros
            estudiantes a recuperar las suyas.
          </p>

          <IonButton
            expand="block"
            color="light"
            onClick={() =>
              navigate('/mobile/publicar')
            }
          >

            <IonIcon
              slot="start"
              icon={addCircleOutline}
            />

            Reportar un objeto

          </IonButton>

          {/* MIS SOLICITUDES */}

<IonButton
  expand="block"
  fill="outline"
  color="light"
  onClick={() =>
    navigate('/mobile/solicitudes')
  }
>
  <IonIcon
    slot="start"
    icon={clipboardOutline}
  />

  Mis solicitudes

</IonButton>

{/* MIS PUBLICACIONES */}

<IonButton
  expand="block"
  fill="outline"
  color="light"
  onClick={() =>
    navigate('/mobile/mis-publicaciones')
  }
>
  <IonIcon
    slot="start"
    icon={albumsOutline}
  />

  Mis publicaciones

</IonButton>

{/* MENSAJES */}

<IonButton
  expand="block"
  fill="outline"
  color="light"
  onClick={() =>
    navigate('/mobile/chat')
  }
>
  <IonIcon
    slot="start"
    icon={chatbubblesOutline}
  />

  Mensajes

</IonButton>

</section>

<div className="sensor-movimiento">

  <IonIcon icon={phonePortraitOutline} />

  <div className="sensor-movimiento-info">

    <strong>Reporte rápido</strong>

    <p>
      Agita tu teléfono para reportar un objeto.
    </p>

  </div>

  <IonToggle
    aria-label="Activar reporte rápido"
    checked={sensorActivo}
    onIonChange={(e) => {

      if (e.detail.checked) {

        void activarAcelerometro();

      } else {

        void desactivarAcelerometro();

      }

    }}
  />

</div>

        {/* BUSCADOR */}

        <section className="mobile-search">

          <h2>Buscar objetos</h2>

          <IonSearchbar
            value={busqueda}
            placeholder="Mochila, celular, libreta..."
            onIonInput={(e) =>
              setBusqueda(e.detail.value || '')
            }
            debounce={200}
          />

          <div className="mobile-categories">

            {categorias.map((item) => (

              <IonChip
                key={item}
                color={
                  categoria === item
                    ? 'primary'
                    : 'medium'
                }
                outline={categoria !== item}
                onClick={() => setCategoria(item)}
              >
                {item}
              </IonChip>

            ))}

          </div>

        </section>

        {/* PUBLICACIONES */}

        <section className="mobile-objects">

          <h2>Objetos publicados</h2>

          {cargando ? (

            <div className="mobile-empty">

              <IonSpinner name="crescent" />

              <p>Cargando objetos...</p>

            </div>

          ) : objetosFiltrados.length === 0 ? (

            <div className="mobile-empty">

              <IonIcon icon={searchOutline} />

              <h3>No encontramos objetos</h3>

              <p>
                Intenta otra búsqueda o registra un reporte.
              </p>

            </div>

          ) : (

            objetosFiltrados.map((objeto) => (

              <IonCard
                key={objeto.id}
                className="mobile-object-card"
              >

                <div className="mobile-image-container">

                  {objeto.imagen ? (

                    <IonImg
                      src={`${API_URL}/storage/${objeto.imagen}`}
                      className="mobile-object-image"
                      alt={objeto.nombre}
                    />

                  ) : (

                    <div className="mobile-no-image">

                      <IonIcon icon={imageOutline} />

                      <span>Sin fotografía</span>

                    </div>

                  )}

                </div>

                <IonCardHeader>

                  <div className="mobile-card-top">

                    <IonBadge
                      color={
                        objeto.tipo === 'Encontrado'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {objeto.tipo}
                    </IonBadge>

                    <span>{objeto.categoria}</span>

                  </div>

                  <IonCardTitle>
                    {objeto.nombre}
                  </IonCardTitle>

                </IonCardHeader>

                <IonCardContent>

                  <p>{objeto.descripcion}</p>

                  <p className="mobile-location">

                    <IonIcon icon={locationOutline} />

                    {objeto.ubicacion}

                  </p>

                  <small>
                    Publicación #{objeto.numero_publicacion}
                  </small>

                  {objeto.latitud != null &&
  objeto.longitud != null && (

    <IonButton
      expand="block"
      fill="outline"
      onClick={() => {
        void desactivarAcelerometro();
        setObjetoOrientacion(objeto);
      }}
    >

      <IonIcon
        slot="start"
        icon={compassOutline}
      />

      Consultar ubicación y orientación

    </IonButton>

)}

                  {objeto.estado === 'En revisión' && (

                    <p className="mobile-review">
                      Objeto en proceso de verificación
                    </p>

                  )}

                  {Number(objeto.user_id) !== Number(usuario?.id) &&
  objeto.estado !== 'Entregado' && (

                    <IonButton
                      expand="block"
                      color={
                        objeto.tipo === 'Encontrado'
                          ? 'success'
                          : 'primary'
                      }
                      onClick={() =>
                        abrirSolicitud(objeto)
                      }
                    >

                      <IonIcon
                        slot="start"
                        icon={handLeftOutline}
                      />

                      {objeto.tipo === 'Encontrado'
                        ? 'Este objeto es mío'
                        : 'Encontré este objeto'}

                    </IonButton>

                  )}

                  {Number(objeto.user_id) === Number(usuario?.id) && (

                    <p className="mobile-own-post">
                      Tu publicación
                    </p>

                  )}

                </IonCardContent>

              </IonCard>

            ))

          )}

        </section>

        {/* FORMULARIO DE SOLICITUD */}

        <IonModal
          isOpen={objetoSeleccionado !== null}
          onDidDismiss={() =>
            setObjetoSeleccionado(null)
          }
        >

          <IonHeader>

            <IonToolbar color="primary">

              <IonTitle>Enviar solicitud</IonTitle>

              <IonButtons slot="end">

                <IonButton
                  disabled={enviando}
                  onClick={() =>
                    setObjetoSeleccionado(null)
                  }
                >
                  Cerrar
                </IonButton>

              </IonButtons>

            </IonToolbar>

          </IonHeader>

          <IonContent className="ion-padding">

            <h2>{objetoSeleccionado?.nombre}</h2>

            <p>

              {objetoSeleccionado?.tipo === 'Encontrado'
                ? 'Describe características que permitan comprobar que el objeto te pertenece.'
                : 'Indica dónde encontraste el objeto y cómo puede recuperarse.'}

            </p>
            
            {objetoSeleccionado?.tipo === 'Perdido' && (

  <div className="hallazgo-form">

    <h3>¿Qué ocurrió con el objeto?</h3>

    <IonRadioGroup
      value={situacionHallazgo}
      onIonChange={(e) =>
        setSituacionHallazgo(e.detail.value)
      }
    >

      <IonItem>
        <IonRadio value="En posesion">
          Lo tengo conmigo
        </IonRadio>
      </IonItem>

      <IonItem>
        <IonRadio value="Localizado">
          Sé dónde se encuentra
        </IonRadio>
      </IonItem>

      <IonItem>
        <IonRadio value="Entregado a seguridad">
          Lo entregué a seguridad
        </IonRadio>
      </IonItem>

    </IonRadioGroup>

    <IonInput
      label="Ubicación del hallazgo"
      labelPlacement="stacked"
      fill="outline"
      maxlength={255}
      placeholder="Ej. Biblioteca, edificio A"
      value={ubicacionHallazgo}
      onIonInput={(e) =>
        setUbicacionHallazgo(e.detail.value || '')
      }
    />

    <div className="gps-container">

      <h3>Ubicación GPS</h3>

      <p>
        Si estás en el lugar del hallazgo,
        puedes adjuntar tu ubicación actual.
      </p>

      <IonButton
        expand="block"
        fill="outline"
        disabled={obteniendoGPS || enviando}
        onClick={obtenerUbicacionGPS}
      >

        <IonIcon
          slot="start"
          icon={navigateOutline}
        />

        {obteniendoGPS
          ? 'Obteniendo ubicación...'
          : 'Obtener ubicación GPS'}

      </IonButton>

      {coordenadas && (

        <div className="gps-success">

          <IonIcon icon={checkmarkCircleOutline} />

          <strong>Ubicación registrada</strong>

          <p>
            Latitud: {coordenadas.latitud.toFixed(6)}
          </p>

          <p>
            Longitud: {coordenadas.longitud.toFixed(6)}
          </p>

          {coordenadas.precision_gps != null ? (

  <p>
    Precisión aproximada:
    {' '}
    {coordenadas.precision_gps.toFixed(1)} metros
  </p>

) : (

  <p>
    Ubicación seleccionada manualmente en el mapa.
  </p>

)}
          <IonButton
            fill="clear"
            color="danger"
            disabled={enviando}
            onClick={() => setCoordenadas(null)}
          >
            Quitar ubicación
          </IonButton>

        </div>

      )}

    </div>

  </div>

)}
           {objetoSeleccionado && (

  <div className="solicitud-mapa">

    <h3>
      {objetoSeleccionado.tipo === 'Encontrado'
        ? 'Lugar donde se encontró'
        : 'Última ubicación reportada'}
    </h3>

    <p className="solicitud-mapa-texto">
      {objetoSeleccionado.ubicacion}
    </p>

    {objetoSeleccionado.latitud != null &&
     objetoSeleccionado.longitud != null ? (

      <MapaUbicacion
        soloLectura={true}
        coordenadas={{
          latitud: Number(objetoSeleccionado.latitud),
          longitud: Number(objetoSeleccionado.longitud)
        }}
      />

    ) : (

      <p className="ubicacion-no-disponible">
        Esta publicación no tiene una ubicación
        registrada en el mapa.
      </p>

    )}

  </div>

)}

<IonTextarea
  label="Información de la solicitud"
  labelPlacement="stacked"
  fill="outline"
  autoGrow
  maxlength={2000}
  value={descripcionSolicitud}
  placeholder="Escribe aquí los detalles..."
  onIonInput={(e) =>
    setDescripcionSolicitud(
      e.detail.value || ''
    )
  }
/>

<IonButton
  expand="block"
  className="ion-margin-top"
  disabled={enviando}
  onClick={enviarSolicitud}
>

  {enviando
    ? 'Enviando...'
    : 'Enviar solicitud'}

</IonButton>

</IonContent>

</IonModal>
        
        <IonModal
  isOpen={objetoOrientacion !== null}
  onDidDismiss={() => setObjetoOrientacion(null)}
>

  <IonHeader>

    <IonToolbar color="primary">

      <IonTitle>
        Giroscopio 
      </IonTitle>

      <IonButtons slot="end">

        <IonButton
          onClick={() =>
            setObjetoOrientacion(null)
          }
        >
          Cerrar
        </IonButton>

      </IonButtons>

    </IonToolbar>

  </IonHeader>

  <IonContent className="ion-padding">

    <h2>{objetoOrientacion?.nombre}</h2>

    <p>{objetoOrientacion?.ubicacion}</p>

    {objetoOrientacion &&
      objetoOrientacion.latitud != null &&
      objetoOrientacion.longitud != null && (

        <OrientacionObjeto
         
        />

    )}

  </IonContent>

</IonModal>

        <IonToast
          isOpen={toastAbierto}
          message={mensaje}
          duration={3000}
          position="bottom"
          onDidDismiss={() => setToastAbierto(false)}
        />

      </IonContent>

    </IonPage>
  );
};

export default MobileHome;