export interface NotificacionCocinalia {
  id: string;
  tipo: 'nuevo' | 'baja_precio' | 'promo';
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
  productoId?: string;
}

interface SnapshotProducto {
  precio: number;
  titulo: string;
}

const STORAGE_NOTIF_KEY = 'cocinalia_notificaciones_v1';
const STORAGE_SNAPSHOT_KEY = 'cocinalia_catalogo_snapshot_v1';

export function obtenerNotificaciones(): NotificacionCocinalia[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_NOTIF_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function guardarNotificaciones(lista: NotificacionCocinalia[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_NOTIF_KEY, JSON.stringify(lista.slice(0, 20)));
  window.dispatchEvent(new Event('notificaciones_actualizadas'));
}

export function marcarTodasLeidas() {
  const actuales = obtenerNotificaciones();
  guardarNotificaciones(actuales.map((n) => ({ ...n, leida: true })));
}

export function marcarNotificacionLeida(id: string) {
  const actuales = obtenerNotificaciones();
  guardarNotificaciones(
    actuales.map((n) => (n.id === id ? { ...n, leida: true } : n))
  );
}

export function evaluarNovedadesCatalogo(
  productosActuales: { id: string; titulo: string; precio: number }[],
  idsFavoritos: string[]
) {
  if (typeof window === 'undefined' || productosActuales.length === 0) return;

  try {
    const rawSnap = localStorage.getItem(STORAGE_SNAPSHOT_KEY);
    const prevMap: Record<string, SnapshotProducto> = rawSnap ? JSON.parse(rawSnap) : {};
    const existentes = obtenerNotificaciones();
    const nuevasAlertas: NotificacionCocinalia[] = [];
    const ahora = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const esPrimeraVisita = Object.keys(prevMap).length === 0;

    if (esPrimeraVisita) {
      const destacado = productosActuales[0];
      nuevasAlertas.push({
        id: `bienvenida-${Date.now()}`,
        tipo: 'nuevo',
        titulo: 'Nuevo ingreso en tienda',
        mensaje: `${destacado.titulo} ya está disponible directo de fábrica.`,
        fecha: ahora,
        leida: false,
        productoId: destacado.id,
      });
    } else {
      for (const prod of productosActuales) {
        const anterior = prevMap[prod.id];

        // 1. Detecta producto recién agregado al catálogo
        if (!anterior) {
          nuevasAlertas.push({
            id: `nuevo-${prod.id}-${Date.now()}`,
            tipo: 'nuevo',
            titulo: '¡Nuevo producto disponible!',
            mensaje: `Acaba de llegar: ${prod.titulo}.`,
            fecha: ahora,
            leida: false,
            productoId: prod.id,
          });
        } else if (Number(prod.precio) < Number(anterior.precio)) {
          // 2. Detecta bajada de precio (priorizando si está en Favoritos)
          const enFavoritos = idsFavoritos.includes(prod.id);
          nuevasAlertas.push({
            id: `baja-${prod.id}-${Date.now()}`,
            tipo: 'baja_precio',
            titulo: enFavoritos
              ? '¡Bajó de precio un favorito!'
              : 'Bajada de precio en catálogo',
            mensaje: `${prod.titulo} bajó de $${Number(anterior.precio).toLocaleString('es-MX')} a $${Number(prod.precio).toLocaleString('es-MX')} MXN.`,
            fecha: ahora,
            leida: false,
            productoId: prod.id,
          });
        }
      }
    }

    // Actualiza la foto del catálogo para la próxima recarga
    const nuevoSnap: Record<string, SnapshotProducto> = {};
    for (const p of productosActuales) {
      nuevoSnap[p.id] = { precio: Number(p.precio), titulo: p.titulo };
    }
    localStorage.setItem(STORAGE_SNAPSHOT_KEY, JSON.stringify(nuevoSnap));

    if (nuevasAlertas.length > 0) {
      guardarNotificaciones([...nuevasAlertas, ...existentes]);
    }
  } catch {
    // Silenciar errores de almacenamiento
  }
}