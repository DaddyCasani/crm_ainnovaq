"use client";

export function SessionCheckScreen({
  label = "Verificando sesión...",
}: {
  label?: string;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6">
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
