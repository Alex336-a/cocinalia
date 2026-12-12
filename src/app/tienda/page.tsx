'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { agregarAlCarrito, obtenerCarrito } from '@/lib/carrito';
import { alternarFavorito, obtenerFavoritos } from '@/lib/favoritos';
import {
  NotificacionCocinalia,
  obtenerNotificaciones,
  evaluarNovedadesCatalogo,
  marcarTodasLeidas,
  marcarNotificacionLeida,
} from '@/lib/notificaciones';

export interface Producto {
  id: string;
  titulo: string;
  descripcion?: string | null;
  precio: number;
  categoria: string;
  imagen_url: string | null;
  stock?: number;
}

export const LINEAS_DEPARTAMENTOS = [
  { nombre: 'Todo el catálogo', slug: '' },
  { nombre: 'Ollas y Sartenes', slug: 'ollas-y-sartenes' },
  { nombre: 'Ollas Express y Vaporeras', slug: 'ollas-express-y-vaporeras' },
  { nombre: 'Arroceras y Tamaleras', slug: 'arroceras-y-tamaleras' },
  { nombre: 'Vajillas, Vasos y Cubiertos', slug: 'vajillas-vasos-y-cubiertos' },
  { nombre: 'Estufas y Parrillas', slug: 'estufas-y-parrillas' },
  { nombre: 'Hogar y Muebles', slug: 'hogar-y-muebles' },
];

const GARANTIAS = [
  {
    titulo: 'Garantía de Fábrica',
    detalle: 'Respaldo directo en materiales y manufactura',
  },
  {
    titulo: 'Envío Seguro',
    detalle: 'Cobertura nacional con número de rastreo',
  },
  {
    titulo: 'Pago Protegido',
    detalle: 'Tarjetas de crédito, débito, OXXO y SPEI',
  },
  {
    titulo: 'Devolución Garantizada',
    detalle: '30 días sin costo adicional en tu compra',
  },
];

export const CATALOGO_DEMO: Producto[] = [
  {
    id: 'demo-1',
    titulo: 'Olla Express Cocinalia Pro 6L Acero Inoxidable',
    descripcion: 'Triple válvula de seguridad y fondo difusor apto para inducción y gas.',
    precio: 1499,
    categoria: 'Ollas Express y Vaporeras',
    imagen_url: 'https://images.unsplash.com/photo-1584990347449-a2d4c2c044c9?auto=format&fit=crop&w=1400&q=80',
    stock: 15,
  },
  {
    id: 'demo-2',
    titulo: 'Sartén Antiadherente Piedra Volcánica 28 cm',
    descripcion: 'Libre de PFOA, mango ergonómico frío al tacto y distribución uniforme.',
    precio: 649,
    categoria: 'Ollas y Sartenes',
    imagen_url: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=1400&q=80',
    stock: 24,
  },
  {
    id: 'demo-3',
    titulo: 'Olla Tamalera de Aluminio Reforzado 50 Litros',
    descripcion: 'Incluye disco vaporero y tapa ajustada para eventos y reuniones familiares.',
    precio: 1890,
    categoria: 'Arroceras y Tamaleras',
    imagen_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=80',
    stock: 8,
  },
  {
    id: 'demo-4',
    titulo: 'Batería de Cocina Cocinalia 10 Piezas',
    descripcion: 'Incluye 2 sartenes, 3 ollas con tapa de vidrio templado y juego de cucharones.',
    precio: 3290,
    categoria: 'Ollas y Sartenes',
    imagen_url: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=1400&q=80',
    stock: 10,
  },
];

const IMAGENES_RESPALDO_CARRUSEL = [
  'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=1400&q=80',
];

