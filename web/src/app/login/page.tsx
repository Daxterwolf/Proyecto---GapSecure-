"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginUsuario, verificarCodigo2FALogin } from "@/lib/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function LoginPage() {
  const router = useRouter();

  // Alternar entre Iniciar Sesión y Registrarse
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Campos de formulario
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [rut, setRut] = useState("");
  const [email, setEmail] = useState("auditor.prueba@gapsecure.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Estado para vinculación 2FA obligatoria durante el registro
  const [setup2FAData, setSetup2FAData] = useState<{
    secret: string;
    otpauth_url: string;
    qr_base64: string;
  } | null>(null);
  const [register2FACode, setRegister2FACode] = useState("");

  // Estado para el segundo paso del Login (TOTP 6 dígitos)
  const [step2FA, setStep2FA] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [code2FA, setCode2FA] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await loginUsuario(email, password);
      if (res.requires_2fa && res.temp_token) {
        setTempToken(res.temp_token);
        setStep2FA(true);
        setCode2FA("");
      } else {
        router.push("/");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Error de conexión con el servidor SGSI");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/registro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_rol: 2,
          nombre_completo: nombreCompleto.trim(),
          rut: rut.trim(),
          correo: email.trim(),
          password,
          es_2fa_activo: false,
          activo: false,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "No se pudo iniciar el registro.");
      }

      // Mostrar QR obligatorio antes de habilitar la cuenta
      setSetup2FAData(data);
      setRegister2FACode("");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Error de conexión al registrar usuario.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRegister2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/registro/confirmar-2fa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          correo: email.trim(),
          code: register2FACode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Código 2FA inválido.");
      }

      setSetup2FAData(null);
      setIsRegisterMode(false);
      setRegister2FACode("");
      setPassword("");
      setSuccessMsg(
        "Cuenta y 2FA activados correctamente. Ingresa tus credenciales para entrar."
      );
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Error al validar el código 2FA.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempToken) return;
    setError(null);
    setLoading(true);

    try {
      await verificarCodigo2FALogin(tempToken, code2FA);
      router.push("/");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Código 2FA inválido");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVolverCredenciales = () => {
    setStep2FA(false);
    setTempToken(null);
    setCode2FA("");
    setSetup2FAData(null);
    setRegister2FACode("");
    setError(null);
  };

  const whatsappUrl = `https://wa.me/56961793745?text=${encodeURIComponent(
    "Hola, necesito soporte o información sobre la plataforma GapSecure."
  )}`;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0c1829] text-slate-100 flex flex-col items-center justify-between py-10 px-4 select-none">
      {/* Imagen de edificios corporativos */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105"
        style={{
          backgroundImage: "url('/img/edificios-fondo.jpg')",
          filter: "brightness(0.62) contrast(1.06) saturate(0.95)",
        }}
      />

      {/* Viñeta sutil */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(12, 26, 46, 0.12) 0%, rgba(8, 17, 32, 0.65) 100%), linear-gradient(to bottom, rgba(10, 22, 40, 0.25) 0%, rgba(8, 16, 30, 0.55) 100%)",
        }}
      />

      {/* Emblema superior centrado */}
      <header className="relative z-10 flex flex-col items-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-[#16243b]/45 backdrop-blur-md shadow-lg">
          <svg
            className="h-6 w-6 text-slate-100/90"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3l7 3v6c0 4.97-3.05 8.85-7 10-3.95-1.15-7-5.03-7-10V6l7-3z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.5 12.2l1.8 1.8 3.5-3.8"
            />
          </svg>
        </div>
      </header>

      {/* Tarjeta principal */}
      <main className="relative z-10 w-full max-w-2xl rounded-2xl shadow-[0_28px_70px_rgba(4,10,22,0.65)] border border-white/20 bg-[#152238]/42 backdrop-blur-md overflow-hidden">
        <div className="relative z-10 flex flex-col items-center px-6 py-12 md:py-14">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-[0.42em] text-[#e2be78] uppercase text-center pl-[0.42em] drop-shadow-sm">
            GAPSECURE
          </h1>
          <p className="mt-3 text-[11px] sm:text-xs tracking-[0.28em] uppercase text-slate-100/85 text-center">
            {step2FA
              ? "VERIFICACIÓN EN DOS PASOS · CONTROL A.8.5"
              : setup2FAData
              ? "VINCULACIÓN OBLIGATORIA MFA · CONTROL A.8.5"
              : isRegisterMode
              ? "REGISTRO DE AUDITOR · ISO/IEC 27001:2022"
              : "AUDITORÍA AUTOMATIZADA · ISO/IEC 27001:2022"}
          </p>

          {/* PASO 2 DE REGISTRO: ESCANEAR QR OBLIGATORIO */}
          {setup2FAData ? (
            <form
              onSubmit={handleConfirmRegister2FA}
              className="mt-8 w-full max-w-sm space-y-5"
            >
              <div className="rounded-2xl border border-[#d4af6a]/30 bg-[#0d1829]/70 p-4 text-center space-y-3">
                <p className="text-xs text-slate-200">
                  Escanea este código QR con{" "}
                  <span className="font-semibold text-[#f0d394]">
                    Google Authenticator
                  </span>{" "}
                  o{" "}
                  <span className="font-semibold text-[#f0d394]">
                    Microsoft Authenticator
                  </span>{" "}
                  para activar tu cuenta:
                </p>

                <div className="flex justify-center">
                  <div className="rounded-xl bg-white p-2.5 shadow-md">
                    <img
                      src={setup2FAData.qr_base64}
                      alt="Código QR 2FA GapSecure"
                      className="h-40 w-40 object-contain"
                    />
                  </div>
                </div>

                <p className="text-[10px] font-mono text-slate-300 break-all">
                  Clave manual: {setup2FAData.secret}
                </p>
              </div>

              <div>
                <label className="block text-center text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                  Ingresa el Código de 6 Dígitos
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={register2FACode}
                  onChange={(e) =>
                    setRegister2FACode(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  placeholder="000000"
                  className="w-full rounded-full border border-[#d4af6a]/50 bg-[#0d1829]/75 px-5 py-3.5 text-center font-mono text-2xl tracking-[0.5em] text-[#f0d394] placeholder-slate-500 focus:border-[#d4af6a] focus:outline-none transition-all"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-2.5 text-center text-xs text-red-200">
                  {error}
                </div>
              )}

              <div className="pt-2 flex flex-col items-center gap-3">
                <button
                  type="submit"
                  disabled={loading || register2FACode.length !== 6}
                  className="w-full rounded-full border border-[#d4af6a] bg-[#d4af6a]/20 px-10 py-3 text-xs font-medium tracking-[0.24em] uppercase text-[#f0d394] hover:bg-[#d4af6a] hover:text-[#121a2a] disabled:opacity-50 transition-all duration-300 shadow-[0_0_25px_rgba(212,175,106,0.25)]"
                >
                  {loading ? "ACTIVANDO CUENTA..." : "ACTIVAR CUENTA Y 2FA"}
                </button>

                <button
                  type="button"
                  onClick={handleVolverCredenciales}
                  className="text-[11px] tracking-[0.18em] uppercase text-slate-300 hover:text-[#f0d394] transition-colors"
                >
                  ← Cancelar y volver
                </button>
              </div>
            </form>
          ) : !step2FA ? (
            /* FORMULARIO PRINCIPAL: INGRESAR O REGISTRARSE */
            <form
              onSubmit={isRegisterMode ? handleRegister : handleLogin}
              className="mt-9 w-full max-w-md space-y-4"
            >
              {isRegisterMode && (
                <>
                  <div>
                    <label className="block text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                      Nombre Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Ej. Matías Wastavino"
                      className="w-full rounded-full border border-white/20 bg-[#0d1829]/65 px-5 py-3 text-sm text-slate-100 placeholder-slate-400 focus:border-[#d4af6a] focus:bg-[#0d1829]/85 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                      RUT
                    </label>
                    <input
                      type="text"
                      required
                      value={rut}
                      onChange={(e) => setRut(e.target.value)}
                      placeholder="12.345.678-9"
                      className="w-full rounded-full border border-white/20 bg-[#0d1829]/65 px-5 py-3 text-sm text-slate-100 placeholder-slate-400 focus:border-[#d4af6a] focus:bg-[#0d1829]/85 focus:outline-none transition-all"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                  Correo Corporativo
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="auditor@empresa.com"
                  className="w-full rounded-full border border-white/20 bg-[#0d1829]/65 px-5 py-3 text-sm text-slate-100 placeholder-slate-400 focus:border-[#d4af6a] focus:bg-[#0d1829]/85 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-full border border-white/20 bg-[#0d1829]/65 px-5 py-3 pr-14 text-sm text-slate-100 placeholder-slate-400 focus:border-[#d4af6a] focus:bg-[#0d1829]/85 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] tracking-wider uppercase text-slate-300 hover:text-[#d4af6a] transition-colors"
                  >
                    {showPassword ? "Ocultar" : "Ver"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-2.5 text-center text-xs text-red-200">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/70 px-4 py-2.5 text-center text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}

              {/* BOTONES INGRESAR Y REGISTRARSE LADO A LADO */}
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  type={!isRegisterMode ? "submit" : "button"}
                  disabled={loading}
                  onClick={() => {
                    if (isRegisterMode) {
                      setIsRegisterMode(false);
                      setError(null);
                      setSuccessMsg(null);
                    }
                  }}
                  className={`w-full sm:w-44 rounded-full border px-6 py-3 text-xs font-medium tracking-[0.24em] uppercase transition-all duration-300 disabled:opacity-50 ${
                    !isRegisterMode
                      ? "border-[#d4af6a] bg-[#d4af6a]/20 text-[#f0d394] hover:bg-[#d4af6a] hover:text-[#121a2a] shadow-[0_0_25px_rgba(212,175,106,0.25)]"
                      : "border-white/25 bg-[#0d1829]/50 text-slate-200 hover:border-[#d4af6a]/70 hover:text-[#f0d394]"
                  }`}
                >
                  {loading && !isRegisterMode ? "VERIFICANDO..." : "INGRESAR"}
                </button>

                <button
                  type={isRegisterMode ? "submit" : "button"}
                  disabled={loading}
                  onClick={() => {
                    if (!isRegisterMode) {
                      setIsRegisterMode(true);
                      setEmail("");
                      setPassword("");
                      setError(null);
                      setSuccessMsg(null);
                    }
                  }}
                  className={`w-full sm:w-44 rounded-full border px-6 py-3 text-xs font-medium tracking-[0.24em] uppercase transition-all duration-300 disabled:opacity-50 ${
                    isRegisterMode
                      ? "border-[#d4af6a] bg-[#d4af6a]/20 text-[#f0d394] hover:bg-[#d4af6a] hover:text-[#121a2a] shadow-[0_0_25px_rgba(212,175,106,0.25)]"
                      : "border-white/25 bg-[#0d1829]/50 text-slate-200 hover:border-[#d4af6a]/70 hover:text-[#f0d394]"
                  }`}
                >
                  {loading && isRegisterMode ? "GENERANDO QR..." : "REGISTRARSE"}
                </button>
              </div>
            </form>
          ) : (
            /* VERIFICACIÓN 2FA DURANTE EL LOGIN */
            <form
              onSubmit={handleVerify2FA}
              className="mt-10 w-full max-w-sm space-y-5"
            >
              <div className="rounded-2xl border border-[#d4af6a]/30 bg-[#0d1829]/60 p-4 text-center">
                <p className="text-xs text-slate-200">
                  Ingresa el código de 6 dígitos generado por tu aplicación
                  autenticadora para{" "}
                  <span className="font-semibold text-[#f0d394]">{email}</span>.
                </p>
              </div>

              <div>
                <label className="block text-center text-[10px] tracking-[0.24em] uppercase text-slate-200/90 mb-2">
                  Código de Verificación (TOTP)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={code2FA}
                  onChange={(e) =>
                    setCode2FA(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full rounded-full border border-[#d4af6a]/50 bg-[#0d1829]/75 px-5 py-3.5 text-center font-mono text-2xl tracking-[0.5em] text-[#f0d394] placeholder-slate-500 focus:border-[#d4af6a] focus:outline-none transition-all"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-400/40 bg-red-950/70 px-4 py-2.5 text-center text-xs text-red-200">
                  {error}
                </div>
              )}

              <div className="pt-2 flex flex-col items-center gap-3">
                <button
                  type="submit"
                  disabled={loading || code2FA.length !== 6}
                  className="w-full rounded-full border border-[#d4af6a] bg-[#d4af6a]/20 px-10 py-3 text-xs font-medium tracking-[0.28em] uppercase text-[#f0d394] hover:bg-[#d4af6a] hover:text-[#121a2a] disabled:opacity-50 transition-all duration-300 shadow-[0_0_25px_rgba(212,175,106,0.25)]"
                >
                  {loading ? "VALIDANDO CÓDIGO..." : "CONFIRMAR ACCESO"}
                </button>

                <button
                  type="button"
                  onClick={handleVolverCredenciales}
                  className="text-[11px] tracking-[0.18em] uppercase text-slate-300 hover:text-[#f0d394] transition-colors"
                >
                  ← Volver a credenciales
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Pie interno de la tarjeta */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/15 px-8 py-4 text-[10px] tracking-[0.2em] uppercase text-slate-200/85">
          <div className="flex items-center gap-3">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>SHA-256 · MFA TOTP</span>
          </div>

          <div className="hidden sm:block">
            <span>TLS 1.3 · SGSI</span>
          </div>
        </div>
      </main>

      {/* Footer inferior con botón Contáctanos directo a WhatsApp */}
      <footer className="relative z-10 flex flex-col items-center gap-3 text-center">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#152238]/65 px-5 py-2 text-[11px] font-medium tracking-[0.22em] uppercase text-slate-100 backdrop-blur-md transition-all duration-300 hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:text-emerald-200 shadow-[0_6px_20px_rgba(4,10,22,0.5)]"
        >
          <svg
            className="h-4 w-4 text-emerald-400"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.459 3.475 1.331 4.988L2 22l5.188-1.359a9.923 9.923 0 004.843 1.258h.004c5.515 0 9.969-4.454 9.969-9.969 0-2.663-1.037-5.167-2.92-7.05A9.903 9.903 0 0012.031 2zm5.821 14.256c-.245.691-1.425 1.321-1.976 1.404-.504.075-1.142.107-1.843-.116-.425-.135-.97-.316-1.668-.618-2.934-1.267-4.85-4.221-4.997-4.417-.146-.195-1.193-1.588-1.193-3.029 0-1.441.756-2.15 1.024-2.443.268-.293.586-.366.781-.366.195 0 .391.002.562.01.18.009.422-.068.66.504.245.586.83 2.027.903 2.173.073.146.122.317.024.512-.098.195-.146.317-.293.488-.146.171-.308.382-.439.512-.146.146-.299.305-.128.598.171.293.759 1.252 1.629 2.028 1.119.998 2.063 1.307 2.356 1.454.293.146.464.122.635-.073.171-.195.732-.854.927-1.147.195-.293.391-.244.659-.146.268.098 1.708.805 2.001.952.293.146.488.22.561.342.073.122.073.708-.172 1.399z" />
          </svg>
          <span>Contáctanos</span>
        </a>

        <p className="text-[11px] font-medium tracking-[0.35em] uppercase text-slate-100/90 drop-shadow">
          GAPSECURE · PLATAFORMA SGSI
        </p>
      </footer>
    </div>
  );
}