import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  LogIn,
  Mail,
  PawPrint,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';

export const AuthGateScreen: React.FC = () => {
  const { loginGoogle, registerEmail, loginEmail, enterDemoMode } =
    useFinanceStore();

  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Cerraste la ventana de Google antes de completar el ingreso.');
      } else {
        setErrorMsg(
          'No se pudo iniciar sesión con Google. Verifica que el proveedor Google esté habilitado en Firebase Authentication.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      if (authMode === 'register') {
        await registerEmail(name, email, password);
      } else {
        await loginEmail(email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('email-already-in-use')) {
        setErrorMsg('Este correo ya está registrado. Cambia a "Ya tengo cuenta".');
      } else if (msg.includes('weak-password')) {
        setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      } else if (
        msg.includes('invalid-credential') ||
        msg.includes('wrong-password') ||
        msg.includes('user-not-found')
      ) {
        setErrorMsg('Correo o contraseña incorrectos.');
      } else {
        setErrorMsg(
          'No se pudo completar el acceso. Verifica tus datos o usa "Continuar con Google".'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#090D16] text-[#F9FAFB] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#111827] border border-[#1F2937] p-6 space-y-5 shadow-2xl">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#10B981]/20 to-[#38BDF8]/20 border border-[#10B981]/40 flex items-center justify-center">
            <span className="font-black text-2xl bg-gradient-to-tr from-[#10B981] to-[#38BDF8] bg-clip-text text-transparent">
              K
            </span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#F9FAFB]">
            Bienvenido a Kibanco
          </h1>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            Tu copiloto financiero multimoneda VE. Regístrate para sincronizar tus bancos, metas, Cashea y Kiba AI entre tu trabajo, tu casa y tu teléfono.
          </p>
        </div>

        {/* Clean Start Guarantee */}
        <div className="rounded-2xl bg-[#090D16] border border-[#10B981]/30 px-3.5 py-2.5 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0" />
          <p className="text-[11px] text-[#F9FAFB]">
            <strong>Cuenta limpia desde cero:</strong> sin datos demo. Tus saldos arrancan en 0 para que cargues tu realidad.
          </p>
        </div>

        {/* Google Sign-In CTA */}
        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-[#10B981] text-[#090D16] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition-all"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          Continuar con Google
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[#1F2937]" />
          <span className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            o con tu correo
          </span>
          <div className="h-px flex-1 bg-[#1F2937]" />
        </div>

        {/* Email / Password Tabs */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#090D16] p-1 rounded-2xl border border-[#1F2937]">
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              authMode === 'register'
                ? 'bg-[#111827] text-[#34D399] border border-[#1F2937]'
                : 'text-[#9CA3AF]'
            }`}
          >
            Crear cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-colors ${
              authMode === 'login'
                ? 'bg-[#111827] text-[#38BDF8] border border-[#1F2937]'
                : 'text-[#9CA3AF]'
            }`}
          >
            Ya tengo cuenta
          </button>
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-2.5">
          {authMode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre"
              className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3.5 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo electrónico"
            className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3.5 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña (mín. 6 caracteres)"
            className="w-full rounded-xl bg-[#090D16] border border-[#1F2937] px-3.5 py-2.5 text-xs text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
          />

          {errorMsg && (
            <div className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/35 p-2.5 flex items-center gap-2 text-[11px] text-[#F87171]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#090D16] border border-[#1F2937] hover:border-[#38BDF8]/60 text-xs font-bold text-[#F9FAFB] flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {authMode === 'register' ? (
              <>
                <UserPlus className="w-3.5 h-3.5 text-[#34D399]" />
                Registrarme y empezar en cero
              </>
            ) : (
              <>
                <Mail className="w-3.5 h-3.5 text-[#38BDF8]" />
                Entrar a mi cuenta
              </>
            )}
          </button>
        </form>

        {/* Optional Demo Escape Hatch */}
        <div className="pt-2 border-t border-[#1F2937]/70 text-center">
          <button
            type="button"
            onClick={enterDemoMode}
            className="text-[11px] text-[#9CA3AF] hover:text-[#38BDF8] inline-flex items-center gap-1"
          >
            <PawPrint className="w-3 h-3" />
            Solo quiero ver cómo luce con datos demo
          </button>
        </div>
      </div>
    </div>
  );
};
