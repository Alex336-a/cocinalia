'use client';

import Link from 'next/link';

export default function InicioPage() {
  return (
    <main className="min-h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-white via-white to-stone-100 flex flex-col items-center justify-center px-6 select-none">
      <div className="w-full max-w-xs flex flex-col items-center">
        <img
          src="/logo.webp"
          alt="Cocinalia"
          className="w-64 h-auto object-contain mb-12"
        />

        <div className="w-full flex flex-col gap-3.5">
          <Link
            href="/cuenta"
            className="w-full py-3.5 px-4 rounded-xl bg-red-600 text-white text-center font-semibold text-base shadow-sm active:scale-[0.99] hover:bg-red-700 transition-all"
          >
            Iniciar sesión
          </Link>

          <Link
            href="/tienda"
            className="w-full py-3.5 px-4 rounded-xl bg-white text-zinc-800 text-center font-semibold text-base border border-zinc-200 active:scale-[0.99] hover:bg-zinc-50 transition-all"
          >
            Entrar como invitado
          </Link>
        </div>
      </div>
    </main>
  );
}