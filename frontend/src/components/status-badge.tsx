import { Badge } from "@/components/ui/badge";
import type {
  ContactChannel,
  DispatchStatus,
  OriginChannel,
  Role,
  ServiceStatus,
} from "@/lib/types";

const SERVICE_LABEL: Record<ServiceStatus, string> = {
  IN_PROGRESS: "En proceso",
  READY_FOR_DELIVERY: "Por despachar",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const SERVICE_CLASS: Record<ServiceStatus, string> = {
  IN_PROGRESS: "bg-stat-blue text-stat-blue-foreground",
  READY_FOR_DELIVERY: "bg-stat-amber text-stat-amber-foreground",
  DELIVERED: "bg-stat-green text-stat-green-foreground",
  CANCELLED: "bg-muted text-muted-foreground",
};

const DISPATCH_LABEL: Record<DispatchStatus, string> = {
  SENT: "Enviado",
  FAILED: "Fallido",
};

const ORIGIN_LABEL: Record<OriginChannel, string> = {
  IN_PERSON: "Presencial",
  PHONE_CALL: "Llamada",
  WHATSAPP: "WhatsApp",
  WEB: "Web",
};

export function serviceStatusLabel(status: ServiceStatus): string {
  return SERVICE_LABEL[status];
}

export function ServiceStatusBadge({ status }: { status: ServiceStatus }) {
  return (
    <Badge variant="secondary" className={SERVICE_CLASS[status]}>
      {SERVICE_LABEL[status]}
    </Badge>
  );
}

export function DispatchStatusBadge({ status }: { status: DispatchStatus }) {
  return (
    <Badge
      variant="secondary"
      className={
        status === "SENT"
          ? "bg-stat-green text-stat-green-foreground"
          : "bg-stat-red text-stat-red-foreground"
      }
    >
      {DISPATCH_LABEL[status]}
    </Badge>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge
      variant="secondary"
      className={
        active
          ? "bg-stat-green text-stat-green-foreground"
          : "bg-muted text-muted-foreground"
      }
    >
      {active ? "Activo" : "Inactivo"}
    </Badge>
  );
}

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  EMPLOYEE: "Empleado",
};

export function roleLabel(role: Role): string {
  return ROLE_LABEL[role];
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <Badge
      variant="secondary"
      className={
        role === "ADMIN"
          ? "bg-stat-amber text-stat-amber-foreground"
          : "bg-stat-blue text-stat-blue-foreground"
      }
    >
      {ROLE_LABEL[role]}
    </Badge>
  );
}

export function originLabel(channel: OriginChannel): string {
  return ORIGIN_LABEL[channel];
}

export function contactChannelLabel(channel: ContactChannel): string {
  return ORIGIN_LABEL[channel];
}
