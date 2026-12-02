import { useState, useRef } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import MapaUbicacion from '../../components/MapaUbicacion';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonCard,
  IonCardContent,
  IonBadge,
  IonToast,
  IonImg
} from '@ionic/react';

import {
  arrowBackOutline,
  cameraOutline,
  trashOutline,
  searchOutline,
  cloudUploadOutline,
  navigateOutline,
checkmarkCircleOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import { peticionMovil } from '../../auth/mobileApi';

import './MobilePublicar.css';

interface Objeto {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  ubicacion: string;
  tipo: string;
  estado: string;
}

const MobilePublicar: React.FC = () => {

  const navigate = useNavigate();

  const archivoInput = useRef<HTMLInputElement>(null);

  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('Escolares');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [tipo, setTipo] = useState('Perdido');

  const [archivo, setArchivo] = useState<File | null>(null);
  const [imagen, setImagen] = useState<string | null>(null);

  const [coincidencias, setCoincidencias] = useState<Objeto[]>([]);

  const [procesando, setProcesando] = useState(false);
  const [coordenadas, setCoordenadas] = useState<{
  latitud: number;
  longitud: number;
  precision_gps?: number | null;
} | null>(null);

const [obteniendoGPS, setObteniendoGPS] =
  useState(false);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  const obtenerUbicacionGPS = async () => {

  if (obteniendoGPS) return;

  setObteniendoGPS(true);

  try {

    let permisos = await Geolocation.checkPermissions();

    if (
      permisos.location !== 'granted' &&
      permisos.coarseLocation !== 'granted'
    ) {
      permisos = await Geolocation.requestPermissions();
    }

    if (
      permisos.location !== 'granted' &&
      permisos.coarseLocation !== 'granted'
    ) {
      mostrarMensaje('Debes permitir el acceso a la ubicación.');
      return;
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

    mostrarMensaje('Ubicación obtenida correctamente.');

  } catch (error) {

    console.error('Error GPS:', error);

    mostrarMensaje(
      'No se pudo obtener la ubicación. Activa el GPS.'
    );

  } finally {

    setObteniendoGPS(false);

  }
};

  const seleccionarImagen = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {

    const foto = e.target.files?.[0];

    if (!foto) return;

    if (![
      'image/jpeg',
      'image/png',
      'image/webp'
    ].includes(foto.type)) {
      mostrarMensaje('Selecciona una imagen JPG, PNG o WEBP.');
      return;
    }

    if (foto.size > 5 * 1024 * 1024) {
      mostrarMensaje('La fotografía no debe superar los 5 MB.');
      return;
    }

    setArchivo(foto);

    const lector = new FileReader();

    lector.onload = () => {
      setImagen(lector.result as string);
    };

    lector.readAsDataURL(foto);
  };

  // ELIMINAR FOTOGRAFÍA
  const quitarImagen = () => {

    setArchivo(null);
    setImagen(null);

    if (archivoInput.current) {
      archivoInput.current.value = '';
    }
  };

  // VALIDAR FORMULARIO
  const validarFormulario = () => {

    if (
      !nombre.trim() ||
      !descripcion.trim() ||
      !ubicacion.trim()
    ) {
      mostrarMensaje('Completa todos los campos obligatorios.');
      return false;
    }

    return true;
  };

  // NORMALIZAR TEXTO PARA BUSCAR COINCIDENCIAS
  const normalizar = (texto: string) => {

    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim();

  };

  // BUSCAR OBJETOS SIMILARES
  const buscarCoincidencias = async () => {

    if (procesando || !validarFormulario()) return;

    setProcesando(true);
    setCoincidencias([]);

    try {

      const respuesta = await peticionMovil('/api/objetos');

      if (!respuesta.ok) {
        throw new Error('Error al consultar objetos');
      }

      const objetos: Objeto[] = await respuesta.json();

      const palabras = normalizar(nombre)
        .split(/\s+/)
        .filter((palabra) => palabra.length >= 3);

      const similares = objetos.filter((objeto) => {

        const nombreObjeto = normalizar(objeto.nombre);

        const coincideNombre =
          nombreObjeto === normalizar(nombre) ||
          palabras.some(
            (palabra) => nombreObjeto.includes(palabra)
          );

        return (
          objeto.estado !== 'Entregado' &&
          objeto.categoria === categoria &&
          coincideNombre
        );

      });

      setCoincidencias(similares);

      if (similares.length === 0) {

        await guardarPublicacion();

      } else {

        mostrarMensaje(
          'Encontramos publicaciones similares. Revísalas antes de continuar.'
        );

      }

    } catch (error) {

      console.error(error);

      mostrarMensaje('No se pudieron buscar coincidencias.');

    } finally {

      setProcesando(false);

    }
  };

  // GUARDAR PUBLICACIÓN EN MARIADB
  const guardarPublicacion = async () => {

  if (!validarFormulario() || obteniendoGPS) return;

  setProcesando(true);

  try {

    const formulario = new FormData();

    formulario.append('nombre', nombre.trim());
    formulario.append('categoria', categoria);
    formulario.append('descripcion', descripcion.trim());
    formulario.append('ubicacion', ubicacion.trim());
    formulario.append('tipo', tipo);

    // Enviar ubicación seleccionada en el mapa
    if (coordenadas) {

      formulario.append(
        'latitud',
        String(coordenadas.latitud)
      );

      formulario.append(
        'longitud',
        String(coordenadas.longitud)
      );

      // Enviar precisión únicamente si se utilizó el GPS
      if (coordenadas.precision_gps != null) {

        formulario.append(
          'precision_gps',
          String(coordenadas.precision_gps)
        );

      }
    }

    // Enviar fotografía
    if (archivo) {
      formulario.append('imagen', archivo);
    }

    const respuesta = await peticionMovil(
      '/api/objetos',
      {
        method: 'POST',
        body: formulario
      }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {

      mostrarMensaje(
        Object.values(datos.errors || {})
          .flat()
          .join(' ') ||
        datos.mensaje ||
        datos.message ||
        'No se pudo registrar el objeto.'
      );

      return;
    }

    navigate('/mobile/home', {
      replace: true
    });

  } catch (error) {

    console.error(error);

    mostrarMensaje('Error al conectar con el servidor.');

  } finally {

    setProcesando(false);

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

          <IonTitle>Reportar objeto</IonTitle>

        </IonToolbar>

      </IonHeader>

      <IonContent className="mobile-publicar-content">

        <div className="mobile-publicar-container">

          <h1>Nuevo reporte</h1>

          <p>
            Proporciona la información del objeto perdido
            o encontrado.
          </p>

          <div className="mobile-publicar-form">

            <h3>Tipo de reporte</h3>

            <IonSegment
              value={tipo}
              onIonChange={(e) => {
                setTipo(String(e.detail.value));
                setCoincidencias([]);
              }}
            >

              <IonSegmentButton value="Perdido">
                <IonLabel>Perdí un objeto</IonLabel>
              </IonSegmentButton>

              <IonSegmentButton value="Encontrado">
                <IonLabel>Encontré un objeto</IonLabel>
              </IonSegmentButton>

            </IonSegment>

            <IonInput
              label="Nombre del objeto"
              labelPlacement="stacked"
              fill="outline"
              maxlength={150}
              placeholder="Ej. Mochila negra"
              value={nombre}
              onIonInput={(e) => {
                setNombre(e.detail.value || '');
                setCoincidencias([]);
              }}
            />

            <IonSelect
              label="Categoría"
              labelPlacement="stacked"
              fill="outline"
              value={categoria}
              onIonChange={(e) => {
                setCategoria(e.detail.value);
                setCoincidencias([]);
              }}
            >

              <IonSelectOption value="Electrónicos">
                Electrónicos
              </IonSelectOption>

              <IonSelectOption value="Escolares">
                Escolares
              </IonSelectOption>

              <IonSelectOption value="Accesorios">
                Accesorios
              </IonSelectOption>

            </IonSelect>

            <IonTextarea
              label="Descripción"
              labelPlacement="stacked"
              fill="outline"
              autoGrow
              placeholder="Describe las características del objeto"
              value={descripcion}
              onIonInput={(e) =>
                setDescripcion(e.detail.value || '')
              }
            />

            <IonInput
              label="Ubicación"
              labelPlacement="stacked"
              fill="outline"
              maxlength={255}
              placeholder="Ej. Biblioteca, edificio A"
              value={ubicacion}
              onIonInput={(e) =>
                setUbicacion(e.detail.value || '')
              }
            />

<div className="publicar-gps">

  <h3>
    {tipo === 'Perdido'
      ? '¿Dónde perdiste el objeto?'
      : '¿Dónde encontraste el objeto?'}
  </h3>

  <p>
    Selecciona el lugar en el mapa o utiliza
    tu ubicación actual.
  </p>

  <MapaUbicacion
    coordenadas={coordenadas}
    onChange={setCoordenadas}
  />

  <IonButton
    expand="block"
    fill="outline"
    disabled={obteniendoGPS || procesando}
    onClick={obtenerUbicacionGPS}
  >

    <IonIcon
      slot="start"
      icon={navigateOutline}
    />

    {obteniendoGPS
      ? 'Obteniendo ubicación...'
      : 'Usar mi ubicación actual'}

  </IonButton>

  {coordenadas && (

    <div className="publicar-gps-success">

      <IonIcon icon={checkmarkCircleOutline} />

      <strong>Ubicación seleccionada</strong>

      <p>
        Puedes mover el marcador para ajustar
        el lugar exacto del reporte.
      </p>

      <IonButton
        expand="block"
        color="danger"
        fill="clear"
        disabled={procesando}
        onClick={() => setCoordenadas(null)}
      >

        Quitar ubicación

      </IonButton>

    </div>

  )}

</div>
            <h3>Fotografía (opcional)</h3>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              ref={archivoInput}
              onChange={seleccionarImagen}
            />

            {imagen ? (

              <div className="mobile-preview">

                <IonImg src={imagen} />

                <IonButton
                  expand="block"
                  fill="outline"
                  color="danger"
                  onClick={quitarImagen}
                >

                  <IonIcon
                    slot="start"
                    icon={trashOutline}
                  />

                  Eliminar fotografía

                </IonButton>

              </div>

            ) : (

              <div
                className="mobile-upload"
                role="button"
                tabIndex={0}
                onClick={() =>
                  archivoInput.current?.click()
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    archivoInput.current?.click();
                  }
                }}
              >

                <IonIcon icon={cameraOutline} />

                <strong>Agregar fotografía</strong>

                <span>JPG, PNG o WEBP · Máximo 5 MB</span>

              </div>

            )}

            <IonButton
              expand="block"
              disabled={procesando || obteniendoGPS}
              onClick={buscarCoincidencias}
            >

              <IonIcon
                slot="start"
                icon={searchOutline}
              />

              {procesando
                ? 'Procesando...'
                : 'Buscar coincidencias y publicar'}

            </IonButton>

          </div>

          {/* POSIBLES COINCIDENCIAS */}

          {coincidencias.length > 0 && (

            <div className="mobile-coincidencias">

              <h2>Posibles coincidencias</h2>

              <p>
                Revisa si alguno de estos objetos corresponde
                a tu reporte.
              </p>

              {coincidencias.map((objeto) => (

                <IonCard key={objeto.id}>

                  <IonCardContent>

                    <IonBadge
                      color={
                        objeto.tipo === 'Encontrado'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {objeto.tipo}
                    </IonBadge>

                    <h2>{objeto.nombre}</h2>

                    <p>{objeto.descripcion}</p>

                    <p>
                      <strong>Ubicación:</strong>{' '}
                      {objeto.ubicacion}
                    </p>

                    <IonButton
                      expand="block"
                      fill="outline"
                      onClick={() =>
                        navigate(
                          '/mobile/home?buscar=' +
                          encodeURIComponent(objeto.nombre)
                        )
                      }
                    >
                      Consultar publicación
                    </IonButton>

                  </IonCardContent>

                </IonCard>

              ))}

              <IonButton
                expand="block"
                color="medium"
                fill="outline"
                disabled={procesando}
                onClick={guardarPublicacion}
              >

                <IonIcon
                  slot="start"
                  icon={cloudUploadOutline}
                />

                Ninguno coincide, publicar mi objeto

              </IonButton>

            </div>

          )}

        </div>

        <IonToast
          isOpen={toastAbierto}
          message={mensaje}
          duration={3500}
          onDidDismiss={() => setToastAbierto(false)}
        />

      </IonContent>

    </IonPage>

  );
};

export default MobilePublicar;