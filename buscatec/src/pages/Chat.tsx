import { useEffect, useRef, useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonButtons,
  IonBackButton,
  IonSearchbar,
  IonModal,
  IonInput,
  IonFooter,
  IonToast,
  useIonViewWillEnter,
  useIonViewDidLeave
} from '@ionic/react';

import {
  addOutline,
  sendOutline,
  chatbubblesOutline,
  closeOutline,
  checkmarkOutline,
  checkmarkDoneOutline
} from 'ionicons/icons';

import { peticionChat } from '../auth/chatApi';
import { useUsuario } from '../auth/session';

import './Chat.css';

interface UsuarioChat {
  id: number;
  name: string;
  role: string;
}

interface Mensaje {
  id: number;
  remitente_id: number;
  mensaje: string;
  leido_en: string | null;
  created_at: string;
}

interface Conversacion {
  id: number;
  usuario_uno: UsuarioChat;
  usuario_dos: UsuarioChat;
  ultimo_mensaje?: Mensaje | null;
  no_leidos: number;
}

const Chat: React.FC = () => {

  const usuario = useUsuario();

  const [conversaciones, setConversaciones] =
    useState<Conversacion[]>([]);

  const [usuarios, setUsuarios] =
    useState<UsuarioChat[]>([]);

  const [seleccionada, setSeleccionada] =
    useState<Conversacion | null>(null);

  const [mensajes, setMensajes] =
    useState<Mensaje[]>([]);

  const [buscar, setBuscar] = useState('');

  const [texto, setTexto] = useState('');

  const [buscadorAbierto, setBuscadorAbierto] =
    useState(false);

  const [enviando, setEnviando] =
    useState(false);

  const [aviso, setAviso] = useState('');

  const [visible, setVisible] = useState(false);

  const finalChat = useRef<HTMLDivElement>(null);

  const esMovil =
    window.location.pathname.startsWith('/mobile/');

  // CARGAR CONVERSACIONES

  const cargarConversaciones = async () => {

    try {

      const datos = await peticionChat(
        '/api/chat/conversaciones'
      );

      setConversaciones(datos);

    } catch (error) {

      console.error(error);

    }
  };

  // BUSCAR USUARIOS

  const buscarUsuarios = async (valor: string) => {

    try {

      const datos = await peticionChat(
        `/api/chat/usuarios?buscar=${encodeURIComponent(valor)}`
      );

      setUsuarios(datos);

    } catch (error) {

      setAviso('No se pudieron cargar los usuarios.');

    }
  };

  // OBTENER EL OTRO PARTICIPANTE

  const obtenerParticipante = (
    conversacion: Conversacion
  ) => {

    return Number(conversacion.usuario_uno.id) ===
      Number(usuario?.id)

      ? conversacion.usuario_dos
      : conversacion.usuario_uno;

  };

  // INICIAR CONVERSACION

  const iniciarConversacion = async (
    persona: UsuarioChat
  ) => {

    try {

      const datos = await peticionChat(
        '/api/chat/conversaciones',
        {
          method: 'POST',
          body: JSON.stringify({
            usuario_id: persona.id
          })
        }
      );

      setBuscadorAbierto(false);

      abrirConversacion(datos);

      void cargarConversaciones();

    } catch (error) {

      setAviso('No se pudo iniciar la conversación.');

    }
  };

  // ABRIR CHAT

  const abrirConversacion = (
    conversacion: Conversacion
  ) => {

    setMensajes([]);
    setTexto('');
    setSeleccionada(conversacion);

  };

  // ACTUALIZAR CONVERSACIONES

  useIonViewWillEnter(() => {

    setVisible(true);

    void cargarConversaciones();

  });

  useIonViewDidLeave(() => {

    setVisible(false);

    setSeleccionada(null);

    setBuscadorAbierto(false);

  });

  useEffect(() => {

    if (!visible) return;

    const intervalo = window.setInterval(() => {

      void cargarConversaciones();

    }, 3000);

    return () => window.clearInterval(intervalo);

  }, [visible]);

  // ACTUALIZAR MENSAJES DEL CHAT ABIERTO

  const conversacionId = seleccionada?.id;

  useEffect(() => {

    if (!visible || !conversacionId) return;

    let cancelado = false;
    let consultando = false;

    const cargarMensajes = async () => {

      if (consultando) return;

      consultando = true;

      try {

        const datos: Mensaje[] =
          await peticionChat(
            `/api/chat/conversaciones/${conversacionId}/mensajes`
          );

        if (cancelado) return;

        setMensajes(datos);

        const pendientes = datos.filter(m =>
          Number(m.remitente_id) !== Number(usuario?.id) &&
          !m.leido_en
        );

        if (pendientes.length > 0) {

          await peticionChat(
            `/api/chat/conversaciones/${conversacionId}/leidos`,
            {
              method: 'PUT',
              body: JSON.stringify({
                hasta_id: pendientes[pendientes.length - 1].id
              })
            }
          );

        }

      } catch (error) {

        console.error(error);

      } finally {

        consultando = false;

      }
    };

    void cargarMensajes();

    const intervalo = window.setInterval(() => {

      void cargarMensajes();

    }, 3000);

    return () => {

      cancelado = true;

      window.clearInterval(intervalo);

    };

  }, [visible, conversacionId, usuario?.id]);

  // ENVIAR MENSAJE

  const enviarMensaje = async () => {

    if (!seleccionada || !texto.trim() || enviando) {
      return;
    }

    setEnviando(true);

    try {

      const datos: Mensaje = await peticionChat(
        `/api/chat/conversaciones/${seleccionada.id}/mensajes`,
        {
          method: 'POST',
          body: JSON.stringify({
            mensaje: texto.trim()
          })
        }
      );

      setMensajes(anterior =>
        anterior.some(m => m.id === datos.id)
          ? anterior
          : [...anterior, datos]
      );

      setTexto('');

      void cargarConversaciones();

    } catch (error) {

      setAviso(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar el mensaje.'
      );

    } finally {

      setEnviando(false);

    }
  };

  // DESPLAZARSE AL ULTIMO MENSAJE

  const ultimoId = mensajes[mensajes.length - 1]?.id;

  useEffect(() => {

    finalChat.current?.scrollIntoView({
      behavior: 'smooth'
    });

  }, [ultimoId]);

  const nombreRol = (rol: string) => {

    if (rol === 'admin') return 'Administrador';

    if (rol === 'verificador') return 'Verificador';

    return 'Estudiante';

  };

  const hora = (fecha: string) => {

    return new Date(fecha).toLocaleTimeString(
      'es-MX',
      {
        hour: '2-digit',
        minute: '2-digit'
      }
    );

  };

  const conversacionesFiltradas =
    conversaciones.filter(c =>
      obtenerParticipante(c).name
        .toLowerCase()
        .includes(buscar.toLowerCase())
    );

  return (

    <IonPage>

      <IonHeader>

        <IonToolbar color="primary">

          <IonButtons slot="start">

            <IonBackButton
              defaultHref={
                esMovil ? '/mobile/home' : '/home'
              }
            />

          </IonButtons>

          <IonTitle>Mensajes</IonTitle>

          <IonButtons slot="end">

            <IonButton
              onClick={() => {

                setBuscadorAbierto(true);

                void buscarUsuarios('');

              }}
            >

              <IonIcon icon={addOutline} />

            </IonButton>

          </IonButtons>

        </IonToolbar>

      </IonHeader>

      <IonContent className="chat-contenido">

        <IonSearchbar
          placeholder="Buscar conversación"
          value={buscar}
          onIonInput={e =>
            setBuscar(e.detail.value || '')
          }
        />

        {conversacionesFiltradas.length === 0 && (

          <div className="chat-vacio">

            <IonIcon icon={chatbubblesOutline} />

            <h2>No hay conversaciones</h2>

            <p>
              Presiona el botón + para enviar
              un mensaje a otro usuario.
            </p>

          </div>

        )}

        {conversacionesFiltradas.map(c => {

          const persona = obtenerParticipante(c);

          return (

            <button
              className="chat-contacto"
              key={c.id}
              onClick={() => abrirConversacion(c)}
            >

              <div className="chat-avatar">

                {persona.name.charAt(0).toUpperCase()}

              </div>

              <div className="chat-contacto-info">

                <strong>{persona.name}</strong>

                <small>{nombreRol(persona.role)}</small>

                <p>
                  {c.ultimo_mensaje?.mensaje ||
                    'Inicia una conversación'}
                </p>

              </div>

              <div className="chat-contacto-datos">

                {c.ultimo_mensaje && (

                  <small>
                    {hora(c.ultimo_mensaje.created_at)}
                  </small>

                )}

                {c.no_leidos > 0 && (

                  <span className="chat-no-leidos">
                    {c.no_leidos}
                  </span>

                )}

              </div>

            </button>

          );

        })}

        {/* BUSCADOR DE USUARIOS */}

        <IonModal
          isOpen={buscadorAbierto}
          onDidDismiss={() =>
            setBuscadorAbierto(false)
          }
        >

          <IonHeader>

            <IonToolbar color="primary">

              <IonTitle>Nuevo mensaje</IonTitle>

              <IonButtons slot="end">

                <IonButton
                  onClick={() =>
                    setBuscadorAbierto(false)
                  }
                >

                  <IonIcon icon={closeOutline} />

                </IonButton>

              </IonButtons>

            </IonToolbar>

          </IonHeader>

          <IonContent className="chat-contenido">

            <IonSearchbar
              placeholder="Buscar por nombre"
              debounce={350}
              onIonInput={e =>
                buscarUsuarios(e.detail.value || '')
              }
            />

            {usuarios.map(persona => (

              <button
                className="chat-contacto"
                key={persona.id}
                onClick={() =>
                  iniciarConversacion(persona)
                }
              >

                <div className="chat-avatar">

                  {persona.name.charAt(0).toUpperCase()}

                </div>

                <div className="chat-contacto-info">

                  <strong>{persona.name}</strong>

                  <small>
                    {nombreRol(persona.role)}
                  </small>

                </div>

              </button>

            ))}

          </IonContent>

        </IonModal>

        {/* CONVERSACION PRIVADA */}

        <IonModal
          isOpen={seleccionada !== null}
          onDidDismiss={() => {

            setSeleccionada(null);

            void cargarConversaciones();

          }}
        >

          <IonHeader>

            <IonToolbar color="primary">

              <IonTitle>

                {seleccionada
                  ? obtenerParticipante(seleccionada).name
                  : 'Conversación'}

              </IonTitle>

              <IonButtons slot="end">

                <IonButton
                  disabled={enviando}
                  onClick={() => setSeleccionada(null)}
                >

                  <IonIcon icon={closeOutline} />

                </IonButton>

              </IonButtons>

            </IonToolbar>

          </IonHeader>

          <IonContent className="chat-fondo">

            <div className="chat-mensajes">

              {mensajes.map(m => {

                const propio =
                  Number(m.remitente_id) ===
                  Number(usuario?.id);

                return (

                  <div
                    key={m.id}
                    className={`chat-burbuja ${
                      propio ? 'propio' : 'recibido'
                    }`}
                  >

                    <p>{m.mensaje}</p>

                    <div className="chat-hora">

                      {hora(m.created_at)}

                      {propio && (

                        <IonIcon
                          icon={
                            m.leido_en
                              ? checkmarkDoneOutline
                              : checkmarkOutline
                          }
                        />

                      )}

                    </div>

                  </div>

                );

              })}

              <div ref={finalChat} />

            </div>

          </IonContent>

          <IonFooter>

            <div className="chat-escribir">

              <IonInput
                placeholder="Escribe un mensaje..."
                value={texto}
                maxlength={3000}
                disabled={enviando}
                onIonInput={e =>
                  setTexto(e.detail.value || '')
                }
                onKeyDown={e => {

                  if (e.key === 'Enter') {

                    e.preventDefault();

                    void enviarMensaje();

                  }

                }}
              />

              <IonButton
                disabled={!texto.trim() || enviando}
                onClick={enviarMensaje}
              >

                <IonIcon icon={sendOutline} />

              </IonButton>

            </div>

          </IonFooter>

        </IonModal>

        <IonToast
          isOpen={aviso !== ''}
          message={aviso}
          duration={3000}
          onDidDismiss={() => setAviso('')}
        />

      </IonContent>

    </IonPage>

  );

};

export default Chat;