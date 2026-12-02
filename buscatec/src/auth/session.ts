import { useSyncExternalStore } from 'react';
import { peticionWeb } from './webApi';

export interface Usuario {
  id: number;
  name: string;
  email: string;
  role: 'usuario' | 'verificador' | 'admin';
}

let usuarioActual: Usuario | null = null;

const suscriptores = new Set<() => void>();

const notificarCambios = () => {
  suscriptores.forEach((callback) => callback());
};

const suscribir = (callback: () => void) => {
  suscriptores.add(callback);

  return () => {
    suscriptores.delete(callback);
  };
};

export const guardarUsuario = (usuario: Usuario) => {
  usuarioActual = usuario;
  notificarCambios();
};

export const obtenerUsuario = () => usuarioActual;

export const cerrarSesionLocal = () => {
  usuarioActual = null;
  notificarCambios();
};

export const estaAutenticado = () => {
  return usuarioActual !== null;
};

export const useUsuario = () => {
  return useSyncExternalStore(
    suscribir,
    obtenerUsuario,
    obtenerUsuario
  );
};

export const recuperarSesion = async (): Promise<void> => {
  try {
    const respuesta = await peticionWeb('/me');

    if (respuesta.ok) {
      const datos = await respuesta.json();
      guardarUsuario(datos.user);
    } else {
      cerrarSesionLocal();
    }
  } catch (error) {
    console.error('No se pudo recuperar la sesión:', error);
    cerrarSesionLocal();
  }
};