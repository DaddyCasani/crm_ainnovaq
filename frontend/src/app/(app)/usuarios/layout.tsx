import { RoleGuard } from "@/features/auth/role-guard";

export default function UsuariosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard role="ADMIN">{children}</RoleGuard>;
}
