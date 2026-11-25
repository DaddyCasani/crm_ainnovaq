"use client";

import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Send, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { DispatchStatusBadge } from "@/components/status-badge";
import { TableSkeleton } from "@/components/table-skeleton";
import type { Customer } from "@/lib/types";
import { customerKeys, getCustomer } from "@/features/customers/services/customers.api";
import { dispatchKeys, listAllDispatches, type DispatchRow } from "@/features/dispatches/services/dispatches.api";
import { WhatsAppShare } from "@/features/dispatches/whatsapp-share";
import { DispatchReceiptDialog } from "@/features/dispatches/dispatch-receipt-dialog";

type CustomerInfo = { customer: Customer | null; loading: boolean };

function formatDateTime(value: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function DispatchesTable() {
  const [search, setSearch] = useState("");
  const [selectedDispatch, setSelectedDispatch] = useState<DispatchRow | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: dispatchKeys.list(),
    queryFn: listAllDispatches,
  });

  const rawRows = data ?? [];

  const customerIds = [...new Set(rawRows.map((row) => row.customerId))];
  const customerQueries = useQueries({
    queries: customerIds.map((id) => ({
      queryKey: customerKeys.detail(id),
      queryFn: () => getCustomer(id),
    })),
    combine: (results) =>
      new Map<number, CustomerInfo>(
        customerIds.map((id, index) => [
          id,
          {
            customer: results[index]?.data ?? null,
            loading: results[index]?.isPending ?? false,
          },
        ])
      ),
  });

  const customerInfoOf = (customerId: number): CustomerInfo =>
    customerQueries.get(customerId) ?? { customer: null, loading: false };

  const rows = rawRows.filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const cName = customerInfoOf(row.customerId).customer?.legalName?.toLowerCase() ?? "";
    return (
      row.subject.toLowerCase().includes(q) ||
      row.recipientEmail.toLowerCase().includes(q) ||
      row.serviceCode.toLowerCase().includes(q) ||
      cName.includes(q)
    );
  });

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 print:hidden">
        <Input
          placeholder="Buscar por servicio, cliente, asunto o destino..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card print:hidden">
        {isPending ? <TableSkeleton /> : null}
        {isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">
            No se pudieron cargar los despachos.
          </p>
        ) : null}
        {!isPending && !isError && rows.length === 0 ? (
          <EmptyState icon={Send} title={search.trim() ? "No hay resultados para la búsqueda" : "Aún no hay despachos registrados"} />
        ) : null}
        {!isPending && !isError && rows.length > 0 ? (
          <>
            <div className="space-y-3 p-3 md:hidden">
              {rows.map((row) => {
                const cInfo = customerInfoOf(row.customerId);
                return (
                  <article
                    key={row.id}
                    onClick={() => setSelectedDispatch(row)}
                    className="cursor-pointer rounded-xl border border-border bg-background p-3 transition-colors hover:bg-muted"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-muted-foreground">{row.serviceCode}</span>
                        <p className="font-medium text-sm truncate mt-0.5">
                          {cInfo.customer?.legalName ?? row.subject}
                        </p>
                      </div>
                      <DispatchStatusBadge status={row.dispatchStatus} />
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {row.recipientEmail}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground truncate">
                      {row.subject} · {formatDateTime(row.dispatchedAt)}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-border pt-2" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs h-8" onClick={() => setSelectedDispatch(row)}>
                        <Printer className="h-3.5 w-3.5" />
                        Ver Cargo
                      </Button>
                      {row.dispatchStatus === "SENT" ? (
                        <WhatsAppShare
                          row={row}
                          phone={cInfo.customer?.phone ?? null}
                          phoneLoading={cInfo.loading}
                          compact={true}
                        />
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[110px]">Servicio</TableHead>
                    <TableHead className="min-w-[130px] max-w-[180px]">Cliente</TableHead>
                    <TableHead className="w-[110px]">Estado</TableHead>
                    <TableHead className="min-w-[140px] max-w-[180px]">Destino</TableHead>
                    <TableHead className="min-w-[140px] max-w-[200px]">Asunto</TableHead>
                    <TableHead className="w-[130px]">Fecha</TableHead>
                    <TableHead className="w-[100px] text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const cInfo = customerInfoOf(row.customerId);
                    const clientName = cInfo.customer?.legalName ?? `Cliente #${row.customerId}`;
                    return (
                      <TableRow 
                        key={row.id}
                        className="cursor-pointer transition-colors hover:bg-muted"
                        onClick={() => setSelectedDispatch(row)}
                      >
                        <TableCell className="font-mono text-xs font-semibold whitespace-nowrap text-foreground">
                          {row.serviceCode}
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate font-medium" title={clientName}>
                          {clientName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <DispatchStatusBadge status={row.dispatchStatus} />
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate text-muted-foreground" title={row.recipientEmail}>
                          {row.recipientEmail}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate" title={row.subject}>
                          {row.subject}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDateTime(row.dispatchedAt)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              title="Ver Cargo de Entrega / Imprimir"
                              onClick={() => setSelectedDispatch(row)}
                            >
                              <Printer className="h-4 w-4" />
                              <span className="sr-only">Ver Cargo</span>
                            </Button>
                            {row.dispatchStatus === "SENT" ? (
                              <WhatsAppShare
                                row={row}
                                phone={cInfo.customer?.phone ?? null}
                                phoneLoading={cInfo.loading}
                                compact={true}
                              />
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        ) : null}
      </div>

      <DispatchReceiptDialog
        dispatch={selectedDispatch}
        customer={selectedDispatch ? customerInfoOf(selectedDispatch.customerId).customer : null}
        customerLoading={selectedDispatch ? customerInfoOf(selectedDispatch.customerId).loading : false}
        open={selectedDispatch !== null}
        onOpenChange={(v) => !v && setSelectedDispatch(null)}
      />
    </>
  );
}
