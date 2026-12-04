
import { useRef, useState, useEffect } from 'react';
import { useUsuario, cerrarSesionLocal } from '../auth/session';
import { obtenerCsrf, peticionWeb } from '../auth/webApi';
import { useNavigate } from 'react-router-dom';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonSearchbar,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonBadge,
  IonButton,
  IonChip,
  IonIcon,
  IonText,
  IonModal,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonItem,
  IonLabel,
  IonToast,
  IonImg,
  IonButtons
} from '@ionic/react';
import {
  addCircleOutline,
  imageOutline,
  logOutOutline,
  createOutline,
  clipboardOutline,
  chatbubblesOutline,
  trashOutline
} from 'ionicons/icons';
import './Home.css';

interface Objeto {
  id: number;
  numero_publicacion: number;
  user_id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  ubicacion: string;
  estado: string;
  imagen?: string;
}

const categorias = [
  'Todos',
  'Electrónicos',
  'Escolares',
  'Accesorios'
];

const Home: React.FC = () => {
  const usuario = useUsuario();
  const navigate = useNavigate();
  const [objetos, setObjetos] = useState<Objeto[]>([]);
  useEffect(() => {

  const cargarObjetos = async () => {
    try {
      const respuesta = await fetch(
        'http://localhost:8000/api/objetos'
      );

      if (!respuesta.ok) {
        throw new Error('Error al obtener los objetos');
      }

      const datos = await respuesta.json();

      const objetosGuardados: Objeto[] = datos.map((objeto: any) => ({
        id: objeto.id,
        nombre: objeto.nombre,
        categoria: objeto.categoria,
        descripcion: objeto.descripcion,
        ubicacion: objeto.ubicacion,
        estado: objeto.tipo,
        imagen: objeto.imagen
  ? `http://localhost:8000/storage/${objeto.imagen}`
  : undefined
      }));

      setObjetos(objetosGuardados);

    } catch (error) {
      console.error('Error al cargar objetos:', error);
      mostrarMensaje('No se pudieron cargar las publicaciones.');
    }
  };

  cargarObjetos();

}, []);

  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [objetoEditando, setObjetoEditando] = useState<number | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState('Escolares');
  const [estado, setEstado] = useState('Perdido');

  const [imagen, setImagen] = useState<string | null>(null);
  const archivoInputRef = useRef<HTMLInputElement>(null);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  const objetosFiltrados = objetos.filter((objeto) => {
    const texto = busqueda.toLowerCase();

    const coincideTexto =
      objeto.nombre.toLowerCase().includes(texto) ||
      objeto.descripcion.toLowerCase().includes(texto) ||
      objeto.ubicacion.toLowerCase().includes(texto);

    const coincideCategoria =
      categoria === 'Todos' || objeto.categoria === categoria;

    return coincideTexto && coincideCategoria;
  });

  // Seleccionar y cargar fotografía
  const seleccionarImagen = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const archivo = event.target.files?.[0];

    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      mostrarMensaje('Selecciona un archivo de imagen válido.');
      event.target.value = '';
      return;
    }

    const maximoBytes = 5 * 1024 * 1024;

    if (archivo.size > maximoBytes) {
      mostrarMensaje('La imagen debe pesar menos de 5 MB.');
      event.target.value = '';
      return;
    }

    const lector = new FileReader();

    lector.onload = () => {
      if (typeof lector.result === 'string') {
        setImagen(lector.result);
      }
    };

    lector.onerror = () => {
      mostrarMensaje('No se pudo cargar la imagen.');
    };

    lector.readAsDataURL(archivo);
  };

  // Quitar fotografía
  const quitarImagen = () => {
    setImagen(null);

    if (archivoInputRef.current) {
      archivoInputRef.current.value = '';
    }
  };

  // Limpiar formulario
  const limpiarFormulario = () => {
    setNombre('');
    setDescripcion('');
    setUbicacion('');
    setNuevaCategoria('Escolares');
    setEstado('Perdido');
    quitarImagen();
  };

