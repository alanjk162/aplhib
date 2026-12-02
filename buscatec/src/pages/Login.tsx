import { useState } from 'react';

import {
  IonPage,
  IonContent,
  IonInput,
  IonButton,
  IonIcon,
  IonText,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonToast,
} from '@ionic/react';

import {
  shieldCheckmarkOutline,
  settingsOutline,
  mailOutline,
  lockClosedOutline,
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';

import { obtenerCsrf, peticionWeb } from '../auth/webApi';
import { guardarUsuario } from '../auth/session';

import './Login.css';

const Login: React.FC = () => {

  const navigate = useNavigate();

  const [tipoAcceso, setTipoAcceso] = useState<
    'verificador' | 'admin'
  >('verificador');

  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);

  const [mostrarToast, setMostrarToast] = useState(false);
  const [mensajeToast, setMensajeToast] = useState('');

  // Mostrar mensajes
  const mostrarMensaje = (mensaje: string) => {
    setMensajeToast(mensaje);
    setMostrarToast(true);
  };

  // Iniciar sesión
  const iniciarSesion = async () => {

    if (!correo.trim() || !contrasena.trim()) {
      mostrarMensaje('Completa tu correo y contraseña.');
      return;
    }

    if (!correo.includes('@')) {
      mostrarMensaje('Ingresa un correo válido.');
      return;
    }

    if (cargando) return;

    setCargando(true);

    try {

      await obtenerCsrf();

      const respuesta = await peticionWeb('/login', {
        method: 'POST',
        body: JSON.stringify({
          email: correo.trim(),
          password: contrasena,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          Object.values(datos.errors || {})
            .flat()
            .join(' ') ||
          datos.message ||
          'Credenciales incorrectas.'
        );

        return;
      }

      // Verificar que el rol corresponda al acceso seleccionado
      if (datos.user.role !== tipoAcceso) {

        const cierre = await peticionWeb('/logout', {
          method: 'POST',
        });

        if (!cierre.ok) {
          mostrarMensaje('No se pudo cerrar la sesión. Inténtalo nuevamente.');
          return;
        }

        mostrarMensaje(
          'Tu cuenta no corresponde al tipo de acceso seleccionado.'
        );

        return;
      }

      // Guardar usuario autenticado
      guardarUsuario(datos.user);

      mostrarMensaje(`¡Bienvenido, ${datos.user.name}!`);

      navigate('/home', {
        replace: true,
      });

    } catch (error) {

      console.error('Error de autenticación:', error);

      mostrarMensaje(
        'No se pudo conectar con el servidor.'
      );

    } finally {

      setCargando(false);

    }
  };

  // Cambiar tipo de acceso
  const cambiarTipoAcceso = (
    tipo: 'verificador' | 'admin'
  ) => {

    setTipoAcceso(tipo);
    setCorreo('');
    setContrasena('');

  };

  return (
    <IonPage>
      <IonContent fullscreen className="login-content">

        <div className="login-container">

          {/* LOGOTIPO */}
          <div className="login-logo">

            <div className="login-logo-icon">
              <IonIcon icon={shieldCheckmarkOutline} />
            </div>

            <h1>BUSCATEC</h1>

            <p>Portal administrativo</p>

          </div>

          {/* TARJETA DE INICIO DE SESIÓN */}
          <div className="login-card">

            <h2>¡Bienvenido!</h2>

            <p className="login-subtitle">
              Selecciona tu tipo de acceso institucional.
            </p>

            {/* TIPOS DE ACCESO */}
            <IonSegment
              value={tipoAcceso}
              onIonChange={(e) => {

                const valor = e.detail.value;

                if (
                  valor === 'verificador' ||
                  valor === 'admin'
                ) {
                  cambiarTipoAcceso(valor);
                }

              }}
              className="login-segment"
            >

              <IonSegmentButton value="verificador">
                <IonIcon icon={shieldCheckmarkOutline} />
                <IonLabel>Verificador</IonLabel>
              </IonSegmentButton>

              <IonSegmentButton value="admin">
                <IonIcon icon={settingsOutline} />
                <IonLabel>Administrador</IonLabel>
              </IonSegmentButton>

            </IonSegment>

            {/* FORMULARIO */}
            <div className="login-form">

              <h3>
                {tipoAcceso === 'verificador'
                  ? 'Acceso de verificador'
                  : 'Acceso de administrador'}
              </h3>

              {/* CORREO */}
              <div className="login-field">

                <IonText color="medium">
                  Correo electrónico
                </IonText>

                <IonInput
                  type="email"
                  value={correo}
                  placeholder="Ingresa tu correo"
                  onIonInput={(e) =>
                    setCorreo(e.detail.value ?? '')
                  }
                >
                  <IonIcon
                    icon={mailOutline}
                    slot="start"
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
                    icon={lockClosedOutline}
                    slot="start"
                  />
                </IonInput>

              </div>

              {/* BOTÓN INGRESAR */}
              <IonButton
                expand="block"
                className="login-button"
                onClick={iniciarSesion}
                disabled={cargando}
              >
                {cargando ? 'Verificando...' : 'Ingresar'}
              </IonButton>

              {/* AVISO DE SEGURIDAD */}
              <p className="institutional-note">
                Acceso exclusivo para personal autorizado
                por la institución.
              </p>

            </div>

          </div>

          {/* PIE DE PÁGINA */}
          <p className="login-footer">
            BUSCATEC · Sistema administrativo de objetos
            perdidos y encontrados
          </p>

        </div>

        <IonToast
          isOpen={mostrarToast}
          message={mensajeToast}
          duration={3000}
          position="bottom"
          onDidDismiss={() => setMostrarToast(false)}
        />

      </IonContent>
    </IonPage>
  );
};

export default Login;