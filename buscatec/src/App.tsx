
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

setupIonicReact();

const App: React.FC = () => {
  const usuario = useUsuario();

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
    usuario ? (
      <Home />
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>


          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
  path="/solicitudes"
  element={
    usuario && ['verificador', 'admin'].includes(usuario.role) ? (
      <Solicitudes />
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