export default function TiendaOficialPage() {
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<'recientes' | 'menor' | 'mayor'>('recientes');
  const [iniciales, setIniciales] = useState<string | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [totalBolsa, setTotalBolsa] = useState(0);
  const [agregadoId, setAgregadoId] = useState<string | null>(null);
  const [idsFavoritos, setIdsFavoritos] = useState<string[]>([]);
  const [slideActual, setSlideActual] = useState(0);
  const [imagenesRotas, setImagenesRotas] = useState<Record<string, boolean>>({});
  const [urlsCarruselFallidas, setUrlsCarruselFallidas] = useState<Record<string, boolean>>({});

  // Notificaciones
  const [notificaciones, setNotificaciones] = useState<NotificacionCocinalia[]>([]);
  const [panelNotifAbierto, setPanelNotifAbierto] = useState(false);
  const contenedorNotifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cargarCatalogo();
    actualizarContadorBolsa();
    actualizarFavoritos();
    sincronizarNotificaciones();

    window.addEventListener('carrito_actualizado', actualizarContadorBolsa);
    window.addEventListener('favoritos_actualizados', actualizarFavoritos);
    window.addEventListener('notificaciones_actualizadas', sincronizarNotificaciones);

    function manejarClickFuera(e: MouseEvent) {
      if (
        contenedorNotifRef.current &&
        !contenedorNotifRef.current.contains(e.target as Node)
      ) {
        setPanelNotifAbierto(false);
      }
    }
    document.addEventListener('mousedown', manejarClickFuera);

    return () => {
      window.removeEventListener('carrito_actualizado', actualizarContadorBolsa);
      window.removeEventListener('favoritos_actualizados', actualizarFavoritos);
      window.removeEventListener('notificaciones_actualizadas', sincronizarNotificaciones);
      document.removeEventListener('mousedown', manejarClickFuera);
    };
  }, []);

  const imagenesCatalogo = productos
  .map((p) => p.imagen_url)
  .filter((url): url is string => Boolean(url))
  .filter((url) => !urlsCarruselFallidas[url]);
  
  const imagenesCarrusel =
    imagenesCatalogo.length > 0 ? imagenesCatalogo : IMAGENES_RESPALDO_CARRUSEL;

  useEffect(() => {
    if (imagenesCarrusel.length <= 1) return;
    const intervalo = setInterval(() => {
      setSlideActual((prev) => (prev + 1) % imagenesCarrusel.length);
    }, 4000);
    return () => clearInterval(intervalo);
  }, [imagenesCarrusel.length]);

  function actualizarContadorBolsa() {
    const items = obtenerCarrito();
    setTotalBolsa(items.reduce((acc, item) => acc + item.cantidad, 0));
  }

  function actualizarFavoritos() {
    setIdsFavoritos(obtenerFavoritos().map((f) => f.id));
  }

  function sincronizarNotificaciones() {
    setNotificaciones(obtenerNotificaciones());
  }

  async function cargarCatalogo() {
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

    const catalogoFinal = lista && lista.length > 0 ? lista : CATALOGO_DEMO;
    setProductos(catalogoFinal);

    // Evaluar novedades o bajadas de precio en favoritos al cargar/actualizar
    const favIds = obtenerFavoritos().map((f) => f.id);
    evaluarNovedadesCatalogo(
      catalogoFinal.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        precio: Number(p.precio),
      })),
      favIds
    );
    sincronizarNotificaciones();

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

  function manejarFavorito(e: React.MouseEvent, prod: Producto) {
    e.preventDefault();
    e.stopPropagation();
    alternarFavorito({
      id: prod.id,
      titulo: prod.titulo,
      descripcion: prod.descripcion,
      precio: Number(prod.precio),
      categoria: prod.categoria,
      imagen_url: prod.imagen_url,
    });
  }

  const filtrados = productos
    .filter((p) => {
      return (
        p.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.descripcion?.toLowerCase().includes(busqueda.toLowerCase()) ?? false)
      );
    })
    .sort((a, b) => {
      if (orden === 'menor') return Number(a.precio) - Number(b.precio);
      if (orden === 'mayor') return Number(b.precio) - Number(a.precio);
      return 0;
    });

  const indiceSeguro = slideActual % imagenesCarrusel.length;
  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  return (
    <div className="min-h-[100dvh] bg-white text-zinc-900 pb-20 lg:pb-0 flex flex-col overflow-x-hidden">
      {/* Encabezado limpio sin franja superior, con buscador directo y campanita */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
          <Link
            href="/tienda"
            onClick={() => setBusqueda('')}
            className="shrink-0 flex items-center"
          >
            <img src="/logo.webp" alt="Cocinalia" className="h-7 sm:h-9 w-auto object-contain" />
          </Link>

          {/* Recuadro de búsqueda siempre visible en móvil y escritorio */}
          <div className="flex-1 max-w-md relative min-w-0">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar ollas, sartenes..."
              className="w-full bg-zinc-100 text-zinc-900 placeholder-zinc-500 text-xs sm:text-sm rounded-full py-2 pl-3.5 sm:pl-4 pr-8 sm:pr-10 border border-transparent focus:border-zinc-300 focus:bg-white focus:outline-none transition-all"
            />
            {busqueda ? (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 text-xs font-bold"
                aria-label="Limpiar búsqueda"
              >
                ✕
              </button>
            ) : (
              <svg
                className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
            {/* Campanita de notificaciones con panel desplegable */}
            <div ref={contenedorNotifRef} className="relative">
              <button
                type="button"
                onClick={() => setPanelNotifAbierto((prev) => !prev)}
                aria-label="Notificaciones"
                className="p-2 text-zinc-700 hover:bg-zinc-100 rounded-full transition-colors relative"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
                  />
                </svg>
                {noLeidas > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {noLeidas}
                  </span>
                )}
              </button>

              {panelNotifAbierto && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-zinc-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between bg-stone-50">
                    <span className="text-xs font-bold text-zinc-900">
                      Notificaciones ({noLeidas} nuevas)
                    </span>
                    {noLeidas > 0 && (
                      <button
                        type="button"
                        onClick={marcarTodasLeidas}
                        className="text-[11px] font-semibold text-red-600 hover:text-red-700"
                      >
                        Marcar leídas
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                    {notificaciones.length === 0 ? (
                      <div className="p-6 text-center text-xs text-zinc-500">
                        Aquí te avisaremos cuando lleguen productos nuevos o baje el precio de tus favoritos.
                      </div>
                    ) : (
                      notificaciones.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            marcarNotificacionLeida(notif.id);
                            setPanelNotifAbierto(false);
                          }}
                          className={`p-3.5 cursor-pointer transition-colors hover:bg-stone-50 flex items-start gap-3 ${
                            !notif.leida ? 'bg-red-50/40' : 'bg-white'
                          }`}
                        >
                          <span
                            className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                              notif.tipo === 'baja_precio' ? 'bg-emerald-500' : 'bg-red-600'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-zinc-900 truncate">
                                {notif.titulo}
                              </p>
                              <span className="text-[10px] text-zinc-400 shrink-0">
                                {notif.fecha}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-600 mt-0.5 leading-snug">
                              {notif.mensaje}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/favoritos"
              className="hidden lg:inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-red-600 transition-colors"
            >
              <span>Favoritos</span>
              {idsFavoritos.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-800 text-[11px] font-bold">
                  {idsFavoritos.length}
                </span>
              )}
            </Link>

            <Link
              href="/cuenta"
              className="hidden lg:inline-flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-red-600 transition-colors"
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
              <span>{iniciales ? 'Mi cuenta' : 'Ingresar'}</span>
            </Link>

            <Link
              href="/carrito"
              className="hidden lg:inline-flex p-2 text-zinc-800 hover:bg-zinc-100 rounded-full transition-colors relative"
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

        {/* Navegación por departamentos */}
        <nav className="border-t border-zinc-100 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto no-scrollbar">
            {LINEAS_DEPARTAMENTOS.map((depto) => {
              const href = depto.slug ? `/tienda/${depto.slug}` : '/tienda';
              const activa = depto.slug === '';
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

      <main className="flex-1">
        {/* Banner principal con carrusel de puras imágenes de fondo */}
        <section className="relative overflow-hidden border-b border-zinc-200/80 bg-zinc-900 text-white">
          <div className="absolute inset-0">
            {imagenesCarrusel.map((imgUrl, idx) => (
              <img
                key={`${imgUrl}-${idx}`}
                src={imgUrl}
                alt=""
                aria-hidden="true"
                onError={() =>
                  setUrlsCarruselFallidas((prev) => ({ ...prev, [imgUrl]: true }))
                }
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                  idx === indiceSeguro ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/85 via-zinc-950/65 to-zinc-950/35" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 lg:py-24">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-red-400">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Tienda Oficial · Equipamiento de Cocina
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Resistencia y tradición diseñadas para tu cocina.
              </h1>
              <p className="text-sm sm:text-base text-zinc-200 max-w-xl leading-relaxed">
                Descubre nuestra línea completa de ollas express, vaporeras, tamaleras de gran capacidad, sartenes antiadherentes y vajillas para el hogar o negocio.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="#catalogo"
                  className="px-5 sm:px-6 py-3 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-semibold hover:bg-red-700 transition-colors shadow-sm"
                >
                  Explorar catálogo
                </a>
                <Link
                  href="/tienda/ollas-express-y-vaporeras"
                  className="px-5 sm:px-6 py-3 rounded-xl bg-white/95 text-zinc-900 text-xs sm:text-sm font-semibold hover:bg-white transition-colors"
                >
                  Ver línea Express
                </Link>
              </div>
            </div>

            {imagenesCarrusel.length > 1 && (
              <div className="mt-8 flex items-center gap-2">
                {imagenesCarrusel.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlideActual(idx)}
                    aria-label={`Imagen ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === indiceSeguro
                        ? 'w-7 bg-red-500'
                        : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Garantías */}
        <section className="border-b border-zinc-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GARANTIAS.map((item) => (
              <div key={item.titulo} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-red-600 mt-1.5 shrink-0" />
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-zinc-900">{item.titulo}</h3>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{item.detalle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Catálogo principal */}
        <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
                {busqueda ? `Resultados para "${busqueda}"` : 'Todo el catálogo'}
              </h2>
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
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="bg-zinc-100 rounded-2xl h-72 animate-pulse" />
              ))}
            </div>
          ) : filtrados.length === 0 ? (
            <div className="mt-8 bg-stone-50 rounded-2xl py-16 px-6 text-center border border-zinc-200/80">
              <p className="text-base font-semibold text-zinc-900">
                No hay productos seleccionados todavía
              </p>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1.5 max-w-md mx-auto">
                Nuestro equipo está preparando el inventario de esta línea. Explora otra categoría o vuelve pronto.
              </p>
              {busqueda && (
                <button
                  onClick={() => setBusqueda('')}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors"
                >
                  Ver todo el catálogo
                </button>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {filtrados.map((prod) => {
                const recienAgregado = agregadoId === prod.id;
                const fotoFallida = imagenesRotas[prod.id];
                const esFav = idsFavoritos.includes(prod.id);

                return (
                  <article
                    key={prod.id}
                    className="group bg-white rounded-2xl border border-zinc-200 overflow-hidden hover:border-zinc-300 hover:shadow-md transition-all flex flex-col justify-between min-w-0"
                  >
                    <div>
                      <div className="aspect-square bg-stone-50 overflow-hidden relative flex items-center justify-center">
                        <button
                          type="button"
                          onClick={(e) => manejarFavorito(e, prod)}
                          aria-label={esFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs shadow-xs border border-zinc-200/80 flex items-center justify-center transition-transform active:scale-90 hover:scale-105"
                        >
                          <svg
                            className={`w-4 h-4 transition-colors ${
                              esFav ? 'text-red-600 fill-red-600' : 'text-zinc-600'
                            }`}
                            fill={esFav ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                            />
                          </svg>
                        </button>

                        {prod.imagen_url && !fotoFallida ? (
                          <img
                            src={prod.imagen_url}
                            alt={prod.titulo}
                            onError={() =>
                              setImagenesRotas((prev) => ({ ...prev, [prod.id]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 text-center">
                            <img
                              src="/logo.webp"
                              alt="Cocinalia"
                              className="w-20 h-auto object-contain opacity-35 mb-1.5"
                            />
                            <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-400">
                              Cocinalia
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-3 sm:p-4">
                        <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-zinc-400 truncate">
                          {prod.categoria}
                        </p>
                        <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 mt-1 line-clamp-2 group-hover:text-red-600 transition-colors">
                          {prod.titulo}
                        </h3>
                        {prod.descripcion && (
                          <p className="text-[11px] sm:text-xs text-zinc-500 mt-1 line-clamp-2">
                            {prod.descripcion}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-3 sm:px-4 pb-3.5 sm:pb-4 pt-2.5 sm:pt-3 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-extrabold text-zinc-900">
                          ${Number(prod.precio).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="text-[10px] font-medium text-zinc-400 ml-1">MXN</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => manejarAgregar(e, prod)}
                        className={`w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-bold text-center transition-all shrink-0 ${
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
        </section>

        {/* Bloques destacados por línea */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-stone-100 p-6 sm:p-8 border border-zinc-200/80 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-red-600">
                  Uso Doméstico
                </span>
                <h3 className="text-xl font-bold text-zinc-900 mt-1">
                  Baterías, Sartenes y Vajillas
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 mt-2 leading-relaxed">
                  Piezas individuales y juegos completos para el uso diario en casa, con acabados fáciles de limpiar.
                </p>
              </div>
              <Link
                href="/tienda/ollas-y-sartenes"
                className="mt-6 self-start text-xs sm:text-sm font-semibold text-zinc-900 underline underline-offset-4 hover:text-red-600"
              >
                Ver productos para el hogar →
              </Link>
            </div>

            <div className="rounded-2xl bg-zinc-900 text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-red-400">
                  Gran Capacidad
                </span>
                <h3 className="text-xl font-bold mt-1">
                  Tamaleras, Arroceras y Vaporeras
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-2 leading-relaxed">
                  Ollas de alto rendimiento diseñadas para reuniones familiares, eventos y cocinas comerciales.
                </p>
              </div>
              <Link
                href="/tienda/arroceras-y-tamaleras"
                className="mt-6 self-start text-xs sm:text-sm font-semibold text-white underline underline-offset-4 hover:text-red-400"
              >
                Ver línea de gran capacidad →
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Pie de página limpio */}
      <footer className="hidden lg:block bg-zinc-950 text-zinc-400 text-xs py-8 px-6 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-zinc-500">
          <p>© {new Date().getFullYear()} Cocinalia. Todos los derechos reservados.</p>
          <p className="text-zinc-400">Equipamiento y artículos de cocina · Directo a tu hogar</p>
        </div>
      </footer>
    </div>
  );
}