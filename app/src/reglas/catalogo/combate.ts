import type { EnemigoId, ItemId, LugarId, Oportunidad, OportunidadId, SeguidorId } from '../tipos'

// Numeros del combate (main.py:419-540, core/player.py:284-303).
export const COMBATE = {
  // Dano que entra = max(1, parte entera de dano del enemigo * factor - defensa).
  factorGolpe: { atacar: 1.0, disparar: 0.8, cubrir: 0.4, huidaFallida: 0.75 },
  factorDisparo: 1.5,                // dano del disparo = parte entera de dano * esto
  probHuir: 0.6,
  // Domesticar pide la vida del enemigo por debajo de esta fraccion de su maximo.
  umbralDomesticar: 0.4,
  probRecuperarFlecha: 0.5,          // por cada flecha disparada, al vencer
  // El enemigo solo contagia si el golpe que entro fue mayor a esto.
  danoMinimoContagio: 4,
  // Vencer a CUALQUIER enemigo, tambien al jefe tribal, por cualquier medio: reparte su botin,
  // sube esto de hambre y recupera flechas. En el prototipo el jefe vencido cuerpo a cuerpo no
  // daba nada de eso y con arco si (main.py:430-437 contra :483-505).
  hambreAlVencer: 15,
  arco: 'arco_primitivo' as ItemId,  // disparar pide tenerlo; la flecha es costo (costos.ts)
}

// main.py:394-408 y :592-604.
export const TRIBU = {
  reputacionInicial: 10,
  reputacionPorDonar: 15,
  reputacionParaRetar: 100,
  jefe: 'jefe_tribal' as EnemigoId,
  probEmboscada: 0.3,
  emboscador: 'guerrero_canibal' as EnemigoId,
  campamentoAlUnirse: 3 as const,
  lugarAlUnirse: 'asentamiento_tribal' as LugarId,
}

// main.py:605-615.
export const CAZADOR = { prob: 0.7, seguidor: 'cazador_leal' as SeguidorId }

// core/world.py:45-52. El costo (energia e items) lo cobra el despachador.
const LISTA: Oportunidad[] = [
  { id: 'restos_frescos', energia: 10,
    botin: [{ item: 'carne_cruda', min: 3, max: 6 }, { item: 'huesos', min: 1, max: 3 }],
    riesgo: { enfermedad: 'infeccion', prob: 0.2 } },
  { id: 'arbol_frutal', energia: 15, sube: { hambre: 50, sed: 30 } },
  { id: 'humo_horizonte', energia: 20, especial: 'tribu' },
  { id: 'cazador_herido', energia: 5, items: [{ item: 'carne_asada', cantidad: 1 }], especial: 'seguidor' },
  { id: 'ruinas_campamento', energia: 10,
    botin: [{ item: 'fibra', min: 2, max: 5 }, { item: 'pedernal', min: 1, max: 3 }, { item: 'piel', min: 0, max: 1 }] },
  { id: 'colmena_silvestre', energia: 15, botin: [{ item: 'miel', min: 1, max: 2 }],
    sube: { hambre: 20, sed: 10 }, riesgo: { enfermedad: 'infeccion', prob: 0.15 } },
]

export const OPORTUNIDAD = Object.fromEntries(LISTA.map((o) => [o.id, o])) as Record<OportunidadId, Oportunidad>
export const LISTA_OPORTUNIDADES: readonly Oportunidad[] = LISTA
