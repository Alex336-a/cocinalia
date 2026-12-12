'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { agregarAlCarrito, obtenerCarrito } from '@/lib/carrito';
import { CATALOGO_DEMO, LINEAS_DEPARTAMENTOS, Producto } from '../page';

export default function DepartamentoPage() {
  const params = useParams();
  const slugActual = typeof params?.categoria === 'string' ? params.categoria : '';

  const deptoActual = LINEAS_DEPARTAMENTOS.find((d) => d.slug === slugActual);
  const tituloLinea = deptoActual ? deptoActual.nombre : slugActual.replace(/-/g, ' ');

  const [busqueda, setBusqueda] = useState('');
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);
  const [orden, setOrden] = useState<'recientes' | 'menor' | 'mayor'>('recientes');
  const [iniciales, setIniciales] = useState<string | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [totalBolsa, setTotalBolsa] = useState(0);
  const [agregadoId, setAgregadoId] = useState<string | null>(null);

  useEffect(() => {
    cargarCatalogoDepartamento();
    actualizarContadorBolsa();

    window.addEventListener('carrito_actualizado', actualizarContadorBolsa);
    return () => window.removeEventListener('carrito_actualizado', actualizarContadorBolsa);
  }, [slugActual]);

  function actualizarContadorBolsa() {
    const items = obtenerCarrito();
    setTotalBolsa(items.reduce((acc, item) => acc + item.cantidad, 0));
  }

  async function cargarCatalogoDepartamento() {
    setCargando(true);
    const { data: sesion } = await supabase.auth.getUser();
    if (sesion.user) {
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('nombre, apellidos')
        .eq('id', sesion.user.id)
        .single();

      if (perfil?.nombre) {
        const ini = `${perfil.nombre[0]}${perfil.apellidos?.[0] || ''}`.toUpperCase();
        setIniciales(ini);
      }
    }

    const { data: lista } = await supabase
      .from('productos')
      .select('id, titulo, descripcion, precio, categoria, imagen_url, stock')
      .order('creado_en', { ascending: false });

    const fuente = lista && lista.length > 0 ? lista : CATALOGO_DEMO;
    const deEstaLinea = fuente.filter(
      (p) => p.categoria.toLowerCase().trim() === tituloLinea.toLowerCase().trim()
    );

    setProductos(deEstaLinea);
    setCargando(false);
  }

  function manejarAgregar(e: React.MouseEvent, prod: Producto) {
    e.preventDefault();
    e.stopPropagation();
    agregarAlCarrito({
      id: prod.id,
      nombre: prod.titulo,
      precio: Number(prod.precio),
      imagen: prod.imagen_url || '/logo.webp',
      categoria: prod.categoria,
    });
    setAgregadoId(prod.id);
    setTimeout(() => setAgregadoId(null), 1100);
  }

  const filtrados = productos
    .filter(
      (p) =>
        p.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.descripcion?.toLowerCase().includes(busqueda.toLowerCase()) ?? false)
    )
    .sort((a, b) => {
      if (orden === 'menor') return Number(a.precio) - Number(b.precio);
      if (orden === 'mayor') return Number(b.precio) - Number(a.precio);
      return 0;
    });

  return (
    <div className="min-h-[100dvh] bg-white text-zinc-900 pb-20 lg:pb-0 flex flex-col">
      <div className="bg-zinc-900 text-zinc-200 text-[11px] sm:text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center sm:justify-between">
          <p className="font-medium tracking-wide truncate">
            Envío sin costo en compras mayores a $999 MXN · Directo de fábrica
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/tienda" className="shrink-0 flex items-center">
            <img src="/logo.webp" alt="Cocinalia" className="h-8 sm:h-9 w-auto object-contain" />
          </Link>

          <div className="hidden md:flex flex-1 max-w-md mx-4 relative">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={`Buscar en ${tituloLinea}...`}
              className="w-full bg-zinc-100 text-zinc-900 placeholder-zinc-500 text-sm rounded-full py-2 pl-4 pr-10 border border-transparent focus:border-zinc-300 focus:bg-white focus:outline-none transition-all"
            />
            {busqueda ? (
              <button
                onClick={() => setBusqueda('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 text-xs font-bold"
                aria-label="Limpiar búsqueda"
              >
                ✕
              </button>
            ) : (
              <svg
                className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => setBuscadorAbierto(!buscadorAbierto)}
              className="md:hidden p-2 text-zinc-700 hover:bg-zinc-100 rounded-full"
              aria-label="Buscar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </button>

            <Link
              href="/cuenta"
              className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-red-600 transition-colors"
            >
              {iniciales ? (
                <span className="w-8 h-8 rounded-full bg-red-600 text-white text-xs font-bold italic flex items-center justify-center">
                  {iniciales}
                </span>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                </svg>
              )}
              <span className="hidden lg:inline">{iniciales ? 'Mi cuenta' : 'Ingresar'}</span>
            </Link>

            <Link
              href="/carrito"
              className="p-2 text-zinc-800 hover:bg-zinc-100 rounded-full transition-colors relative"
              aria-label="Carrito de compras"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
              </svg>
              {totalBolsa > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalBolsa}
                </span>
              )}
            </Link>
          </div>
        </div>

        {buscadorAbierto && (
          <div className="md:hidden px-4 pb-3">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={`Buscar en ${tituloLinea}...`}
              autoFocus
              className="w-full bg-zinc-100 text-zinc-900 text-sm rounded-xl py-2.5 px-4 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>
        )}

        <nav className="border-t border-zinc-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto no-scrollbar">
            {LINEAS_DEPARTAMENTOS.map((depto) => {
              const href = depto.slug ? `/tienda/${depto.slug}` : '/tienda';
              const activa = depto.slug === slugActual;
              return (
                <Link
                  key={depto.nombre}
                  href={href}
                  className={`py-3 text-xs sm:text-sm whitespace-nowrap border-b-2 transition-colors ${
                    activa
                      ? 'border-red-600 text-red-600 font-semibold'
                      : 'border-transparent text-zinc-600 hover:text-zinc-900 font-medium'
                  }`}
                >
                  {depto.nombre}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Link href="/tienda" className="hover:text-red-600">
                Todo el catálogo
              </Link>
              <span>/</span>
              <span className="text-zinc-700 font-medium">{tituloLinea}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
              {tituloLinea}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              {filtrados.length}{' '}
              {filtrados.length === 1 ? 'artículo disponible' : 'artículos disponibles'}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <label htmlFor="orden" className="text-xs text-zinc-500 font-medium">
              Ordenar por:
            </label>
            <select
              id="orden"
              value={orden}
              onChange={(e) => setOrden(e.target.value as 'recientes' | 'menor' | 'mayor')}
              className="bg-white border border-zinc-300 text-zinc-800 text-xs sm:text-sm font-medium rounded-lg px-3 py-2 focus:outline-none focus:border-zinc-500"
            >
              <option value="recientes">Novedades</option>
              <option value="menor">Precio: menor a mayor</option>
              <option value="mayor">Precio: mayor a menor</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-zinc-100 rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <div className="mt-8 bg-stone-50 rounded-2xl py-16 px-6 text-center border border-zinc-200/80">
            <p className="text-base font-semibold text-zinc-900">
              No hay productos seleccionados todavía en {tituloLinea}
            </p>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">
              Nuestro equipo está preparando el inventario de esta línea. Explora otra categoría o vuelve pronto.
            </p>
            <Link
              href="/tienda"
              className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors"
            >
              Ver todo el catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filtrados.map((prod) => {
              const recienAgregado = agregadoId === prod.id;
              return (
                <article
                  key={prod.id}
                  className="group bg-white rounded-2xl border border-zinc-200 overflow-hidden hover:border-zinc-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-square bg-stone-50 overflow-hidden relative flex items-center justify-center">
                      {prod.imagen_url ? (
                        <img
                          src={prod.imagen_url}
                          alt={prod.titulo}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />
                      ) : (
                        <span className="text-xs font-medium uppercase tracking-widest text-zinc-400">
                          Sin imagen
                        </span>
                      )}
                    </div>

                    <div className="p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        {prod.categoria}
                      </p>
                      <h3 className="text-sm font-semibold text-zinc-900 mt-1 line-clamp-2 group-hover:text-red-600 transition-colors">
                        {prod.titulo}
                      </h3>
                      {prod.descripcion && (
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                          {prod.descripcion}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-base sm:text-lg font-bold text-zinc-900">
                        ${Number(prod.precio).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-500 ml-1">MXN</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => manejarAgregar(e, prod)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
                        recienAgregado
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 text-white hover:bg-red-700 active:scale-95'
                      }`}
                    >
                      {recienAgregado ? '¡Listo!' : 'Agregar'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="hidden lg:block bg-zinc-950 text-zinc-400 text-xs py-8 px-6 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-zinc-500">
          <p>© {new Date().getFullYear()} Cocinalia. Todos los derechos reservados.</p>
          <p className="text-zinc-400">Equipamiento y artículos de cocina · Directo a tu hogar</p>
        </div>
      </footer>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-zinc-200 z-40">
        <div className="grid grid-cols-4 py-2 text-[11px] font-medium text-zinc-500">
          <Link
            href="/tienda"
            className="flex flex-col items-center gap-1 hover:text-zinc-900"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            <span>Tienda</span>
          </Link>

          <Link
            href="/tienda"
            className="flex flex-col items-center gap-1 text-red-600 font-semibold"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
            </svg>
            <span>Líneas</span>
          </Link>

          <Link href="/carrito" className="relative flex flex-col items-center gap-1 hover:text-zinc-900">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
            </svg>
            <span>Carrito</span>
            {totalBolsa > 0 && (
              <span className="absolute top-0 right-5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                {totalBolsa}
              </span>
            )}
          </Link>

          <Link href="/cuenta" className="flex flex-col items-center gap-1 hover:text-zinc-900">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
            </svg>
            <span>Cuenta</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}