"use client";

import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { customerKeys, listAuditLog } from "@/features/customers/services/customers.api";

const FIELD_LABEL: Record<string, string> = {
  legalName: "Razón social / Nombres",
  documentType: "Tipo de documento",
  documentNumber: "Número de documento",
  phone: "Teléfono",
  whatsapp: "WhatsApp",
  primaryEmail: "Correo",
  address: "Dirección",
  district: "Distrito",
  originChannel: "Origen",
  active: "Estado",
  contactData: "Datos de contacto",
  projectType: "Tipo de proyecto",
  referredBy: "Recomendado por",
  photoUrl: "Foto (URL)",
  notes: "Notas internas",
};

// The backend stores every value as text, so "active" arrives as "true"/"false".
function formatValue(fieldName: string, value: string | null): string {
  if (value === null) return "—";
  if (fieldName === "active") return value === "true" ? "Activo" : "Inactivo";
  return value;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function AuditLogTab({ customerId }: { customerId: number }) {
  const auditQuery = useQuery({
    queryKey: customerKeys.auditLog(customerId),
    queryFn: () => listAuditLog(customerId),
  });

  const rows = (auditQuery.data ?? [])
    .slice()
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {auditQuery.isPending ? <TableSkeleton /> : null}
      {auditQuery.isError ? (
        <p className="px-6 py-10 text-center text-sm text-destructive">
          No se pudo cargar la auditoría.
        </p>
      ) : null}
      {!auditQuery.isPending && !auditQuery.isError && rows.length === 0 ? (
        <EmptyState icon={ScrollText} title="Aún no hay cambios auditados" />
      ) : null}
      {!auditQuery.isPending && !auditQuery.isError && rows.length > 0 ? (
        <>
          <div className="space-y-3 p-3 md:hidden">
            {rows.map((row) => (
              <article
                key={row.id}
                className="rounded-xl border border-border bg-background p-3 text-sm"
              >
                <p className="font-medium">{FIELD_LABEL[row.fieldName] ?? row.fieldName}</p>
                <p className="mt-1 text-muted-foreground">
                  {formatValue(row.fieldName, row.oldValue)} →{" "}
                  {formatValue(row.fieldName, row.newValue)}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {row.changedBy ?? "—"} · {formatDateTime(row.changedAt)}
                </p>
              </article>
            ))}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campo</TableHead>
                  <TableHead>Valor anterior</TableHead>
                  <TableHead>Valor nuevo</TableHead>
                  <TableHead>Quién</TableHead>
                  <TableHead>Cuándo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">
                      {FIELD_LABEL[row.fieldName] ?? row.fieldName}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-muted-foreground">
                      {formatValue(row.fieldName, row.oldValue)}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate">
                      {formatValue(row.fieldName, row.newValue)}
                    </TableCell>
                    <TableCell>{row.changedBy ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(row.changedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}
    </div>
  );
}
