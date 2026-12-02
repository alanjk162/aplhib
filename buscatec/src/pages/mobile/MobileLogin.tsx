import { useState } from 'react';

import {
  IonPage,
  IonContent,
  IonInput,
  IonButton,
  IonIcon,
  IonText,
  IonToast
} from '@ionic/react';

import {
  personOutline,
  mailOutline,
  lockClosedOutline,
  searchOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import {
  peticionMovil,
  guardarTokenMovil
} from '../../auth/mobileApi';

import { guardarUsuario } from '../../auth/session';

import '../Login.css';
import './MobileLogin.css';

const MobileLogin: React.FC = () => {

  const navigate = useNavigate();

  const [modoRegistro, setModoRegistro] = useState(false);

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');

  const [cargando, setCargando] = useState(false);

  const [mensaje, setMensaje] = useState('');
  const [toastAbierto, setToastAbierto] = useState(false);

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setToastAbierto(true);
  };

  // Iniciar sesión o registrar estudiante
  const iniciarSesion = async () => {

    if (cargando) return;

    if (!correo.trim() || !contrasena.trim()) {
      mostrarMensaje('Completa todos los campos.');
      return;
    }

    if (!correo.includes('@')) {
      mostrarMensaje('Ingresa un correo electrónico válido.');
      return;
    }

    if (modoRegistro) {

      if (!nombre.trim()) {
        mostrarMensaje('Ingresa tu nombre completo.');
        return;
      }

      if (contrasena.length < 8) {
        mostrarMensaje(
          'La contraseña debe tener al menos 8 caracteres.'
        );
        return;
      }

      if (contrasena !== confirmarContrasena) {
        mostrarMensaje('Las contraseñas no coinciden.');
        return;
      }
    }

    setCargando(true);

    try {

      const ruta = modoRegistro
        ? '/api/register'
        : '/api/login';

      const respuesta = await peticionMovil(ruta, {
        method: 'POST',

        body: JSON.stringify(
          modoRegistro
            ? {
                name: nombre.trim(),
                email: correo.trim(),
                password: contrasena,
                password_confirmation: confirmarContrasena
              }
            : {
                email: correo.trim(),
                password: contrasena
              }
        )
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {

        mostrarMensaje(
          Object.values(datos.errors || {})
            .flat()
            .join(' ') ||
          datos.message ||
          'No se pudo completar la solicitud.'
        );

        return;
      }

      if (datos.user.role !== 'usuario') {
        mostrarMensaje(
          'Esta aplicación es exclusiva para estudiantes.'
        );
        return;
      }

      // Guardar autenticación móvil
      guardarTokenMovil(datos.token);
      guardarUsuario(datos.user);

      mostrarMensaje(
        `¡Bienvenido, ${datos.user.name}!`
      );

      navigate('/mobile/home', {
        replace: true
      });

    } catch (error) {

      console.error(error);

      mostrarMensaje(
        'No se pudo conectar con el servidor.'
      );

    } finally {

      setCargando(false);

    }
  };

  return (
    <IonPage>

      <IonContent fullscreen className="login-content">

        <div className="login-container">

          {/* LOGOTIPO */}

          <div className="login-logo">

            <div className="login-logo-icon">
              <IonIcon icon={searchOutline} />
            </div>

            <h1>BUSCATEC</h1>

            <p>Encuentra lo que has perdido</p>

          </div>

          <div className="login-card">

            <h2>
              {modoRegistro
                ? 'Crear cuenta'
                : '¡Bienvenido!'}
            </h2>

            <p className="login-subtitle">

              {modoRegistro
                ? 'Únete a nuestra comunidad estudiantil.'
                : 'Inicia sesión para encontrar tus pertenencias.'}

            </p>

            <div className="login-form">

              {/* NOMBRE */}

              {modoRegistro && (

                <div className="login-field">

                  <IonText color="medium">
                    Nombre completo
                  </IonText>

                  <IonInput
                    value={nombre}
                    placeholder="Ingresa tu nombre"
                    onIonInput={(e) =>
                      setNombre(e.detail.value ?? '')
                    }
                  >
                    <IonIcon
                      slot="start"
                      icon={personOutline}
                    />
                  </IonInput>

                </div>

              )}

              {/* CORREO */}

              <div className="login-field">

                <IonText color="medium">
                  Correo electrónico
                </IonText>

                <IonInput
                  type="email"
                  value={correo}
                  placeholder="correo@ejemplo.com"
                  onIonInput={(e) =>
                    setCorreo(e.detail.value ?? '')
                  }
                >
                  <IonIcon
                    slot="start"
                    icon={mailOutline}
                  />
                </IonInput>

              </div>

              {/* CONTRASEÑA */}

              <div className="login-field">

                <IonText color="medium">
                  Contraseña
                </IonText>

                <IonInput
                  type="password"
                  value={contrasena}
                  placeholder="Ingresa tu contraseña"
                  onIonInput={(e) =>
                    setContrasena(e.detail.value ?? '')
                  }
                >
                  <IonIcon
                    slot="start"
                    icon={lockClosedOutline}
                  />
                </IonInput>

              </div>

              {/* CONFIRMAR CONTRASEÑA */}

              {modoRegistro && (

                <div className="login-field">

                  <IonText color="medium">
                    Confirmar contraseña
                  </IonText>

                  <IonInput
                    type="password"
                    value={confirmarContrasena}
                    placeholder="Repite tu contraseña"
                    onIonInput={(e) =>
                      setConfirmarContrasena(
                        e.detail.value ?? ''
                      )
                    }
                  >
                    <IonIcon
                      slot="start"
                      icon={lockClosedOutline}
                    />
                  </IonInput>

                </div>

              )}

              {/* BOTÓN PRINCIPAL */}

              <IonButton
                expand="block"
                className="login-button"
                disabled={cargando}
                onClick={iniciarSesion}
              >

                {cargando
                  ? 'Procesando...'
                  : modoRegistro
                    ? 'Crear cuenta'
                    : 'Iniciar sesión'}

              </IonButton>

              {/* CAMBIAR ENTRE REGISTRO Y LOGIN */}

              <div className="mobile-register">

                <p>

                  {modoRegistro
                    ? '¿Ya tienes cuenta?'
                    : '¿Todavía no tienes cuenta?'}

                </p>

                <IonButton
                  fill="clear"
                  disabled={cargando}
                  onClick={() => {
                    setModoRegistro(!modoRegistro);
                    setContrasena('');
                    setConfirmarContrasena('');
                  }}
                >

                  {modoRegistro
                    ? 'Inicia sesión'
                    : 'Regístrate'}

                </IonButton>

              </div>

            </div>

          </div>

          <p className="login-footer">

            BUSCATEC · Comunidad estudiantil

          </p>

        </div>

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

export default MobileLogin;