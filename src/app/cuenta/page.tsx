'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const ESTADOS_MEXICO = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche',
  'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima',
  'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo',
  'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca',
  'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa',
  'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
];

export default function CuentaPage() {
  const router = useRouter();
  const [modoRegistro, setModoRegistro] = useState(false);
  const [editandoDireccion, setEditandoDireccion] = useState(false);
  const [registroExitoso, setRegistroExitoso] = useState(false);
  const [usuario, setUsuario] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [telefono, setTelefono] = useState('');
  const [calle, setCalle] = useState('');
  const [numeroExterior, setNumeroExterior] = useState('');
  const [numeroInterior, setNumeroInterior] = useState('');
  const [entreCalles, setEntreCalles] = useState('');
  const [referencias, setReferencias] = useState('');
  const [colonia, setColonia] = useState('');
  const [cp, setCp] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [estado, setEstado] = useState('Ciudad de México');

  useEffect(() => {
    verificarSesion();
  }, []);

  async function verificarSesion() {
    try {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUsuario(data.user);
        const { data: perfil } = await supabase
          .from('perfiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (perfil) {
          setNombre(perfil.nombre || '');
          setApellidos(perfil.apellidos || '');
          setTelefono(perfil.telefono || '');
          setCalle(perfil.calle || '');
          setNumeroExterior(perfil.numero_exterior || '');
          setNumeroInterior(perfil.numero_interior || '');
          setEntreCalles(perfil.entre_calles || '');
          setReferencias(perfil.referencias || '');
          setColonia(perfil.colonia || '');
          setCp(perfil.codigo_postal || '');
          setCiudad(perfil.ciudad || '');
          setEstado(perfil.estado || 'Ciudad de México');
        }
      }
    } catch {
      setMensaje('No se pudo conectar con la base de datos. Verifica tu configuración.');
    } finally {
      setCargando(false);
    }
  }

  async function manejarAcceso(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMensaje('');

    try {
      if (modoRegistro) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/tienda`,
            data: {
              nombre: nombre.trim(),
              apellidos: apellidos.trim(),
              telefono: telefono.trim(),
              calle: calle.trim(),
              numero_exterior: numeroExterior.trim(),
              numero_interior: numeroInterior.trim() || null,
              entre_calles: entreCalles.trim(),
              referencias: referencias.trim(),
              colonia: colonia.trim(),
              codigo_postal: cp.trim(),
              ciudad: ciudad.trim(),
              estado,
            },
          },
        });

        if (error) {
          setMensaje(`Error al registrar: ${error.message}`);
          return;
        }

        if (data.user) {
          if (!data.session) {
            setRegistroExitoso(true);
            return;
          }
          router.push('/tienda');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setMensaje(`Correo o contraseña incorrectos: ${error.message}`);
          return;
        }

        router.push('/tienda');
      }
    } catch (err: any) {
      setMensaje(`Error de red: ${err?.message || 'Verifica tu conexión'}`);
    } finally {
      setGuardando(false);
    }
  }

  async function actualizarPerfil(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    setGuardando(true);
    setMensaje('');

    try {
      const { error } = await supabase.from('perfiles').upsert({
        id: usuario.id,
        nombre: nombre.trim(),
        apellidos: apellidos.trim(),
        telefono: telefono.trim(),
        calle: calle.trim(),
        numero_exterior: numeroExterior.trim(),
        numero_interior: numeroInterior.trim() || null,
        entre_calles: entreCalles.trim(),
        referencias: referencias.trim(),
        colonia: colonia.trim(),
        codigo_postal: cp.trim(),
        ciudad: ciudad.trim(),
        estado,
      });

      if (error) {
        setMensaje(`Error: ${error.message}`);
      } else {
        setEditandoDireccion(false);
        setMensaje('Dirección actualizada correctamente.');
      }
    } finally {
      setGuardando(false);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    setUsuario(null);
    setEditandoDireccion(false);
    setModoRegistro(false);
    setEmail('');
    setPassword('');
    setMensaje('');
  }

  if (cargando) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-stone-50 text-sm text-zinc-500">
        Cargando...
      </div>
    );
  }

  const camposDireccion = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Nombre(s)</label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. María Guadalupe"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Apellidos</label>
          <input
            type="text"
            required
            value={apellidos}
            onChange={(e) => setApellidos(e.target.value)}
            placeholder="Ej. Hernández López"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Teléfono celular</label>
          <input
            type="tel"
            required
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Ej. 5512345678"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Código Postal</label>
          <input
            type="text"
            required
            maxLength={5}
            value={cp}
            onChange={(e) => setCp(e.target.value)}
            placeholder="Ej. 06700"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-zinc-700 mb-1">Calle</label>
        <input
          type="text"
          required
          value={calle}
          onChange={(e) => setCalle(e.target.value)}
          placeholder="Ej. Av. Insurgentes Sur"
          className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Número exterior</label>
          <input
            type="text"
            required
            value={numeroExterior}
            onChange={(e) => setNumeroExterior(e.target.value)}
            placeholder="Ej. 450 o S/N"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Número interior <span className="font-normal text-zinc-400">(opcional)</span>
          </label>
          <input
            type="text"
            value={numeroInterior}
            onChange={(e) => setNumeroInterior(e.target.value)}
            placeholder="Ej. Depto. 3B, Int. 12"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-zinc-700 mb-1">
          ¿Entre qué calles está tu domicilio?
        </label>
        <input
          type="text"
          required
          value={entreCalles}
          onChange={(e) => setEntreCalles(e.target.value)}
          placeholder="Ej. Entre calle Álvaro Obregón y calle Durango"
          className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-zinc-700 mb-1">
          Referencias para ubicar tu casa
        </label>
        <textarea
          rows={2}
          required
          value={referencias}
          onChange={(e) => setReferencias(e.target.value)}
          placeholder="Ej. Fachada color blanco con portón negro, frente al parque"
          className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Colonia o Fracc.</label>
          <input
            type="text"
            required
            value={colonia}
            onChange={(e) => setColonia(e.target.value)}
            placeholder="Ej. Roma Norte"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Municipio o Alcaldía</label>
          <input
            type="text"
            required
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
            placeholder="Ej. Cuauhtémoc"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Estado</label>
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="w-full border border-zinc-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-red-600"
          >
            {ESTADOS_MEXICO.map((est) => (
              <option key={est} value={est}>
                {est}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-[100dvh] bg-stone-100 py-8 px-4 flex flex-col items-center justify-center">
      <div className={`w-full ${modoRegistro || editandoDireccion ? 'max-w-xl' : 'max-w-md'} bg-white rounded-2xl shadow-sm border border-zinc-200 p-6 sm:p-8`}>
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-6">
          <Link href="/tienda">
            <img src="/logo.webp" alt="Cocinalia" className="h-7 w-auto object-contain" />
          </Link>
          <Link href="/tienda" className="text-xs font-semibold text-red-600 hover:underline">
            Ir a la tienda
          </Link>
        </div>

        {registroExitoso ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-zinc-900">¡Revisa tu correo electrónico!</h1>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
              Enviamos un enlace de verificación a <strong>{email}</strong>. Confírmalo para activar tu cuenta.
            </p>
            <button
              onClick={() => {
                setRegistroExitoso(false);
                setModoRegistro(false);
              }}
              className="mt-2 px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
            >
              Ir a iniciar sesión
            </button>
          </div>
        ) : usuario ? (
          editandoDireccion ? (
            <form onSubmit={actualizarPerfil} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-lg font-bold text-zinc-900">Editar dirección de entrega</h1>
                <button
                  type="button"
                  onClick={() => setEditandoDireccion(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800"
                >
                  Cancelar
                </button>
              </div>

              {camposDireccion}

              <button
                type="submit"
                disabled={guardando}
                className="w-full py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
              >
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-red-600 text-white font-bold italic text-lg flex items-center justify-center shrink-0">
                  {`${nombre?.[0] || 'C'}${apellidos?.[0] || ''}`.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-zinc-900 truncate">
                    {nombre} {apellidos}
                  </h1>
                  <p className="text-xs text-zinc-500 truncate">{usuario.email}</p>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 border border-zinc-200/80 p-4 space-y-1.5 text-xs text-zinc-700">
                <p className="font-semibold text-zinc-900">Dirección de envío registrada</p>
                <p>
                  {calle} #{numeroExterior}
                  {numeroInterior ? `, Int. ${numeroInterior}` : ''}
                </p>
                <p>
                  Col. {colonia}, CP {cp} — {ciudad}, {estado}
                </p>
                {entreCalles && <p className="text-zinc-500">Entre calles: {entreCalles}</p>}
                {referencias && <p className="text-zinc-500">Ref: {referencias}</p>}
                {telefono && <p className="text-zinc-500">Tel: {telefono}</p>}
              </div>

              {mensaje && (
                <p className="text-xs font-semibold text-center text-emerald-600">{mensaje}</p>
              )}

              <div className="space-y-2.5 pt-1">
                <Link
                  href="/tienda"
                  className="block w-full py-3 rounded-xl bg-red-600 text-white text-center text-sm font-semibold hover:bg-red-700 transition-colors"
                >
                  Continuar comprando en la tienda
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditandoDireccion(true);
                    setMensaje('');
                  }}
                  className="w-full py-2.5 rounded-xl border border-zinc-300 text-zinc-800 text-xs font-semibold hover:bg-zinc-50"
                >
                  Editar mi dirección de entrega
                </button>
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="w-full py-2 text-xs font-semibold text-zinc-500 hover:text-red-600"
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
          )
        ) : (
          <form onSubmit={manejarAcceso} className="space-y-4">
            <h1 className="text-xl font-bold text-zinc-900">
              {modoRegistro ? 'Crear cuenta en Cocinalia' : 'Iniciar sesión'}
            </h1>

            {modoRegistro && camposDireccion}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tucorreo@ejemplo.com"
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Contraseña {modoRegistro && '(mínimo 6 caracteres)'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-600"
              />
            </div>

            {mensaje && <p className="text-xs font-semibold text-red-600">{mensaje}</p>}

            <button
              type="submit"
              disabled={guardando}
              className="w-full py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {guardando ? 'Procesando...' : modoRegistro ? 'Registrarme' : 'Entrar'}
            </button>

            <p className="text-center text-xs text-zinc-600 pt-2">
              {modoRegistro ? '¿Ya tienes cuenta?' : '¿Eres nuevo en Cocinalia?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setModoRegistro(!modoRegistro);
                  setMensaje('');
                }}
                className="text-red-600 font-semibold hover:underline"
              >
                {modoRegistro ? 'Inicia sesión' : 'Crea tu cuenta aquí'}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}