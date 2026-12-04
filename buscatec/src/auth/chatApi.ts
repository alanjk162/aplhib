import { Capacitor } from '@capacitor/core';

import { peticionMovil } from './mobileApi';
import { peticionWeb } from './webApi';

export const peticionChat = async (
  ruta: string,
  opciones: RequestInit = {}
) => {

  const esMovil =
    Capacitor.isNativePlatform() ||
    window.location.pathname.startsWith('/mobile/');

  const respuesta = esMovil
    ? await peticionMovil(ruta, opciones)
    : await peticionWeb(ruta, opciones);

  const datos = await respuesta.json();

  if (!respuesta.ok) {

    throw new Error(
      datos.mensaje ||
      datos.message ||
      'No se pudo completar la operación.'
    );

  }

  return datos;

};