export interface ProductoFavorito {
  id: string;
  titulo: string;
  descripcion?: string | null;
  precio: number;
  categoria: string;
  imagen_url: string | null;
  lista?: string;
  guardadoEn: string;
}

const STORAGE_FAV_KEY = 'cocinalia_favoritos_v1';
const STORAGE_LISTAS_KEY = 'cocinalia_favoritos_listas_v1';

export const LISTAS_PREDETERMINADAS = ['Todos', 'Para mi hogar', 'Ideas de regalo', 'Negocio / Eventos'];

export function obtenerFavoritos(): ProductoFavorito[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_FAV_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function guardarFavoritos(items: ProductoFavorito[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_FAV_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('favoritos_actualizados'));
}

export function esFavorito(id: string): boolean {
  return obtenerFavoritos().some((item) => item.id === id);
}

export function alternarFavorito(prod: Omit<ProductoFavorito, 'guardadoEn'>): boolean {
  const actuales = obtenerFavoritos();
  const existe = actuales.some((item) => item.id === prod.id);

  if (existe) {
    guardarFavoritos(actuales.filter((item) => item.id !== prod.id));
    return false;
  } else {
    guardarFavoritos([
      {
        ...prod,
        lista: prod.lista || 'Para mi hogar',
        guardadoEn: new Date().toISOString(),
      },
      ...actuales,
    ]);
    return true;
  }
}

export function eliminarFavorito(id: string) {
  const actuales = obtenerFavoritos();
  guardarFavoritos(actuales.filter((item) => item.id !== id));
}

export function asignarListaFavorito(id: string, nombreLista: string) {
  const actuales = obtenerFavoritos();
  guardarFavoritos(
    actuales.map((item) => (item.id === id ? { ...item, lista: nombreLista } : item))
  );
}

export function obtenerListasPersonalizadas(): string[] {
  if (typeof window === 'undefined') return LISTAS_PREDETERMINADAS;
  try {
    const raw = localStorage.getItem(STORAGE_LISTAS_KEY);
    const guardadas: string[] = raw ? JSON.parse(raw) : [];
    const combinadas = Array.from(new Set([...LISTAS_PREDETERMINADAS, ...guardadas]));
    return combinadas;
  } catch {
    return LISTAS_PREDETERMINADAS;
  }
}

export function crearListaPersonalizada(nombre: string): string[] {
  const limpio = nombre.trim();
  if (!limpio) return obtenerListasPersonalizadas();
  const actuales = obtenerListasPersonalizadas();
  if (!actuales.includes(limpio)) {
    const nuevas = [...actuales, limpio];
    localStorage.setItem(STORAGE_LISTAS_KEY, JSON.stringify(nuevas));
    window.dispatchEvent(new Event('favoritos_actualizados'));
    return nuevas;
  }
  return actuales;
}