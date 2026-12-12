export interface ItemCarrito {
  id: string;
  nombre: string;
  precio: number;
  imagen: string;
  categoria: string;
  cantidad: number;
}

const CLAVE_CARRITO = 'cocinalia_carrito_v1';

export function obtenerCarrito(): ItemCarrito[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLAVE_CARRITO);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function guardarCarrito(items: ItemCarrito[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items));
  window.dispatchEvent(new Event('carrito_actualizado'));
}

export function agregarAlCarrito(producto: Omit<ItemCarrito, 'cantidad'>) {
  const actual = obtenerCarrito();
  const existente = actual.find((item) => item.id === producto.id);
  if (existente) {
    existente.cantidad += 1;
  } else {
    actual.push({ ...producto, cantidad: 1 });
  }
  guardarCarrito(actual);
}

export function cambiarCantidadCarrito(id: string, delta: number) {
  const actual = obtenerCarrito()
    .map((item) => (item.id === id ? { ...item, cantidad: item.cantidad + delta } : item))
    .filter((item) => item.cantidad > 0);
  guardarCarrito(actual);
}

export function eliminarDelCarrito(id: string) {
  const actual = obtenerCarrito().filter((item) => item.id !== id);
  guardarCarrito(actual);
}

export function vaciarCarrito() {
  guardarCarrito([]);
}