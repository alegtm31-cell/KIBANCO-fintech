import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useFinanceStore } from '../../store/useFinanceStore';
import { KibancoLogo } from '../ui/KibancoLogo';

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
        setErrorMsg(
          'Cerraste la ventana de Google antes de completar el ingreso.'
        );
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
        setErrorMsg(
          'Este correo ya está registrado. Cambia a "Ya tengo cuenta".'
        );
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
    <div className="min-h-dvh bg-[#F4F7FB] text-[#162235] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#FFFFFF] border border-[#DCE4F0] p-7 space-y-5 shadow-[0_12px_32px_-8px_rgba(48,71,107,0.12)]">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <KibancoLogo
              variant="mark"
              theme="dark"
              badge
              size={48}
            />
          </div>
          <h1 className="sr-only">Kibanco</h1>
          <p className="text-xs text-[#526480] leading-relaxed">
            Control financiero multimoneda sincronizado entre tu trabajo, tu casa y tu teléfono.
          </p>
        </div>

        {/* Clean Start Note */}
        <div className="rounded-2xl bg-[#EDF2F8] border border-[#C7D5EB] px-3.5 py-2.5 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#30476B] shrink-0" />
          <p className="text-xs text-[#162235]">
            Tu cuenta inicia limpia en 0, sin datos de prueba.
          </p>
        </div>

        {/* Primary Button (#30476B) */}
        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={loading}
          className="w-full py-3 rounded-xl bg-[#30476B] hover:bg-[#243754] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 transition-all"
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
          <div className="h-px flex-1 bg-[#DCE4F0]" />
          <span className="text-[11px] text-[#788BAB]">o con tu correo</span>
          <div className="h-px flex-1 bg-[#DCE4F0]" />
        </div>

        {/* Email / Password Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-[#EDF2F8] p-1 rounded-xl border border-[#DCE4F0]">
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              authMode === 'register'
                ? 'bg-[#FFFFFF] text-[#30476B] shadow-xs'
                : 'text-[#526480]'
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
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              authMode === 'login'
                ? 'bg-[#FFFFFF] text-[#30476B] shadow-xs'
                : 'text-[#526480]'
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
              className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#788BAB] focus:outline-none focus:border-[#30476B]"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo electrónico"
            className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#788BAB] focus:outline-none focus:border-[#30476B]"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña (mín. 6 caracteres)"
            className="w-full rounded-xl bg-[#F4F7FB] border border-[#DCE4F0] px-3.5 py-2.5 text-xs text-[#162235] placeholder:text-[#788BAB] focus:outline-none focus:border-[#30476B]"
          />

          {errorMsg && (
            <div className="rounded-xl bg-[#FBECEC] border border-[#ECCACA] p-2.5 flex items-center gap-2 text-xs text-[#9E3B3B]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#E8EFFA] hover:bg-[#DCE7F7] border border-[#C7D5EB] text-xs font-semibold text-[#30476B] flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
          >
            {authMode === 'register' ? (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                Registrarme y empezar en cero
              </>
            ) : (
              <>
                <Mail className="w-3.5 h-3.5" />
                Entrar a mi cuenta
              </>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-[#EDF2F8] text-center">
          <button
            type="button"
            onClick={enterDemoMode}
            className="text-xs text-[#526480] hover:text-[#30476B] underline underline-offset-4"
          >
            Explorar vista de ejemplo sin cuenta
          </button>
        </div>
      </div>
    </div>
  );
};
