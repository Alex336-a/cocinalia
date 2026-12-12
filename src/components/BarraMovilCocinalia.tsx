'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { obtenerCarrito } from '@/lib/carrito';
import { obtenerFavoritos } from '@/lib/favoritos';

export default function BarraMovilCocinalia() {
  const pathname = usePathname();
  const [totalBolsa, setTotalBolsa] = useState(0);
  const [totalFavoritos, setTotalFavoritos] = useState(0);

  useEffect(() => {
    function sincronizar() {
      const itemsCarrito = obtenerCarrito();
      setTotalBolsa(itemsCarrito.reduce((acc, item) => acc + item.cantidad, 0));
      setTotalFavoritos(obtenerFavoritos().length);
    }

    sincronizar();
    window.addEventListener('carrito_actualizado', sincronizar);
    window.addEventListener('favoritos_actualizados', sincronizar);
    window.addEventListener('storage', sincronizar);

    return () => {
      window.removeEventListener('carrito_actualizado', sincronizar);
      window.removeEventListener('favoritos_actualizados', sincronizar);
      window.removeEventListener('storage', sincronizar);
    };
  }, [pathname]);

  // Ocultar solo en el panel administrativo interno
  if (pathname?.startsWith('/admin')) return null;

  const enTienda = pathname === '/tienda' || pathname?.startsWith('/tienda/');
  const enFavoritos = pathname === '/favoritos';
  const enCarrito = pathname === '/carrito';
  const enCuenta = pathname === '/cuenta';

  return (
    <nav
      aria-label="Navegación principal móvil"
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-zinc-200 z-50 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 py-2 text-[11px] font-medium">
        {/* 1. Tienda */}
        <Link
          href="/tienda"
          className={`flex flex-col items-center gap-1 transition-colors ${
            enTienda ? 'text-red-600 font-semibold' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
            />
          </svg>
          <span>Tienda</span>
        </Link>

        {/* 2. Favoritos */}
        <Link
          href="/favoritos"
          className={`relative flex flex-col items-center gap-1 transition-colors ${
            enFavoritos ? 'text-red-600 font-semibold' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <svg
            className="w-5 h-5"
            fill={enFavoritos ? 'currentColor' : 'none'}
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
          <span>Favoritos</span>
          {totalFavoritos > 0 && (
            <span className="absolute top-0 right-5 min-w-[16px] h-[16px] px-1 rounded-full bg-zinc-900 text-white text-[9px] font-bold flex items-center justify-center">
              {totalFavoritos}
            </span>
          )}
        </Link>

        {/* 3. Carrito */}
        <Link
          href="/carrito"
          className={`relative flex flex-col items-center gap-1 transition-colors ${
            enCarrito ? 'text-red-600 font-semibold' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
            />
          </svg>
          <span>Carrito</span>
          {totalBolsa > 0 && (
            <span className="absolute top-0 right-5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
              {totalBolsa}
            </span>
          )}
        </Link>

        {/* 4. Cuenta */}
        <Link
          href="/cuenta"
          className={`flex flex-col items-center gap-1 transition-colors ${
            enCuenta ? 'text-red-600 font-semibold' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
            />
          </svg>
          <span>Cuenta</span>
        </Link>
      </div>
    </nav>
  );
}