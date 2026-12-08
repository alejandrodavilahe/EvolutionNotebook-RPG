// Las claves de texto que el catalogo y los tipos exigen: una seccion por clase de id.
// La pieza de Textos escribe los valores; esta lista dice cuales tienen que existir.
import {
  ARTES, BENDICIONES, BIOMAS, CLIMAS, CONCEPTOS, DIRECCIONES, ENEMIGOS, ENFERMEDADES, ITEMS,
  LUGARES, MUTACIONES, OPORTUNIDADES, RANURAS, RECETAS, SEGUIDORES, SENDEROS, TERRENOS, TROFEOS,
} from './ids'
import { MOTIVOS_RECHAZO, ORIGENES_COMBATE, TIPOS_CAUSA_MUERTE, TIPOS_SUCESO } from '../tipos'

export const CLAVES_DE_TEXTO: Record<string, readonly string[]> = {
  item: ITEMS, receta: RECETAS, enemigo: ENEMIGOS, bioma: BIOMAS, lugar: LUGARES,
  sendero: SENDEROS, clima: CLIMAS, oportunidad: OPORTUNIDADES, enfermedad: ENFERMEDADES,
  concepto: CONCEPTOS, trofeo: TROFEOS, seguidor: SEGUIDORES, bendicion: BENDICIONES,
  mutacion: MUTACIONES, arte: ARTES, terreno: TERRENOS, ranura: RANURAS, direccion: DIRECCIONES,
  // `causa.<tipo>` admite el parametro de su causa: {enfermedad}, {enemigo} o {clima}.
  causa: TIPOS_CAUSA_MUERTE, origen: ORIGENES_COMBATE,
  suceso: TIPOS_SUCESO, rechazo: MOTIVOS_RECHAZO,
  // Textos propios de un id que el prototipo traia (core/world.py:125-137 y :45-51): el aviso
  // de cada clima, para el suceso `clima_aviso`, y la descripcion de cada oportunidad, para
  // `avisto_oportunidad`. Van al final para no mover las secciones de arriba.
  aviso_clima: CLIMAS, descripcion_oportunidad: OPORTUNIDADES,
}
