const API_URL = 'http://localhost:8000';

// Obtener el valor de una cookie
const obtenerCookie = (nombre: string): string => {
  const cookie = document.cookie
    .split('; ')
    .find((fila) => fila.startsWith(`${nombre}=`));

  return cookie
    ? decodeURIComponent(cookie.substring(nombre.length + 1))
    : '';
};

// Solicitar protección CSRF
export const obtenerCsrf = async () => {
  const respuesta = await fetch(
    `${API_URL}/sanctum/csrf-cookie`,
    {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    }
  );

  if (!respuesta.ok) {
    throw new Error('No se pudo obtener la protección CSRF.');
  }
};

// Realizar peticiones autenticadas
export const peticionWeb = async (
  ruta: string,
  opciones: RequestInit = {}
) => {
  const metodo = (opciones.method || 'GET').toUpperCase();

  const headers = new Headers(opciones.headers);

  headers.set('Accept', 'application/json');

  if (opciones.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD'].includes(metodo)) {
    headers.set('X-XSRF-TOKEN', obtenerCookie('XSRF-TOKEN'));
  }

  return fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers,
    credentials: 'include',
  });
};