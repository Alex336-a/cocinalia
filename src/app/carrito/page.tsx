'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  cambiarCantidadCarrito,
  eliminarDelCarrito,
  guardarCarrito,
  ItemCarrito,
  obtenerCarrito,
  vaciarCarrito,
} from '@/lib/carrito';
import BoletaPagoCocinalia from '@/components/BoletaPagoCocinalia';

type MetodoPago = 'tarjeta' | 'oxxo' | 'spei';

export default function CarritoPage() {
  const router = useRouter();
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [usuario, setUsuario] = useState<any>(null);
  const [perfil, setPerfil] = useState<any>(null);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('tarjeta');
  const [procesando, setProcesando] = useState(false);

  const [pedidoConfirmado, setPedidoConfirmado] = useState<{
    idOrden?: string;
    folio: string;
    metodo: MetodoPago;
    total: number;
    referencia: string;
    articulosRespaldo: ItemCarrito[];
  } | null>(null);
  const [modalCancelarAbierto, setModalCancelarAbierto] = useState(false);
  const [cancelandoOrden, setCancelandoOrden] = useState(false);
  const [ordenCancelada, setOrdenCancelada] = useState(false);

  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [expiracion, setExpiracion] = useState('');
  const [cvv, setCvv] = useState('');

  useEffect(() => {
    setItems(obtenerCarrito());
    cargarDatosCliente();
  }, []);

  async function cargarDatosCliente() {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      setUsuario(data.user);
      const { data: datosPerfil } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (datosPerfil) setPerfil(datosPerfil);
    }
  }

  async function cerrarSesionRapida() {
    await supabase.auth.signOut();
    setUsuario(null);
    setPerfil(null);
    setMenuUsuarioAbierto(false);
    router.refresh();
  }

  function actualizarCantidad(id: string, delta: number) {
    cambiarCantidadCarrito(id, delta);
    setItems(obtenerCarrito());
  }

  function borrarProductoIndividual(id: string) {
    eliminarDelCarrito(id);
    setItems(obtenerCarrito());
  }

  const inicialesUsuario = perfil
    ? `${perfil.nombre?.[0] || ''}${perfil.apellidos?.[0] || ''}`.toUpperCase() || 'US'
    : usuario?.email?.[0]?.toUpperCase() || null;

  const subtotal = items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const metaEnvioGratis = 999;
  const faltanteEnvioGratis = Math.max(0, metaEnvioGratis - subtotal);
  const envio = subtotal >= metaEnvioGratis || subtotal === 0 ? 0 : 129;
  const total = subtotal + envio;

  async function finalizarCompra(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario || items.length === 0) return;

    setProcesando(true);
    await new Promise((res) => setTimeout(res, 2400));

    const folio = `COC-${Math.floor(100000 + Math.random() * 900000)}`;
    const referencia =
      metodoPago === 'oxxo'
        ? '93849271036584'
        : metodoPago === 'spei'
        ? '646180849271036589'
        : `AUT-${Math.floor(100000 + Math.random() * 900000)}`;

    const copiaArticulos = [...items];

    const { data: ordenCreada } = await supabase
      .from('ordenes')
      .insert({
        usuario_id: usuario.id,
        total,
        estado: metodoPago === 'tarjeta' ? 'pagado' : 'pendiente_pago',
        metodo_pago: metodoPago,
        productos: copiaArticulos,
        direccion_envio: perfil || {},
      })
      .select('id')
      .single();

    vaciarCarrito();
    setItems([]);
    setProcesando(false);
    setOrdenCancelada(false);
    setPedidoConfirmado({
      idOrden: ordenCreada?.id,
      folio,
      metodo: metodoPago,
      total,
      referencia,
      articulosRespaldo: copiaArticulos,
    });
  }

  async function confirmarCancelacionOrden() {
    if (!pedidoConfirmado) return;
    setCancelandoOrden(true);

    if (pedidoConfirmado.idOrden) {
      await supabase
        .from('ordenes')
        .update({ estado: 'cancelado' })
        .eq('id', pedidoConfirmado.idOrden);
    }

    // Restaurar los artículos en la bolsa para que el cliente no pierda su selección
    guardarCarrito(pedidoConfirmado.articulosRespaldo);
    setItems(pedidoConfirmado.articulosRespaldo);

    setCancelandoOrden(false);
    setModalCancelarAbierto(false);
    setOrdenCancelada(true);
  }

  function salirDePantallaFinal(irATienda: boolean) {
    setPedidoConfirmado(null);
    setOrdenCancelada(false);
    setModalCancelarAbierto(false);
    if (irATienda) {
      router.push('/tienda');
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#FAF9F7] text-zinc-900 flex flex-col">
      {/* Encabezado limpio, amplio y centrado */}
      <header className="bg-white border-b border-zinc-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-20 grid grid-cols-2 md:grid-cols-3 items-center">
          <div className="flex items-center justify-start">
            <Link
              href="/tienda"
              onClick={() => salirDePantallaFinal(false)}
              className="inline-flex items-center"
            >
              <img
                src="/logo.webp"
                alt="Cocinalia"
                className="h-10 sm:h-11 w-auto object-contain"
              />
            </Link>
          </div>

          <div className="hidden md:flex items-center justify-center gap-3 text-xs font-medium text-zinc-400">
            <span className={!pedidoConfirmado ? 'text-zinc-900 font-semibold' : ''}>
              1. Bolsa de compra
            </span>
            <span className="text-zinc-300">—</span>
            <span className={!pedidoConfirmado && items.length > 0 ? 'text-red-600 font-semibold' : ''}>
              2. Envío y Pago
            </span>
            <span className="text-zinc-300">—</span>
            <span
              className={
                ordenCancelada
                  ? 'text-red-600 font-semibold'
                  : pedidoConfirmado
                  ? 'text-emerald-600 font-semibold'
                  : ''
              }
            >
              3. {ordenCancelada ? 'Cancelada' : 'Confirmación'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-4 sm:gap-5 relative">
            <Link
              href="/tienda"
              onClick={() => salirDePantallaFinal(false)}
              className="text-xs sm:text-sm font-semibold text-zinc-700 hover:text-red-600 transition-colors"
            >
              Volver al catálogo
            </Link>

            {usuario && inicialesUsuario ? (
              <div className="relative pl-4 sm:pl-5 border-l border-zinc-200">
                <button
                  type="button"
                  onClick={() => setMenuUsuarioAbierto(!menuUsuarioAbierto)}
                  aria-label="Sesión activa"
                  className="w-9 h-9 rounded-full bg-red-600 text-white font-bold italic text-xs flex items-center justify-center shadow-xs hover:bg-red-700 transition-colors cursor-pointer"
                >
                  {inicialesUsuario}
                </button>

                {menuUsuarioAbierto && (
                  <div className="absolute right-0 mt-2.5 w-60 bg-white rounded-2xl shadow-lg border border-zinc-200/90 p-4 text-left z-40 space-y-3">
                    <div className="border-b border-zinc-100 pb-2.5">
                      <p className="text-xs font-bold text-zinc-900 truncate">
                        {perfil?.nombre ? `${perfil.nombre} ${perfil.apellidos || ''}` : 'Cliente Cocinalia'}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{usuario.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={cerrarSesionRapida}
                      className="w-full text-left text-xs font-semibold text-red-600 hover:text-red-700 py-1"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/cuenta"
                className="pl-4 sm:pl-5 border-l border-zinc-200 text-xs font-semibold text-zinc-700 hover:text-red-600"
              >
                Iniciar sesión
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Modal de procesamiento de pago */}
      {procesando && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-200 max-w-sm w-full p-8 text-center space-y-5">
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-[3px] border-zinc-100 border-t-red-600 animate-spin" />
              <div className="flex items-end gap-1.5 h-5">
                <span className="w-1 h-3.5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1 h-5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1 h-3.5 bg-red-600 rounded-full animate-bounce" />
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-bold text-zinc-900">Espera por favor...</p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {metodoPago === 'tarjeta'
                  ? 'Estamos validando tu transacción de forma cifrada con la institución bancaria.'
                  : metodoPago === 'oxxo'
                  ? 'Estamos generando tu ficha oficial de pago en tiendas OXXO.'
                  : 'Estamos asignando tu cuenta CLABE interbancaria para transferencia SPEI.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal de aviso de confirmación para cancelar compra */}
      {modalCancelarAbierto && pedidoConfirmado && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-200 max-w-sm w-full p-6 sm:p-7 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-zinc-900">¿Cancelar compra?</h2>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Se anulará el folio <strong>{pedidoConfirmado.folio}</strong> y tus artículos regresarán a tu bolsa por si deseas comprarlos después.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={cancelandoOrden}
                onClick={() => setModalCancelarAbierto(false)}
                className="py-2.5 px-4 rounded-xl border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-stone-50"
              >
                No, conservar
              </button>
              <button
                type="button"
                disabled={cancelandoOrden}
                onClick={confirmarCancelacionOrden}
                className="py-2.5 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {cancelandoOrden ? 'Cancelando...' : 'Sí, cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-12 sm:py-16 flex flex-col justify-center">
        {pedidoConfirmado ? (
          ordenCancelada ? (
            <div className="max-w-lg mx-auto w-full bg-white rounded-2xl border border-zinc-200/90 p-8 sm:p-10 text-center space-y-6 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 border border-red-200/70 flex items-center justify-center mx-auto">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </div>

              <div className="space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-[11px] font-bold tracking-wider uppercase text-zinc-600">
                  Folio anulado: {pedidoConfirmado.folio}
                </span>
                <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
                  Compra cancelada correctamente
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">
                  No se realizará ningún cargo. Tus artículos siguen guardados en tu bolsa por si deseas retomar tu compra.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => salirDePantallaFinal(true)}
                  className="block w-full py-3.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
                >
                  Volver al catálogo Cocinalia
                </button>
                <button
                  type="button"
                  onClick={() => salirDePantallaFinal(false)}
                  className="block w-full py-2.5 rounded-xl border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-stone-50 transition-colors"
                >
                  Ver artículos guardados en mi bolsa
                </button>
              </div>
            </div>
          ) : pedidoConfirmado.metodo === 'oxxo' || pedidoConfirmado.metodo === 'spei' ? (
            <div className="w-full space-y-5">
              <BoletaPagoCocinalia
                metodo={pedidoConfirmado.metodo}
                ordenId={pedidoConfirmado.idOrden || pedidoConfirmado.folio}
                total={pedidoConfirmado.total}
                onCancelarOrden={() => setModalCancelarAbierto(true)}
                cancelando={cancelandoOrden}
              />

              <div className="max-w-xl mx-auto">
                <button
                  type="button"
                  onClick={() => salirDePantallaFinal(true)}
                  className="block w-full py-3.5 rounded-xl bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 transition-colors"
                >
                  Continuar explorando el catálogo
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-xl mx-auto w-full bg-white rounded-2xl border border-zinc-200/90 p-8 sm:p-10 text-center space-y-6 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center mx-auto">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              </div>

              <div className="space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-[11px] font-bold tracking-wider uppercase text-zinc-700">
                  Folio de orden: {pedidoConfirmado.folio}
                </span>
                <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
                  ¡Gracias por tu compra en Cocinalia!
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500">
                  Hemos registrado los detalles de tu orden en tu historial de cuenta.
                </p>
              </div>

              <div className="rounded-xl bg-stone-50 border border-zinc-200 p-4 text-xs text-zinc-600">
                Autorización bancaria: <strong className="text-zinc-900">{pedidoConfirmado.referencia}</strong>.
                Recibirás notificación en cuanto tu paquete salga de nuestro almacén.
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => salirDePantallaFinal(true)}
                  className="block w-full py-3.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
                >
                  Continuar explorando el catálogo
                </button>
              </div>
            </div>
          )
        ) : items.length === 0 ? (
          <div className="max-w-lg mx-auto w-full bg-white rounded-2xl border border-zinc-200/90 p-10 sm:p-12 text-center space-y-6 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-stone-100 border border-zinc-200/80 text-zinc-700 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
              </svg>
            </div>

            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
                Tu bolsa de compras está vacía
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 max-w-sm mx-auto leading-relaxed">
                Descubre nuestra colección de ollas express, baterías de acero inoxidable y sartenes de alto rendimiento.
              </p>
            </div>

            <div className="pt-1">
              <Link
                href="/tienda"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors shadow-xs"
              >
                Explorar colección Cocinalia
              </Link>
            </div>

            <div className="pt-6 border-t border-zinc-100 grid grid-cols-3 gap-3 text-[11px] text-zinc-500">
              <div>
                <p className="font-semibold text-zinc-800">Pago seguro</p>
                <p>Tarjeta, OXXO y SPEI</p>
              </div>
              <div>
                <p className="font-semibold text-zinc-800">Envío protegido</p>
                <p>Cobertura nacional</p>
              </div>
              <div>
                <p className="font-semibold text-zinc-800">Garantía oficial</p>
                <p>Calidad certificada</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Columna izquierda: Artículos con control + / - y bote de basura */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-zinc-200/90 p-6 sm:p-8 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                <h1 className="text-lg sm:text-xl font-bold text-zinc-900">
                  Artículos en tu bolsa ({items.reduce((acc, i) => acc + i.cantidad, 0)})
                </h1>
                {faltanteEnvioGratis > 0 ? (
                  <span className="text-xs text-zinc-500">
                    Agrega <strong className="text-zinc-900">${faltanteEnvioGratis.toLocaleString('es-MX')}</strong> más para envío gratis
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-emerald-600">
                    ¡Tienes envío gratis!
                  </span>
                )}
              </div>

              <div className="divide-y divide-zinc-100">
                {items.map((item) => (
                  <div key={item.id} className="py-5 flex items-center gap-4 sm:gap-5">
                    <img
                      src={item.imagen}
                      alt={item.nombre}
                      className="w-20 h-20 rounded-xl object-cover bg-stone-100 border border-zinc-200/60 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                        {item.categoria}
                      </span>
                      <p className="text-sm font-bold text-zinc-900 line-clamp-2">{item.nombre}</p>
                      <p className="text-xs font-semibold text-zinc-600">
                        ${item.precio.toLocaleString('es-MX')} MXN
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-2 border border-zinc-200 rounded-xl px-2.5 py-1.5 bg-stone-50">
                        <button
                          type="button"
                          onClick={() => actualizarCantidad(item.id, -1)}
                          className="w-6 h-6 text-sm font-bold text-zinc-600 hover:text-red-600"
                          aria-label="Disminuir cantidad"
                        >
                          −
                        </button>
                        <span className="text-xs font-bold w-5 text-center">{item.cantidad}</span>
                        <button
                          type="button"
                          onClick={() => actualizarCantidad(item.id, 1)}
                          className="w-6 h-6 text-sm font-bold text-zinc-600 hover:text-red-600"
                          aria-label="Aumentar cantidad"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => borrarProductoIndividual(item.id)}
                        title="Eliminar este artículo"
                        aria-label={`Eliminar ${item.nombre}`}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Columna derecha: Envío y pago */}
            <form
              onSubmit={finalizarCompra}
              className="lg:col-span-5 bg-white rounded-2xl border border-zinc-200/90 p-6 sm:p-8 space-y-6 shadow-xs"
            >
              <h2 className="text-lg font-bold text-zinc-900 border-b border-zinc-100 pb-4">
                Resumen de compra
              </h2>

              {usuario && perfil ? (
                <div className="rounded-xl bg-stone-50 border border-zinc-200/80 p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-900">
                      Destino: {perfil.nombre} {perfil.apellidos}
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      Dirección verificada
                    </span>
                  </div>
                  <p className="text-zinc-600">
                    {perfil.calle} #{perfil.numero_exterior}
                    {perfil.numero_interior ? `, Int. ${perfil.numero_interior}` : ''}, Col. {perfil.colonia}
                  </p>
                  <p className="text-zinc-500">
                    CP {perfil.codigo_postal} — {perfil.ciudad}, {perfil.estado}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-4 text-xs space-y-2.5">
                  <p className="font-semibold text-amber-950">
                    Inicia sesión para vincular tu dirección de envío
                  </p>
                  <Link
                    href="/cuenta"
                    className="inline-block px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
                  >
                    Iniciar sesión o registrarme
                  </Link>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Método de pago
                </label>

                <button
                  type="button"
                  onClick={() => setMetodoPago('tarjeta')}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs flex items-center justify-between transition-all ${
                    metodoPago === 'tarjeta'
                      ? 'border-red-600 bg-red-50/30 font-bold text-zinc-900 ring-1 ring-red-600/20'
                      : 'border-zinc-200 text-zinc-700 hover:bg-stone-50'
                  }`}
                >
                  <span>Tarjeta de débito o crédito</span>
                  <span className="text-[11px] font-semibold text-emerald-600">Visa / MC</span>
                </button>

                {metodoPago === 'tarjeta' && (
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-zinc-200 space-y-2.5">
                    <input
                      type="text"
                      required
                      maxLength={19}
                      value={numeroTarjeta}
                      onChange={(e) => setNumeroTarjeta(e.target.value)}
                      placeholder="Número de tarjeta (16 dígitos)"
                      className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-red-600"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={expiracion}
                        onChange={(e) => setExpiracion(e.target.value)}
                        placeholder="MM/AA"
                        className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-red-600"
                      />
                      <input
                        type="password"
                        required
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        placeholder="CVV"
                        className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2.5 text-xs focus:outline-none focus:border-red-600"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setMetodoPago('oxxo')}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs flex items-center justify-between transition-all ${
                    metodoPago === 'oxxo'
                      ? 'border-red-600 bg-red-50/30 font-bold text-zinc-900 ring-1 ring-red-600/20'
                      : 'border-zinc-200 text-zinc-700 hover:bg-stone-50'
                  }`}
                >
                  <span>Pago en efectivo en OXXO</span>
                  <span className="text-[11px] text-zinc-500">Ficha digital</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMetodoPago('spei')}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs flex items-center justify-between transition-all ${
                    metodoPago === 'spei'
                      ? 'border-red-600 bg-red-50/30 font-bold text-zinc-900 ring-1 ring-red-600/20'
                      : 'border-zinc-200 text-zinc-700 hover:bg-stone-50'
                  }`}
                >
                  <span>Transferencia SPEI (Depósito)</span>
                  <span className="text-[11px] text-zinc-500">CLABE</span>
                </button>
              </div>

              <div className="border-t border-zinc-100 pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>${subtotal.toLocaleString('es-MX')} MXN</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Envío a domicilio</span>
                  <span className={envio === 0 ? 'text-emerald-600 font-semibold' : ''}>
                    {envio === 0 ? 'GRATIS' : `$${envio} MXN`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-zinc-900 pt-2 border-t border-zinc-100">
                  <span>Total</span>
                  <span>${total.toLocaleString('es-MX')} MXN</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!usuario || procesando}
                className="w-full py-3.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50 shadow-xs"
              >
                Confirmar y pagar pedido
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Pie de página institucional */}
      <footer className="bg-white border-t border-zinc-200/80 py-7 px-5 sm:px-8 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-zinc-800 font-semibold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Envío nacional asegurado a todo México
            </span>
            <span className="text-zinc-600 font-medium">
              Gratis en compras mayores a $999 MXN
            </span>
          </div>

          <p className="text-zinc-400">
            © {new Date().getFullYear()} Cocinalia México. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}