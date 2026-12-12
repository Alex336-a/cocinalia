'use client';

import { useState } from 'react';
import Link from 'next/link';

interface BoletaPagoProps {
  metodo: 'oxxo' | 'spei';
  ordenId: string;
  total: number;
  fechaLimite?: string;
  onCancelarOrden?: () => void;
  cancelando?: boolean;
}

export default function BoletaPagoCocinalia({
  metodo,
  ordenId,
  total,
  fechaLimite,
  onCancelarOrden,
  cancelando = false,
}: BoletaPagoProps) {
  const [copiadoCampo, setCopiadoCampo] = useState<string | null>(null);
  const [generandoImagen, setGenerandoImagen] = useState(false);

  const referenciaOxxo = '93849271036584';
  const referenciaOxxoFormateada = '9384 9271 0365 84';

  const clabeSpei = '646180849271036589';
  const clabeFormateada = '6461 8084 9271 0365 89';
  const conceptoSpei = ordenId.replace(/\D/g, '').padEnd(7, '9337622').slice(0, 7);

  const vigenciaTexto =
    fechaLimite ||
    new Date(Date.now() + 48 * 60 * 60 * 1000).toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const montoExactoTexto = total.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function copiarTexto(valor: string, etiqueta: string) {
    navigator.clipboard.writeText(valor);
    setCopiadoCampo(etiqueta);
    setTimeout(() => setCopiadoCampo(null), 1800);
  }

  function cargarImagen(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function descargarComprobanteImagen() {
    setGenerandoImagen(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1220;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Fondo general
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cabecera superior
      ctx.fillStyle = metodo === 'oxxo' ? '#DC2626' : '#2563EB';
      ctx.fillRect(0, 0, canvas.width, 230);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('COCINALIA MÉXICO', 60, 75);

      ctx.font = '600 22px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(
        metodo === 'oxxo'
          ? 'FICHA OFICIAL DE PAGO EN OXXO'
          : 'BOLETA DE TRANSFERENCIA SPEI',
        60,
        120
      );

      ctx.font = '19px sans-serif';
      ctx.fillText(`Orden #${ordenId.slice(0, 8).toUpperCase()}  ·  Válido hasta: ${vigenciaTexto}`, 60, 165);

      // Tarjeta blanca principal
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(50, 195, 800, 960, 28);
      ctx.fill();

      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cargar e insertar código de barras
      const rutaBarcode = metodo === 'oxxo' ? '/barcode-oxxo.png' : '/barcode-spei.png';
      const imgBarcode = await cargarImagen(rutaBarcode);

      let cursorY = 260;

      if (imgBarcode) {
        const anchoMax = 540;
        const escala = anchoMax / imgBarcode.width;
        const altoFinal = Math.min(220, imgBarcode.height * escala);
        const anchoFinal = imgBarcode.width * (altoFinal / imgBarcode.height);
        const posX = (canvas.width - anchoFinal) / 2;
        ctx.drawImage(imgBarcode, posX, cursorY, anchoFinal, altoFinal);
        cursorY += altoFinal + 45;
      }

      // Línea divisoria
      ctx.strokeStyle = '#F4F4F5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(90, cursorY);
      ctx.lineTo(810, cursorY);
      ctx.stroke();
      cursorY += 55;

      const dibujarFila = (etiqueta: string, valor: string, destacado = false) => {
        ctx.fillStyle = '#71717A';
        ctx.font = '600 21px sans-serif';
        ctx.fillText(etiqueta, 95, cursorY);

        ctx.fillStyle = destacado ? (metodo === 'oxxo' ? '#DC2626' : '#2563EB') : '#18181B';
        ctx.font = destacado ? 'bold 34px sans-serif' : 'bold 26px monospace';
        ctx.fillText(valor, 95, cursorY + 38);
        cursorY += 105;
      };

      if (metodo === 'oxxo') {
        dibujarFila('Tipo de pago', 'Servicios de Cocinalia · OXXO Pay');
        dibujarFila('Código de pago (14 dígitos)', referenciaOxxoFormateada);
        dibujarFila('Monto exacto a pagar', `$${montoExactoTexto} MXN`, true);
        dibujarFila('Vigencia de apartado', `${vigenciaTexto} hrs`);
      } else {
        dibujarFila('Total exacto a transferir', `MX$${montoExactoTexto}`, true);
        dibujarFila('CLABE Interbancaria (18 dígitos)', clabeFormateada);
        dibujarFila('Referencia / Concepto', conceptoSpei);
        dibujarFila('Banco Destino / Beneficiario', 'STP · COCINALIA EQUIPAMIENTO SA DE CV');
      }

      // Pie de imagen
      ctx.fillStyle = '#71717A';
      ctx.font = '18px sans-serif';
      ctx.fillText(
        metodo === 'oxxo'
          ? 'Presenta esta imagen en caja OXXO para escanear el código de barras.'
          : 'Realiza la transferencia por el monto exacto desde tu banca en línea.',
        95,
        1110
      );

      // Descargar como PNG
      const enlace = document.createElement('a');
      enlace.download = `Boleta-Cocinalia-${metodo.toUpperCase()}-${ordenId.slice(0, 6)}.png`;
      enlace.href = canvas.toDataURL('image/png');
      enlace.click();
    } finally {
      setGenerandoImagen(false);
    }
  }

  if (metodo === 'oxxo') {
    return (
      <div className="max-w-xl mx-auto rounded-3xl overflow-hidden shadow-lg border border-zinc-200 bg-zinc-50">
        {/* Cabecera superior estilo OXXO + Cocinalia */}
        <div className="bg-gradient-to-r from-red-700 via-red-600 to-amber-500 text-white px-6 sm:px-8 pt-7 pb-14 relative">
          <div className="flex items-center justify-between gap-4">
            <div className="bg-white px-3 py-1 rounded-lg shadow-xs">
              <img src="/logo.webp" alt="Cocinalia" className="h-6 w-auto object-contain" />
            </div>
            <span className="px-3 py-1 rounded-full bg-black/25 backdrop-blur-xs text-[11px] font-bold uppercase tracking-wider">
              OXXO Pay · Efectivo
            </span>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold leading-snug">
                Paga en un punto de pago OXXO para asegurar tu stock
              </h2>
              <p className="text-xs sm:text-sm text-white/90 mt-1">
                Tu inventario queda apartado hasta el <strong className="font-semibold">{vigenciaTexto}</strong>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/25">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Tarjeta blanca flotante con código de barras real */}
        <div className="px-4 sm:px-6 -mt-8 pb-6">
          <div className="bg-white rounded-2xl border border-zinc-200/90 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-100 bg-zinc-50/60">
              <p className="text-xs sm:text-sm font-semibold text-zinc-800 text-center">
                Muestra el código de barras al pagar o menciona estos datos
              </p>
            </div>

            {/* Imagen real del código de barras OXXO */}
            <div className="px-6 pt-6 pb-4 flex flex-col items-center">
              <div className="bg-white p-3 rounded-xl border border-zinc-100">
                <img
                  src="/barcode-oxxo.png"
                  alt="Código de barras OXXO Pay 93849271036584"
                  className="w-64 sm:w-72 h-auto object-contain"
                />
              </div>
            </div>

            {/* Datos detallados */}
            <div className="px-6 py-4 space-y-4 border-t border-zinc-100 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-400 font-medium">Tipo de pago</p>
                  <p className="font-semibold text-zinc-800 mt-0.5">
                    Servicios de Cocinalia · OXXO Pay
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                  OXXO
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100">
                <div>
                  <p className="text-xs text-zinc-400 font-medium">Código de pago</p>
                  <p className="font-mono text-base font-bold text-zinc-900 mt-0.5">
                    {referenciaOxxoFormateada}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copiarTexto(referenciaOxxo, 'oxxo')}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 hover:border-red-600 text-xs font-semibold text-zinc-700 hover:text-red-600 transition-colors shrink-0"
                >
                  {copiadoCampo === 'oxxo' ? '✓ Copiado' : 'Copiar código'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <div>
                  <p className="text-xs text-zinc-400 font-medium">Monto a pagar</p>
                  <p className="text-xl font-extrabold text-zinc-900 mt-0.5">
                    ${montoExactoTexto} <span className="text-xs font-semibold text-zinc-400">MXN</span>
                  </p>
                </div>
                <span className="text-[11px] text-zinc-400 text-right max-w-[140px]">
                  OXXO cobra una comisión aprox. de $15 MXN en caja
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50/80 border border-emerald-200/80 rounded-xl px-3.5 py-2.5">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                <span>Pagas y se acredita al instante.</span>
              </div>
            </div>

            {/* Descarga directa como imagen PNG */}
            <button
              type="button"
              disabled={generandoImagen}
              onClick={descargarComprobanteImagen}
              className="w-full py-3.5 px-6 border-t border-zinc-100 bg-zinc-50/70 hover:bg-zinc-100 text-red-600 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              <span>
                {generandoImagen ? 'Generando imagen...' : 'Descargar estos datos (Imagen PNG)'}
              </span>
            </button>
          </div>

          {/* Botones inferiores */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href="https://www.google.com/maps/search/OXXO+cerca+de+mi"
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold text-center transition-colors shadow-xs"
            >
              Ver tiendas cercanas
            </a>
            <Link
              href="/cuenta"
              className="py-3 px-4 rounded-xl bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300 text-xs sm:text-sm font-semibold text-center transition-colors"
            >
              Ver en mis compras
            </Link>
          </div>

          {/* Botón visible de Cancelar compra */}
          {onCancelarOrden && (
            <div className="mt-3">
              <button
                type="button"
                disabled={cancelando}
                onClick={onCancelarOrden}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-400 text-xs sm:text-sm font-bold transition-colors"
              >
                {cancelando ? 'Cancelando orden...' : 'Cancelar compra y anular código'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // BOLETA SPEI (TRANSFERENCIA ELECTRÓNICA)
  return (
    <div className="max-w-xl mx-auto rounded-3xl overflow-hidden shadow-lg border border-zinc-200 bg-zinc-100">
      {/* Encabezado azul bancario tipo SPEI */}
      <div className="bg-blue-600 text-white px-6 sm:px-8 pt-7 pb-12">
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="px-2.5 py-1 rounded-md bg-white/15 text-[11px] font-bold uppercase tracking-wider">
            Transferencia Electrónica SPEI
          </span>
          <span className="text-xs text-blue-100 font-mono">
            Orden #{ordenId.slice(0, 8).toUpperCase()}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-blue-50 leading-relaxed">
          Ingresa a tu banca en línea y realiza la transferencia a la siguiente cuenta.{' '}
          <strong className="font-semibold text-white">
            Recuerda que no se pueden hacer pagos en ventanilla.
          </strong>
        </p>
      </div>

      {/* Recibo blanco con borde superior dentado tipo ticket */}
      <div className="px-4 sm:px-6 -mt-6 pb-6">
        <div
          className="h-3 w-full bg-white"
          style={{
            clipPath:
              'polygon(0% 100%, 2.5% 0%, 5% 100%, 7.5% 0%, 10% 100%, 12.5% 0%, 15% 100%, 17.5% 0%, 20% 100%, 22.5% 0%, 25% 100%, 27.5% 0%, 30% 100%, 32.5% 0%, 35% 100%, 37.5% 0%, 40% 100%, 42.5% 0%, 45% 100%, 47.5% 0%, 50% 100%, 52.5% 0%, 55% 100%, 57.5% 0%, 60% 100%, 62.5% 0%, 65% 100%, 67.5% 0%, 70% 100%, 72.5% 0%, 75% 100%, 77.5% 0%, 80% 100%, 82.5% 0%, 85% 100%, 87.5% 0%, 90% 100%, 92.5% 0%, 95% 100%, 97.5% 0%, 100% 100%)',
          }}
        />

        <div className="bg-white rounded-b-2xl border-x border-b border-zinc-200 shadow-sm px-6 py-6 space-y-5">
          {/* Logos Cocinalia + SPEI */}
          <div className="grid grid-cols-2 items-center border-b border-zinc-100 pb-4">
            <div className="flex justify-center border-r border-zinc-100 pr-4">
              <img src="/logo.webp" alt="Cocinalia" className="h-7 w-auto object-contain" />
            </div>
            <div className="flex flex-col items-center pl-4">
              <span className="text-sm font-black tracking-tight text-blue-700">SPEI®</span>
              <span className="text-[10px] text-zinc-400 font-medium">Acreditación inmediata</span>
            </div>
          </div>

          {/* Total y fecha límite */}
          <div className="space-y-3 border-b border-zinc-100 pb-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-600">Total a pagar</span>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold text-blue-600">
                  MX${montoExactoTexto}
                </span>
                <button
                  type="button"
                  onClick={() => copiarTexto(total.toFixed(2), 'monto')}
                  title="Copiar monto exacto"
                  className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                >
                  {copiadoCampo === 'monto' ? (
                    <span className="text-[11px] font-bold">✓</span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-zinc-700">Fecha límite de pago</span>
              <span className="font-bold text-zinc-900">{vigenciaTexto}</span>
            </div>
          </div>

          {/* Datos bancarios con botón individual de copiar */}
          <div className="space-y-3.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-zinc-700">CLABE</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-zinc-900 text-right">
                  {clabeFormateada}
                </span>
                <button
                  type="button"
                  onClick={() => copiarTexto(clabeSpei, 'clabe')}
                  title="Copiar CLABE"
                  className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                >
                  {copiadoCampo === 'clabe' ? (
                    <span className="text-[11px] font-bold">✓</span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-zinc-700">Referencia / Concepto de pago</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-zinc-900">{conceptoSpei}</span>
                <button
                  type="button"
                  onClick={() => copiarTexto(conceptoSpei, 'concepto')}
                  title="Copiar concepto"
                  className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                >
                  {copiadoCampo === 'concepto' ? (
                    <span className="text-[11px] font-bold">✓</span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-zinc-700">Banco Destino</span>
              <span className="font-bold text-zinc-900">STP</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-zinc-700">Beneficiario</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-900 text-right">
                  COCINALIA EQUIPAMIENTO SA DE CV
                </span>
                <button
                  type="button"
                  onClick={() => copiarTexto('COCINALIA EQUIPAMIENTO SA DE CV', 'beneficiario')}
                  title="Copiar beneficiario"
                  className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                >
                  {copiadoCampo === 'beneficiario' ? (
                    <span className="text-[11px] font-bold">✓</span>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Código de barras de referencia de cuenta CLABE */}
          <div className="pt-2 border-t border-zinc-100 flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold mb-1.5">
              Identificador de cuenta SPEI
            </span>
            <img
              src="/barcode-spei.png"
              alt="Código de referencia SPEI 646180849271036589"
              className="w-52 h-auto object-contain opacity-90"
            />
          </div>

          {/* Alerta preventiva ámbar */}
          <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
            <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
            <div>
              <p>
                Recuerda que la CLABE <strong className="font-mono">{clabeSpei}</strong> es única y sólo es válida para esta compra.
              </p>
              <p className="font-bold mt-1">
                Por favor, realiza la transacción por el monto exacto que aparece en el ticket de pago.
              </p>
            </div>
          </div>
        </div>

        {/* Botones inferiores */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={generandoImagen}
            onClick={descargarComprobanteImagen}
            className="py-3 px-4 rounded-xl bg-white hover:bg-zinc-50 text-blue-600 border border-blue-200 text-xs sm:text-sm font-bold uppercase tracking-wide transition-colors"
          >
            {generandoImagen ? 'Generando...' : 'Descargar boleta (PNG)'}
          </button>
          <button
            type="button"
            onClick={() => copiarTexto(clabeSpei, 'clabe_btn')}
            className="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold uppercase tracking-wide transition-colors shadow-xs"
          >
            {copiadoCampo === 'clabe_btn' ? '✓ CLABE Copiada' : 'Copiar CLABE'}
          </button>
        </div>

        {/* Botón visible de Cancelar compra */}
        {onCancelarOrden && (
          <div className="mt-3">
            <button
              type="button"
              disabled={cancelando}
              onClick={onCancelarOrden}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-400 text-xs sm:text-sm font-bold transition-colors"
            >
              {cancelando ? 'Cancelando orden...' : 'Cancelar compra y anular código'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}