const registrarObjeto = async () => {
  if (
    !nombre.trim() ||
    !descripcion.trim() ||
    !ubicacion.trim()
  ) {
    mostrarMensaje('Completa todos los campos obligatorios.');
    return;
  }

  try {
    const formulario = new FormData();

    formulario.append('nombre', nombre.trim());
    formulario.append('categoria', nuevaCategoria);
    formulario.append('descripcion', descripcion.trim());
    formulario.append('ubicacion', ubicacion.trim());
    formulario.append('tipo', estado);

    // Enviar fotografía únicamente si es nueva
    if (imagen && imagen.startsWith('data:')) {
      const respuestaImagen = await fetch(imagen);
      const archivoBlob = await respuestaImagen.blob();

      formulario.append(
        'imagen',
        archivoBlob,
        'fotografia.jpg'
      );
    }

    // Determinar si estamos editando o publicando
    const editando = objetoEditando !== null;

    const url = editando
      ? `http://localhost:8000/api/objetos/${objetoEditando}`
      : 'http://localhost:8000/api/objetos';

    // Laravel reconocerá la solicitud como PUT
    if (editando) {
      formulario.append('_method', 'PUT');
    }

    await obtenerCsrf();

    const xsrfToken = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
      ?.substring('XSRF-TOKEN='.length);

    const respuesta = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-XSRF-TOKEN': xsrfToken
          ? decodeURIComponent(xsrfToken)
          : ''
      },
      body: formulario
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      console.error('Error de Laravel:', datos);

      mostrarMensaje(
        datos.mensaje ||
        datos.message ||
        'No se pudo guardar el objeto.'
      );

      return;
    }

    const objetoGuardado: Objeto = {
      id: datos.objeto.id,
      numero_publicacion: datos.objeto.numero_publicacion,
      user_id: datos.objeto.user_id,
      nombre: datos.objeto.nombre,
      categoria: datos.objeto.categoria,
      descripcion: datos.objeto.descripcion,
      ubicacion: datos.objeto.ubicacion,
      estado: datos.objeto.tipo,
      imagen: datos.objeto.imagen
        ? `http://localhost:8000/storage/${datos.objeto.imagen}`
        : undefined
    };

    if (editando) {

      // Actualizar objeto existente
      setObjetos((anteriores) =>
        anteriores.map((objeto) =>
          objeto.id === objetoEditando
            ? objetoGuardado
            : objeto
        )
      );

    } else {

      // Agregar nueva publicación
      setObjetos((anteriores) => [
        objetoGuardado,
        ...anteriores
      ]);

    }

    limpiarFormulario();
    setObjetoEditando(null);
    setModalAbierto(false);

    setBusqueda('');
    setCategoria('Todos');

    mostrarMensaje(
      editando
        ? '¡Objeto actualizado correctamente!'
        : '¡Objeto publicado correctamente!'
    );

  } catch (error) {
    console.error('Error al guardar:', error);

    mostrarMensaje('No se pudo conectar con el servidor.');
  }
};

const eliminarObjeto = async (id: number) => {
  const confirmar = window.confirm(
    '¿Estás seguro de que deseas eliminar esta publicación?'
  );

  if (!confirmar) return;

  try {
    await obtenerCsrf();

    const respuesta = await peticionWeb(
      `/api/objetos/${id}`,
      {
        method: 'DELETE'
      }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(
        datos.mensaje ||
        datos.message ||
        'No se pudo eliminar el objeto.'
      );
      return;
    }

    setObjetos((anteriores) =>
      anteriores.filter((objeto) => objeto.id !== id)
    );

    mostrarMensaje('¡Objeto eliminado correctamente!');

  } catch (error) {
    console.error('Error al eliminar:', error);

    mostrarMensaje('No se pudo conectar con el servidor.');
  }
};

// Abrir formulario de edición
const editarObjeto = (objeto: Objeto) => {

  setObjetoEditando(objeto.id);

  setNombre(objeto.nombre);
  setNuevaCategoria(objeto.categoria);
  setDescripcion(objeto.descripcion);
  setUbicacion(objeto.ubicacion);
  setEstado(objeto.estado);
  setImagen(objeto.imagen || null);

  setModalAbierto(true);
};

