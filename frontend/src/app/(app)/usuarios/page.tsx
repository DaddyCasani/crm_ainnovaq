import { UsersView } from "@/features/users/users-view";

export default function UsuariosPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestión del equipo de trabajo y permisos de acceso al sistema.
        </p>
      </div>
      <UsersView />
    </div>
  );
}
