import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ActiveBadge, RoleBadge } from "@/components/status-badge";
import { UserStatusAction } from "@/features/users/user-status-action";
import type { User } from "@/lib/types";

// The backend has no "name" field: the display name is the part of the email
// before the "@" with its first letter capitalized (admin@x.com -> "Admin").
export function userDisplayName(email: string): string {
  const local = email.split("@")[0] ?? email;
  return local.charAt(0).toUpperCase() + local.slice(1);
}

function UserAvatar({ email }: { email: string }) {
  return (
    <Avatar size="sm">
      <AvatarFallback className="bg-foreground text-xs text-background">
        {email.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

export function UsersTable({ rows }: { rows: User[] }) {
  return (
    <>
      <div className="space-y-3 p-3 md:hidden">
        {rows.map((row) => (
          <article
            key={row.id}
            className="rounded-xl border border-border bg-background p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar email={row.email} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{userDisplayName(row.email)}</p>
                  <p className="truncate text-xs text-muted-foreground">{row.email}</p>
                </div>
              </div>
              <ActiveBadge active={row.active} />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <RoleBadge role={row.role} />
              <UserStatusAction user={row} />
            </div>
          </article>
        ))}
      </div>

      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <UserAvatar email={row.email} />
                    <span className="font-medium">{userDisplayName(row.email)}</span>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{row.email}</TableCell>
                <TableCell>
                  <RoleBadge role={row.role} />
                </TableCell>
                <TableCell>
                  <ActiveBadge active={row.active} />
                </TableCell>
                <TableCell className="text-right">
                  <UserStatusAction user={row} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