const cerrarSesion = async () => {
  const confirmar = window.confirm(
    '¿Deseas cerrar sesión en BUSCATEC?'
  );

  if (!confirmar) return;

  try {
    await obtenerCsrf();

    const respuesta = await peticionWeb('/logout', {
      method: 'POST'
    });

    if (!respuesta.ok) {
      mostrarMensaje('No se pudo cerrar la sesión.');
      return;
    }

    cerrarSesionLocal();

    navigate('/login', {
      replace: true
    });

  } catch (error) {
    console.error('Error al cerrar sesión:', error);

    mostrarMensaje('No se pudo conectar con el servidor.');
  }
};

  return (
    <IonPage>
      <IonHeader>
  <IonToolbar className="admin-toolbar">

   <IonTitle>BUSCATEC</IonTitle>

<IonButtons slot="end">

  {/* SOLICITUDES */}

  {usuario && ['verificador', 'admin'].includes(usuario.role) && (

    <IonButton
      className="requests-button"
      onClick={() => navigate('/solicitudes')}
    >
      <IonIcon
        slot="start"
        icon={clipboardOutline}
      />

      Solicitudes

    </IonButton>

  )}

  {/* PUBLICACIONES PENDIENTES */}

  {usuario?.role === 'admin' && (

    <IonButton
      className="requests-button"
      onClick={() =>
        navigate('/publicaciones-pendientes')
      }
    >

      Publicaciones pendientes

    </IonButton>

  )}

  {/* MENSAJES */}

  {usuario && ['admin', 'verificador'].includes(usuario.role) && (

    <IonButton
      className="requests-button"
      onClick={() => navigate('/chat')}
    >

      <IonIcon
        slot="start"
        icon={chatbubblesOutline}
      />

      Mensajes

    </IonButton>

  )}


      <span className="admin-user">
        {usuario?.name}
      </span>

      <IonButton
        className="logout-button"
        onClick={cerrarSesion}
      >
        <IonIcon
          slot="start"
          icon={logOutOutline}
        />

        Cerrar sesión

      </IonButton>

    </IonButtons>

  </IonToolbar>
</IonHeader>

      <IonContent className="home-content">

        <section className="hero">
          <span className="hero-label">
            COMUNIDAD ESTUDIANTIL
          </span>

          <h1>¿Perdiste algo?</h1>

          <p>
            Encuentra tus pertenencias o ayuda a alguien
            a recuperar las suyas.
          </p>

          <IonButton
            expand="block"
            color="light"
            onClick={() => {
  limpiarFormulario();
  setObjetoEditando(null);
  setModalAbierto(true);
}}
          >
            <IonIcon
              slot="start"
              icon={addCircleOutline}
            />
            Publicar un objeto
          </IonButton>
        </section>

        {/* BUSCADOR */}
        <section className="search-section">
          <h2>Buscar objetos</h2>

          <IonSearchbar
            value={busqueda}
            onIonInput={(e) =>
              setBusqueda(e.detail.value || '')
            }
            placeholder="Ej. USB, libreta, mochila..."
            debounce={200}
          />

          <h3>Categorías</h3>

          <div className="categories">
            {categorias.map((item) => (
              <IonChip
                key={item}
                color={
                  categoria === item ? 'primary' : 'medium'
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
        <section className="objects-section">
          <div className="section-heading">
            <h2>Publicaciones recientes</h2>

            <IonBadge color="primary">
              {objetosFiltrados.length} objetos
            </IonBadge>
          </div>

          {objetosFiltrados.length > 0 ? (
            objetosFiltrados.map((objeto) => (
             <IonCard
  key={objeto.id}
  className="object-card"
>
  {/* FOTOGRAFÍA */}
  <div className="object-image-container">
    {objeto.imagen ? (
      <IonImg
        className="object-image"
        src={objeto.imagen}
        alt={`Fotografía de ${objeto.nombre}`}
      />
    ) : (
      <div className="object-no-image">
        Sin fotografía
      </div>
    )}
  </div>

  {/* INFORMACIÓN PRINCIPAL */}
  <IonCardHeader className="object-card-header">

    <div className="card-top">
      <IonBadge
        color={
          objeto.estado === 'Encontrado'
            ? 'success'
            : 'warning'
        }
      >
        {objeto.estado}
      </IonBadge>

      <span className="object-category">
        {objeto.categoria}
      </span>
    </div>

    <IonCardTitle className="object-title">
      {objeto.nombre}
    </IonCardTitle>

  </IonCardHeader>

  {/* DESCRIPCIÓN */}
  <IonCardContent className="object-card-content">

    <p className="object-description">
      {objeto.descripcion}
    </p>

    <p className="object-location">
      📍 {objeto.ubicacion}
    </p>
    {/* Número de publicación */}
<p className="object-number">
  Publicación #{objeto.numero_publicacion}
</p>

{/* Botones exclusivos para verificadores y administradores */}
{usuario && ['verificador', 'admin'].includes(usuario.role) && (
  <>
    <IonButton
      expand="block"
      fill="outline"
      color="primary"
      className="edit-button"
      onClick={() => editarObjeto(objeto)}
    >
      <IonIcon slot="start" icon={createOutline} />
      Editar publicación
    </IonButton>

    <IonButton
      expand="block"
      fill="outline"
      color="danger"
      className="delete-button"
      onClick={() => eliminarObjeto(objeto.id)}
    >
      <IonIcon slot="start" icon={trashOutline} />
      Eliminar publicación
    </IonButton>
  </>
)}

  </IonCardContent>
</IonCard>
            ))
          ) : (
            <IonText color="medium">
              <p className="empty-message">
                No encontramos objetos con esa búsqueda.
              </p>
            </IonText>
          )}
        </section>

        <footer className="home-footer">
          Buscatec · Ayudando a recuperar lo que importa.
        </footer>

        {/* MODAL PARA PUBLICAR */}
        <IonModal
  isOpen={modalAbierto}
  onDidDismiss={() => {
    setModalAbierto(false);
    setObjetoEditando(null);
    limpiarFormulario();
  }}
>
          <IonHeader>
            <IonToolbar color="primary">
              <IonTitle>
  {objetoEditando !== null
    ? 'Editar objeto'
    : 'Publicar objeto'}
</IonTitle>

              <IonButton
                slot="end"
                fill="clear"
                color="light"
                onClick={() => setModalAbierto(false)}
              >
                Cerrar
              </IonButton>
            </IonToolbar>
          </IonHeader>

          <IonContent className="ion-padding">
            <h2>Información del objeto</h2>

            <p>
              Completa los datos para publicar tu objeto.
            </p>

            <IonItem>
              <IonInput
                label="Nombre del objeto *"
                labelPlacement="stacked"
                placeholder="Ej. Mochila negra"
                value={nombre}
                onIonInput={(e) =>
                  setNombre(e.detail.value || '')
                }
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">
                Categoría *
              </IonLabel>

              <IonSelect
                value={nuevaCategoria}
                onIonChange={(e) =>
                  setNuevaCategoria(e.detail.value)
                }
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
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">
                Tipo de publicación *
              </IonLabel>

              <IonSelect
                value={estado}
                onIonChange={(e) =>
                  setEstado(e.detail.value)
                }
              >
                <IonSelectOption value="Perdido">
                  Perdí este objeto
                </IonSelectOption>

                <IonSelectOption value="Encontrado">
                  Encontré este objeto
                </IonSelectOption>
              </IonSelect>
            </IonItem>

            <IonItem>
              <IonTextarea
                label="Descripción *"
                labelPlacement="stacked"
                placeholder="Describe las características del objeto..."
                autoGrow={true}
                value={descripcion}
                onIonInput={(e) =>
                  setDescripcion(e.detail.value || '')
                }
              />
            </IonItem>

            <IonItem>
              <IonInput
                label="Ubicación *"
                labelPlacement="stacked"
                placeholder="Ej. Biblioteca"
                value={ubicacion}
                onIonInput={(e) =>
                  setUbicacion(e.detail.value || '')
                }
              />
            </IonItem>

            {/* CARGAR FOTOGRAFÍA */}
            <div className="image-upload-section">
              <p className="image-upload-title">
                Fotografía del objeto (opcional)
              </p>

              <input
                ref={archivoInputRef}
                className="image-file-input"
                type="file"
                accept="image/*"
                onChange={seleccionarImagen}
              />

              <IonButton
                expand="block"
                fill="outline"
                onClick={() =>
                  archivoInputRef.current?.click()
                }
              >
                <IonIcon
                  slot="start"
                  icon={imageOutline}
                />
                Seleccionar fotografía
              </IonButton>

              <p className="image-help">
                Puedes elegir una imagen de tu dispositivo.
                En un teléfono, el selector puede ofrecer
                cámara o galería.
              </p>

              {/* VISTA PREVIA */}
              {imagen && (
                <div className="image-preview-container">
                  <IonImg
                    className="image-preview"
                    src={imagen}
                    alt="Vista previa del objeto"
                  />

                  <IonButton
                    expand="block"
                    fill="clear"
                    color="danger"
                    onClick={quitarImagen}
                  >
                    <IonIcon
                      slot="start"
                      icon={trashOutline}
                    />
                    Quitar fotografía
                  </IonButton>
                </div>
              )}
            </div>

            <p className="form-note">
              * Los campos marcados son obligatorios.
              La fotografía es opcional y debe pesar
              máximo 5 MB.
            </p>

            <IonButton
  expand="block"
  className="ion-margin-top"
  onClick={registrarObjeto}
>
  {objetoEditando !== null
    ? 'Guardar cambios'
    : 'Registrar publicación'}
</IonButton>

            <IonButton
              expand="block"
              fill="outline"
              color="medium"
              onClick={limpiarFormulario}
            >
              Limpiar formulario
            </IonButton>
          </IonContent>
        </IonModal>

        {/* MENSAJES */}
        <IonToast
          isOpen={toastAbierto}
          message={mensaje}
          duration={2500}
          position="bottom"
          color={
            mensaje.startsWith('¡')
              ? 'success'
              : 'warning'
          }
          onDidDismiss={() => setToastAbierto(false)}
        />

      </IonContent>
    </IonPage>
  );
};

export default Home;
