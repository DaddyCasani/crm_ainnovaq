"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/features/auth/auth-provider";
import { SessionCheckScreen } from "@/features/auth/session-check-screen";
import { useLogin } from "@/features/auth/use-login";
import { errorMessage } from "@/lib/api";

const LOGO_SRC = "/ainnnovaqlogof.png";

export function LoginForm() {
  const router = useRouter();
  const { status } = useAuth();
  const login = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    }
  }, [status, router]);

  function validateEmail(val: string): string | null {
    const trimmed = val.trim();
    if (!trimmed) return "Ingresa tu correo electrónico.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Ingresa un correo electrónico válido (ej. usuario@ainnovaq.com).";
    }
    return null;
  }

  function validatePassword(val: string): string | null {
    if (!val) return "Ingresa tu contraseña.";
    if (val.length < 6) return "La contraseña debe tener al menos 6 caracteres.";
    return null;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errEmail = validateEmail(email);
    const errPass = validatePassword(password);
    setEmailError(errEmail);
    setPasswordError(errPass);

    if (errEmail || errPass) return;
    login.mutate({ email: email.trim(), password });
  }

  const loginError = login.error
    ? errorMessage(login.error, "Credenciales no válidas. Verifica tu correo y contraseña.")
    : null;

  if (status === "checking" || status === "authenticated") {
    return <SessionCheckScreen />;
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-start overflow-y-auto bg-background px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:justify-center sm:px-6 sm:py-10">
      <div className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] z-10">
        <ThemeToggle />
      </div>

      <div className="mb-5 flex flex-col items-center text-center sm:mb-8">
        <img
          src={LOGO_SRC}
          alt="AINNOVAQ"
          width={96}
          height={96}
          className="size-16 rounded-full object-cover sm:size-24"
        />
        <h1 className="mt-3 text-xl font-bold tracking-tight sm:mt-4 sm:text-2xl">
          AINNOVAQ
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          CRM · Arquitectura, Construcción y Saneamiento
        </p>
      </div>

      <div className="w-full max-w-[420px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5 sm:space-y-5 sm:p-8">
          <div>
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
              Iniciar sesión
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ingresa tus credenciales para acceder al sistema
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className={emailError ? "text-destructive" : ""}>
              Correo electrónico
            </Label>
            <Input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="usuario@ainnovaq.com"
              value={email}
              aria-invalid={Boolean(emailError || loginError)}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(null);
                if (login.error) login.reset();
              }}
              className={`h-11 rounded-xl px-3.5 transition-colors ${
                emailError || loginError ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
            />
            {emailError && (
              <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <Label htmlFor="password" className={passwordError ? "text-destructive" : ""}>
                Contraseña
              </Label>
              <button
                type="button"
                className="text-left text-xs text-muted-foreground hover:text-foreground sm:text-sm"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                aria-invalid={Boolean(passwordError || loginError)}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (passwordError) setPasswordError(null);
                  if (login.error) login.reset();
                }}
                className={`h-11 rounded-xl px-3.5 pr-10 transition-colors ${
                  passwordError || loginError ? "border-destructive focus-visible:ring-destructive" : ""
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((open) => !open)}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {passwordError && (
              <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{passwordError}</span>
              </p>
            )}
          </div>

          {loginError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Error de autenticación</p>
                <p className="text-[11px] mt-0.5 opacity-90">
                  El correo o la contraseña son incorrectos. Verifica que no haya mayúsculas activadas o espacios adicionales.
                </p>
              </div>
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={login.isPending}
            className="h-11 w-full rounded-full text-sm font-medium"
          >
            {login.isPending ? "Ingresando..." : "Ingresar"}
          </Button>
        </form>

        <p className="border-t border-border bg-muted/70 px-4 py-3 text-center text-[11px] text-muted-foreground sm:px-6 sm:text-xs">
          AINNOVAQ • CRM
        </p>
      </div>
    </div>
  );
}
