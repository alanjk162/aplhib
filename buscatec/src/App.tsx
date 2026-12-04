
import { Route, Navigate } from 'react-router-dom';

import {
  IonApp,
  IonRouterOutlet,
  setupIonicReact,
} from '@ionic/react';

import { IonReactRouter } from '@ionic/react-router';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/palettes/dark.system.css';

import './theme/variables.css';

import Login from './pages/Login';
import Home from './pages/Home';
import Solicitudes from './pages/Solicitudes';
import { useEffect, useState } from 'react';
import { recuperarSesion, useUsuario } from './auth/session';
import { IonSpinner } from '@ionic/react';
import MobileLogin from './pages/mobile/MobileLogin';
import MobileHome from './pages/mobile/MobileHome';
import MobilePublicar from './pages/mobile/MobilePublicar';
import MobileSolicitudes from './pages/mobile/MobileSolicitudes';
import { obtenerTokenMovil } from './auth/mobileApi';
import { Capacitor } from '@capacitor/core';
import MobileMisPublicaciones from './pages/mobile/MobileMisPublicaciones';
import PublicacionesPendientes from './pages/PublicacionesPendientes';
import Chat from './pages/Chat';

setupIonicReact();

const App: React.FC = () => {
  const usuario = useUsuario();
  const esAplicacionMovil = Capacitor.isNativePlatform();
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useEffect(() => {
    let activo = true;

    const comprobarSesion = async () => {
      await recuperarSesion();

      if (activo) {
        setCargandoSesion(false);
      }
    };

    comprobarSesion();

    return () => {
      activo = false;
    };
  }, []);

  if (cargandoSesion) {
    return (
      <IonApp>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            gap: '15px',
          }}
        >
          <IonSpinner name="crescent" color="primary" />
          <p>Verificando sesión de BUSCATEC...</p>
        </div>
      </IonApp>
    );
  }

  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>

          <Route
            path="/login"
            element={<Login />}
          />

         <Route
  path="/home"
  element={
    usuario &&
    ['verificador', 'admin'].includes(usuario.role) ? (
      <Home />
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

{/* CHAT WEB */}

<Route
  path="/chat"
  element={
    usuario &&
    ['admin', 'verificador'].includes(usuario.role)
      ? <Chat />
      : <Navigate to="/login" replace />
  }
/>

{/* CHAT MOVIL */}

<Route
  path="/mobile/chat"
  element={
    usuario && usuario.role === 'usuario'
      ? <Chat />
      : <Navigate to="/mobile/login" replace />
  }
/>

{/* Solicitudes de administradores y verificadores */}
<Route
  path="/solicitudes"
  element={
    usuario &&
    ['verificador', 'admin'].includes(usuario.role) ? (
      <Solicitudes />
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

<Route
  path="/publicaciones-pendientes"
  element={
    usuario && usuario.role === 'admin'
      ? <PublicacionesPendientes />
      : <Navigate to="/login" replace />
  }
/>

<Route
  path="/mobile/mis-publicaciones"
  element={
    usuario?.role === 'usuario' && obtenerTokenMovil() ? (
      <MobileMisPublicaciones />
    ) : (
      <Navigate to="/mobile/login" replace />
    )
  }
/>

          <Route
  path="/"
  element={
    <Navigate
      to={esAplicacionMovil ? '/mobile/login' : '/login'}
      replace
    />
  }
/>

          {/* Inicio de sesión móvil */}
<Route
  path="/mobile/login"
  element={
    usuario?.role === 'usuario' && obtenerTokenMovil() ? (
      <Navigate to="/mobile/home" replace />
    ) : (
      <MobileLogin />
    )
  }
/>

{/* Pantalla principal móvil */}
<Route
  path="/mobile/home"
  element={
    usuario?.role === 'usuario' && obtenerTokenMovil() ? (
      <MobileHome />
    ) : (
      <Navigate to="/mobile/login" replace />
    )
  }
/>

<Route
  path="/mobile/publicar"
  element={
    usuario?.role === 'usuario' && obtenerTokenMovil() ? (
      <MobilePublicar />
    ) : (
      <Navigate to="/mobile/login" replace />
    )
  }
/>

<Route
  path="/mobile/solicitudes"
  element={
    usuario?.role === 'usuario' && obtenerTokenMovil() ? (
      <MobileSolicitudes />
    ) : (
      <Navigate to="/mobile/login" replace />
    )
  }
/>
          <Route
  path="*"
  element={
    <Navigate
      to={esAplicacionMovil ? '/mobile/login' : '/login'}
      replace
    />
  }
/>

        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
