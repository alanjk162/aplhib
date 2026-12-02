const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

let tokenMovil: string | null = null;

export const guardarTokenMovil = (token: string) => {
  tokenMovil = token;
};

export const obtenerTokenMovil = () => {
  return tokenMovil;
};

export const eliminarTokenMovil = () => {
  tokenMovil = null;
};

export const peticionMovil = async (
  ruta: string,
  opciones: RequestInit = {}
) => {
  const headers = new Headers(opciones.headers);

  headers.set('Accept', 'application/json');

  if (
    opciones.body &&
    !(opciones.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const token = obtenerTokenMovil();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers,
    credentials: 'omit'
  });
};