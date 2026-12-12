'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ProductoFavorito,
  obtenerFavoritos,
  eliminarFavorito,
  asignarListaFavorito,
  obtenerListasPersonalizadas,
  crearListaPersonalizada,
} from '@/lib/favoritos';
import { agregarAlCarrito, obtenerCarrito } from '@/lib/carrito';

export default function FavoritosPage() {
  const [favoritos, setFavoritos] = useState<ProductoFavorito[]>([]);
  const [listas, setListas] = useState<string[]>([]);
  const [listaActiva, setListaActiva] = useState<string>('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [totalBolsa, setTotalBolsa] = useState(0);
  const [agregadoId, setAgregadoId] = useState<string | null>(null);

  // Modal para crear nueva lista
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [nombreNuevaLista, setNombreNuevaLista] = useState('');

  // Producto seleccionado para mover de lista
  const [productoAsignandoLista, setProductoAsignandoLista] = useState<ProductoFavorito | null>(null);

  useEffect(() => {
    function cargarDatos() {
      setFavoritos(obtenerFavoritos());
      setListas(obtenerListasPersonalizadas());
      const itemsCarrito = obtenerCarrito();
      setTotalBolsa(itemsCarrito.reduce((acc, item) => acc + item.cantidad, 0));
    }

    cargarDatos();
    window.addEventListener('favoritos_actualizados', cargarDatos);
    window.addEventListener('carrito_actualizado', cargarDatos);
    return () => {
      window.removeEventListener('favoritos_actualizados', cargarDatos);
      window.removeEventListener('carrito_actualizado', cargarDatos);
    };
  }, []);

  function manejarAgregarCarrito(prod: ProductoFavorito) {
    agregarAlCarrito({
      id: prod.id,
      nombre: prod.titulo,
      precio: Number(prod.precio),
      imagen: prod.imagen_url || '/logo.webp',
      categoria: prod.categoria,
    });
    setAgregadoId(prod.id);
    setTimeout(() => setAgregadoId(null), 1200);
  }

  function manejarAgregarTodos() {
    filtrados.forEach((prod) => {
      agregarAlCarrito({
        id: prod.id,
        nombre: prod.titulo,
        precio: Number(prod.precio),
        imagen: prod.imagen_url || '/logo.webp',
        categoria: prod.categoria,
      });
    });
    setAgregadoId('TODOS');
    setTimeout(() => setAgregadoId(null), 1400);
  }

  function handleCrearLista(e: React.FormEvent) {
    e.preventDefault();
    if (!nombreNuevaLista.trim()) return;
    const actualizadas = crearListaPersonalizada(nombreNuevaLista);
    setListas(actualizadas);
    setListaActiva(nombreNuevaLista.trim());
    setNombreNuevaLista('');
    setModalCrearAbierto(false);
  }

  const filtrados = favoritos.filter((item) => {
    const coincideLista =
      listaActiva === 'Todos' || (item.lista || 'Para mi hogar') === listaActiva;
    const coincideTexto =
      item.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.categoria.toLowerCase().includes(busqueda.toLowerCase());
    return coincideLista && coincideTexto;
  });

  return (
    <div className="min-h-[100dvh] bg-stone-50 text-zinc-900 pb-24 lg:pb-12 flex flex-col">
      {/* Franja superior */}
      <div className="bg-zinc-900 text-zinc-200 text-[11px] sm:text-xs py-2 px-4 text-center">
        Envío sin costo en compras mayores a $999 MXN · Guarda tus artículos favoritos
      </div>

      {/* Encabezado limpio Cocinalia */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/tienda" className="shrink-0 flex items-center">
            <img src="/logo.webp" alt="Cocinalia" className="h-8 sm:h-9 w-auto object-contain" />
          </Link>

          <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-600">
            <Link href="/tienda" className="hover:text-red-600 transition-colors">
              Tienda
            </Link>
            <Link href="/favoritos" className="text-red-600 font-semibold">
              Favoritos ({favoritos.length})
            </Link>
            <Link href="/cuenta" className="hover:text-red-600 transition-colors">
              Mi cuenta
            </Link>
            <Link
              href="/carrito"
              className="relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-semibold transition-colors"
            >
              <span>Carrito</span>
              {totalBolsa > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {totalBolsa}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        {/* Migas de pan + Título + Botón Crear lista */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1">
              <Link href="/tienda" className="hover:text-red-600 transition-colors">
                Tienda
              </Link>
              <span>›</span>
              <span className="text-zinc-900 font-medium">Favoritos</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Mis Favoritos
            </h1>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {filtrados.length > 1 && (
              <button
                type="button"
                onClick={manejarAgregarTodos}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  agregadoId === 'TODOS'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100'
                }`}
              >
                {agregadoId === 'TODOS' ? '¡Todos agregados!' : 'Agregar todos al carrito'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setModalCrearAbierto(true)}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <span className="text-base leading-none">+</span>
              <span>Crear lista</span>
            </button>
          </div>
        </div>

        {/* Pestañas de Listas estilo MercadoLibre mejorado */}
        <div className="mt-6 border-b border-zinc-200 flex items-center gap-6 overflow-x-auto no-scrollbar">
          {listas.map((nombreLista) => {
            const activa = listaActiva === nombreLista;
            const conteo =
              nombreLista === 'Todos'
                ? favoritos.length
                : favoritos.filter((f) => (f.lista || 'Para mi hogar') === nombreLista).length;

            return (
              <button
                key={nombreLista}
                type="button"
                onClick={() => setListaActiva(nombreLista)}
                className={`py-3 text-xs sm:text-sm whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${
                  activa
                    ? 'border-red-600 text-red-600 font-bold'
                    : 'border-transparent text-zinc-600 hover:text-zinc-900 font-medium'
                }`}
              >
                <span>{nombreLista}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    activa ? 'bg-red-100 text-red-700' : 'bg-zinc-200/80 text-zinc-600'
                  }`}
                >
                  {conteo}
                </span>
              </button>
            );
          })}
        </div>

        {/* Buscador rápido dentro de favoritos */}
        {favoritos.length > 0 && (
          <div className="mt-5 relative max-w-md">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar en mis favoritos..."
              className="w-full bg-white border border-zinc-200 rounded-xl py-2.5 pl-4 pr-9 text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-400"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 hover:text-zinc-700"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Listado principal */}
        {filtrados.length === 0 ? (
          <div className="mt-8 bg-white rounded-3xl border border-zinc-200/90 p-10 sm:p-16 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-900">
              {favoritos.length === 0
                ? 'Aún no tienes artículos guardados'
                : 'No hay artículos en esta lista'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1.5 max-w-md mx-auto leading-relaxed">
              Toca el corazón en la esquina superior derecha de cualquier producto en el catálogo para guardarlo aquí y tenerlo siempre a la mano.
            </p>
            <Link
              href="/tienda"
              className="mt-6 inline-block px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Explorar catálogo Cocinalia
            </Link>
          </div>
        ) : (
          <div className="mt-6 bg-white rounded-2xl border border-zinc-200/90 divide-y divide-zinc-200/80 shadow-xs overflow-hidden">
            {filtrados.map((prod) => {
              const envioGratis = Number(prod.precio) >= 999;
              const recienAgregado = agregadoId === prod.id;

              return (
                <article
                  key={prod.id}
                  className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center justify-between hover:bg-stone-50/60 transition-colors"
                >
                  {/* Bloque izquierdo: Foto + Detalles */}
                  <div className="flex gap-4 sm:gap-5 items-start flex-1 min-w-0">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-stone-100 border border-zinc-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={prod.imagen_url || '/logo.webp'}
                        alt={prod.titulo}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          {prod.categoria}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-zinc-600 border border-zinc-200">
                          {prod.lista || 'Para mi hogar'}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-lg font-semibold text-zinc-900 leading-snug line-clamp-2">
                        {prod.titulo}
                      </h3>

                      <div className="pt-0.5">
                        <span className="text-xl sm:text-2xl font-extrabold text-zinc-900">
                          ${Number(prod.precio).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-xs font-medium text-zinc-500 ml-1">MXN</span>
                      </div>

                      {envioGratis ? (
                        <p className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                          <span>Envío gratis</span>
                          <span className="text-[10px] uppercase tracking-wider bg-emerald-50 px-1.5 py-0.5 rounded">
                            Directo de fábrica
                          </span>
                        </p>
                      ) : (
                        <p className="text-xs text-zinc-500">
                          Envío gratis en pedidos mayores a $999 MXN
                        </p>
                      )}

                      {/* Acciones secundarias estilo MercadoLibre limpio */}
                      <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setProductoAsignandoLista(prod)}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          Agregar a lista
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarFavorito(prod.id)}
                          className="text-zinc-500 hover:text-zinc-900 transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Botón principal de acción */}
                  <div className="w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                    <button
                      type="button"
                      onClick={() => manejarAgregarCarrito(prod)}
                      className={`w-full sm:w-44 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center transition-all ${
                        recienAgregado
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 hover:bg-red-700 text-white active:scale-95'
                      }`}
                    >
                      {recienAgregado ? '¡En tu carrito!' : 'Agregar al carrito'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal: Crear nueva lista */}
      {modalCrearAbierto && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-zinc-200">
            <h3 className="text-lg font-bold text-zinc-900">Crear nueva lista</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Organiza tus artículos por espacio o proyecto (ej. Cocina nueva, Regalo mamá, Evento).
            </p>
            <form onSubmit={handleCrearLista} className="mt-4 space-y-4">
              <input
                type="text"
                value={nombreNuevaLista}
                onChange={(e) => setNombreNuevaLista(e.target.value)}
                placeholder="Nombre de tu lista..."
                autoFocus
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:bg-white focus:border-red-600"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalCrearAbierto(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Crear lista
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Mover producto a una lista */}
      {productoAsignandoLista && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-zinc-200">
            <h3 className="text-base font-bold text-zinc-900">Guardar en lista</h3>
            <p className="text-xs text-zinc-500 mt-1 line-clamp-1">
              {productoAsignandoLista.titulo}
            </p>
            <div className="mt-4 space-y-2">
              {listas
                .filter((l) => l !== 'Todos')
                .map((nombreLista) => {
                  const seleccionada =
                    (productoAsignandoLista.lista || 'Para mi hogar') === nombreLista;
                  return (
                    <button
                      key={nombreLista}
                      type="button"
                      onClick={() => {
                        asignarListaFavorito(productoAsignandoLista.id, nombreLista);
                        setProductoAsignandoLista(null);
                      }}
                      className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-between ${
                        seleccionada
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-zinc-200 hover:bg-zinc-50 text-zinc-800'
                      }`}
                    >
                      <span>{nombreLista}</span>
                      {seleccionada && <span>✓</span>}
                    </button>
                  );
                })}
            </div>
            <button
              type="button"
              onClick={() => setProductoAsignandoLista(null)}
              className="mt-4 w-full py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}