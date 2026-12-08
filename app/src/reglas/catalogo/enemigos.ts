import type { Enemigo, EnemigoId, EnfermedadId, ItemId, Seguidor, SeguidorId, TrofeoId } from '../tipos'

// core/world.py:68-123 y los cinco que el prototipo escribia sueltos (main.py:248, :399, :595,
// core/world.py:306). `contagia` sustituye a la subcadena del nombre (core/player.py:292-297).

type B = [ItemId, number, number]
const botin = (...b: B[]) => b.map(([item, min, max]) => ({ item, min, max }))
const VENENO = { enfermedad: 'envenenamiento' as EnfermedadId, prob: 0.4 }
const INFECCION = { enfermedad: 'infeccion' as EnfermedadId, prob: 0.3 }

function e(id: EnemigoId, dano: number, vida: number, b: B[], extra: Partial<Enemigo> = {}): Enemigo {
  return { id, dano, vida, botin: botin(...b), ...extra }
}
const lobo = { trofeo: 'lobo' as TrofeoId, seguidor: 'lobo' as SeguidorId }
const oso = { trofeo: 'oso' as TrofeoId }

const LISTA: Enemigo[] = [
  // Selva Tropical
  e('jaguar', 25, 55, [['carne_cruda', 10, 20], ['piel', 1, 2], ['colmillo', 1, 2]], { trofeo: 'jaguar' }),
  e('anaconda', 18, 45, [['carne_blanca', 5, 10], ['piel_escamosa', 1, 2]], { contagia: VENENO }),
  e('rana_dardo', 5, 10, [['veneno', 1, 2]], { contagia: VENENO }),
  // Sabana
  e('leon_salvaje', 30, 65, [['carne_cruda', 15, 25], ['piel', 1, 2], ['huesos', 1, 3]]),
  e('hiena_moteada', 20, 35, [['carne_dura', 5, 15], ['huesos', 1, 2]], { contagia: INFECCION }),
  e('mamba_negra', 15, 20, [['veneno', 1, 2], ['piel_escamosa', 1, 1]], { contagia: VENENO }),
  // Pradera
  e('bufalo_solitario', 35, 80, [['carne_cruda', 25, 40], ['piel', 2, 3], ['cuerno', 1, 2]], { trofeo: 'bufalo', seguidor: 'bufalo' }),
  e('perro_salvaje', 12, 25, [['carne_dura', 5, 10], ['huesos', 1, 1]], { contagia: INFECCION, seguidor: 'perro_salvaje' }),
  e('serpiente_cascabel', 10, 15, [['veneno', 1, 1], ['piel_escamosa', 1, 1]], { contagia: VENENO }),
  // Desierto
  e('escorpion_gigante', 12, 20, [['carne_blanca', 3, 8], ['caparazon', 1, 2], ['veneno', 0, 1]], { contagia: VENENO }),
  e('coyote', 15, 25, [['carne_cruda', 4, 10], ['piel', 1, 1], ['huesos', 1, 1]]),
  e('cobra_real', 18, 25, [['veneno', 1, 2], ['piel_escamosa', 1, 1]], { contagia: VENENO }),
  // Taiga
  e('alce_enojado', 28, 75, [['carne_cruda', 20, 35], ['piel', 2, 2], ['cuerno', 1, 2]]),
  e('lobo_gris', 20, 30, [['carne_cruda', 8, 15], ['piel', 1, 2], ['huesos', 1, 2]], lobo),
  e('oso_pardo', 35, 70, [['carne_cruda', 15, 30], ['piel', 1, 2], ['grasa', 2, 3]], oso),
  // Matorral
  e('lince', 18, 30, [['carne_cruda', 5, 12], ['piel', 1, 2], ['huesos', 1, 1]], { seguidor: 'lince' }),
  e('jabali_salvaje', 25, 45, [['carne_dura', 15, 25], ['piel', 1, 1], ['grasa', 1, 1]], { contagia: INFECCION }),
  e('vibora', 12, 15, [['veneno', 1, 1], ['piel_escamosa', 1, 1]], { contagia: VENENO }),
  // Bosque Templado
  e('oso_negro', 25, 60, [['carne_cruda', 10, 20], ['piel', 1, 1], ['grasa', 1, 2]], oso),
  e('jabali', 20, 40, [['carne_dura', 10, 20], ['piel', 1, 2], ['huesos', 1, 2]], { contagia: INFECCION }),
  e('lobo_solitario', 18, 30, [['carne_cruda', 5, 10], ['piel', 1, 2], ['huesos', 1, 2]], lobo),
  // Tundra
  e('lobo_artico', 22, 40, [['carne_cruda', 8, 15], ['piel_invierno', 1, 2], ['huesos', 1, 2]], lobo),
  e('oso_polar', 40, 90, [['carne_cruda', 20, 40], ['piel_invierno', 2, 3], ['grasa', 3, 4]], oso),
  e('zorro_artico', 12, 20, [['carne_blanca', 3, 6], ['piel_invierno', 1, 2]], { contagia: INFECCION, seguidor: 'zorro' }),
  // Pantano Manglar
  e('cocodrilo', 45, 90, [['carne_cruda', 10, 20], ['piel_escamosa', 2, 4], ['colmillo', 1, 2]]),
  e('anaconda_demonio', 20, 50, [['carne_blanca', 5, 10], ['piel_escamosa', 1, 3]], { contagia: VENENO }),
  e('enjambre_mosquitos', 5, 15, [['fibra', 1, 1]]),
  // Erial Volcanico
  e('arana_camello', 25, 30, [['veneno', 1, 3], ['carne_blanca', 2, 4]]),
  e('escorpion_rey', 30, 60, [['caparazon', 1, 3], ['veneno', 1, 2], ['grasa', 1, 2]], { contagia: VENENO }),
  // Picos Alpinos
  e('oso_pardo_feroz', 35, 70, [['carne_cruda', 15, 30], ['piel', 1, 2], ['grasa', 2, 3]], oso),
  e('condor_gigante', 20, 40, [['carne_blanca', 5, 10], ['huesos', 1, 2]]),
  e('leopardo_nieves', 30, 50, [['carne_cruda', 10, 15], ['piel_invierno', 1, 2]]),

  // Fuera de la tabla en el prototipo
  e('guardian_zona', 30, 55, [['huesos', 1, 2]]),
  // Ahora si reparte botin (main.py:430-437 no lo hacia).
  e('jefe_tribal', 40, 150, [['pedernal', 3, 6], ['milenrama', 2, 5], ['carne_asada', 2, 4]], { trofeo: 'jefe_tribal' }),
  e('guerrero_canibal', 35, 80, [['carne_cruda', 5, 10], ['huesos', 2, 5]]),
  // Migraciones. Provisional (contrato, seccion 2): dano y vida del Oso Polar, botin de Carne
  // Cruda y Piel como el Bufalo Solitario.
  e('mamut', 40, 90, [['carne_cruda', 25, 40], ['piel', 2, 3]], { trofeo: 'mamut' }),
  // La manada da el trofeo `bufalo`, la misma familia que el Bufalo Solitario (contrato, seccion 15).
  e('manada_bufalo', 40, 90, [['carne_cruda', 25, 40], ['piel', 2, 3]], { trofeo: 'bufalo' }),
]

export const ENEMIGO = Object.fromEntries(LISTA.map((x) => [x.id, x])) as Record<EnemigoId, Enemigo>
export const LISTA_ENEMIGOS: readonly Enemigo[] = LISTA

// core/player.py:163-170; el bufalo, main.py:793-798; el cazador, main.py:609.
const SEGUIDORES_LISTA: Seguidor[] = [
  { id: 'perro_salvaje', bono: { dano: 5 } },
  { id: 'lobo', bono: { defensa: 10 } },
  { id: 'zorro', bono: { hambreMax: 20, sedMax: 20 } },
  { id: 'lince', bono: { busqueda: 0.5 } },
  { id: 'bufalo', produce: { item: 'carne_asada', cantidad: 1, cadaTurnos: 10 } },
  { id: 'cazador_leal', bono: { dano: 10 } },
]
export const SEGUIDOR = Object.fromEntries(SEGUIDORES_LISTA.map((s) => [s.id, s])) as Record<SeguidorId, Seguidor>

// Enemigos que no salen de la tabla de un bioma, y de donde salen.
export const ENEMIGO_GUARDIAN: EnemigoId = 'guardian_zona'
export const ENEMIGOS_MIGRACION: readonly EnemigoId[] = ['mamut', 'manada_bufalo']
