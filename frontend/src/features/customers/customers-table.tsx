"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Search, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { ActiveBadge, originLabel } from "@/components/status-badge";
import { TableSkeleton } from "@/components/table-skeleton";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { Eye } from "lucide-react";
import { EditCustomerDialog } from "@/features/customers/edit-customer-dialog";
import type { Customer, OriginChannel } from "@/lib/types";

const FILTER_CHIPS: { value: OriginChannel | "ALL"; label: string }[] = [
  { value: "ALL", label: "Todos los orígenes" },
  { value: "WHATSAPP", label: originLabel("WHATSAPP") },
  { value: "PHONE_CALL", label: originLabel("PHONE_CALL") },
  { value: "IN_PERSON", label: originLabel("IN_PERSON") },
  { value: "WEB", label: originLabel("WEB") },
];

export function CustomersTable({ active }: { active?: boolean }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "INACTIVE" | "ALL">(
    active === false ? "INACTIVE" : "ACTIVE"
  );
  const [search, setSearch] = useState("");
  const [originFilter, setOriginFilter] = useState<OriginChannel | "ALL">("ALL");
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const queryActive =
    statusFilter === "ACTIVE" ? true : statusFilter === "INACTIVE" ? false : undefined;

  // We ask for size 100 to allow decent client-side filtering without pagination issues.
  const { data, isPending, isError } = useQuery({
    queryKey: customerKeys.list({ active: queryActive, size: 100 }),
    queryFn: () => listCustomers({ active: queryActive, size: 100 }),
  });

  const rows = data?.content ?? [];

  const q = search.trim().toLowerCase();

  const filteredRows = useMemo(() => {
    return rows.filter((c) => {
      if (originFilter !== "ALL" && c.originChannel !== originFilter) return false;
      if (!q) return true;
      return (
        c.legalName.toLowerCase().includes(q) ||
        c.documentNumber.includes(q) ||
        (c.primaryEmail && c.primaryEmail.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
      );
    });
  }, [rows, originFilter, q]);

  function openCustomer(id: number) {
    router.push(`/clientes/${id}`);
  }

  return (
    <div className="space-y-4">
      {/* Selector de estado: Activos vs De baja */}
      <div className="flex items-center gap-1.5 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setStatusFilter("ACTIVE")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            statusFilter === "ACTIVE"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          Clientes Activos
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter("INACTIVE")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            statusFilter === "INACTIVE"
              ? "bg-destructive/15 text-destructive font-bold border border-destructive/30"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          De baja (Inactivos)
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            statusFilter === "ALL"
              ? "bg-muted text-foreground font-semibold"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          Todos los registros
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, documento, correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setOriginFilter(chip.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                originFilter === chip.value
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton /> : null}
        {isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">
            No se pudieron cargar los clientes.
          </p>
        ) : null}
        {!isPending && !isError && filteredRows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              q || originFilter !== "ALL"
                ? "No se encontraron clientes para tu búsqueda"
                : statusFilter === "ACTIVE"
                ? "No hay clientes activos en este momento"
                : statusFilter === "INACTIVE"
                ? "No hay clientes dados de baja"
                : "Aún no hay clientes registrados"
            }
          />
        ) : null}
        {!isPending && !isError && filteredRows.length > 0 ? (
          <>
            <div className="space-y-3 p-3 md:hidden">
              {filteredRows.map((row) => (
                <article
                  key={row.id}
                  role="link"
                  tabIndex={0}
                  className="cursor-pointer rounded-xl border border-border bg-background p-3 hover:bg-muted"
                  onClick={() => openCustomer(row.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openCustomer(row.id);
                    }
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.legalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.documentType} {row.documentNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCustomer(row);
                        }}
                        className="rounded-md p-1 text-muted-foreground hover:bg-muted-foreground/10 hover:text-foreground"
                      >
                        <Eye className="size-4" />
                      </button>
                      <ActiveBadge active={row.active} />
                    </div>
                  </div>
                  <p className="mt-2 truncate text-sm text-muted-foreground">
                    {row.primaryEmail ?? "—"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.district ?? "—"} · {originLabel(row.originChannel)}
                  </p>
                </article>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead>Correo</TableHead>
                    <TableHead>Distrito</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      className="cursor-pointer transition-colors hover:bg-muted"
                      onClick={() => openCustomer(row.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openCustomer(row.id);
                        }
                      }}
                    >
                      <TableCell className="font-medium">{row.legalName}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {row.documentType} {row.documentNumber}
                      </TableCell>
                      <TableCell>{row.primaryEmail ?? "—"}</TableCell>
                      <TableCell>{row.district ?? "—"}</TableCell>
                      <TableCell>{originLabel(row.originChannel)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <ActiveBadge active={row.active} />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCustomer(row);
                            }}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted-foreground/10 hover:text-foreground transition-colors"
                            title="Ver datos del cliente"
                          >
                            <Eye className="size-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        ) : null}
      </div>
      <EditCustomerDialog
        customer={editingCustomer}
        onClose={() => setEditingCustomer(null)}
      />
    </div>
  );
}
