"use client";

import { useQuery } from "@tanstack/react-query";
import { UserCheck } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { ServiceTaker } from "@/features/services/service-taker";
import { listServices, serviceKeys } from "@/features/services/services/services.api";

// 100 is the backend's maximum page size.
const PAGE_SIZE = 100;

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

// Services in progress that nobody has taken yet.
export function UnassignedServices() {
  // We query all services in progress (since those are the ones that need workers to take them)
  const servicesQuery = useQuery({
    queryKey: serviceKeys.list({ status: "IN_PROGRESS", size: PAGE_SIZE }),
    queryFn: () => listServices({ status: "IN_PROGRESS", size: PAGE_SIZE }),
  });
  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: PAGE_SIZE }),
    queryFn: () => listCustomers({ size: PAGE_SIZE }),
  });

  const isPending = servicesQuery.isPending || customersQuery.isPending;
  const isError = servicesQuery.isError || customersQuery.isError;

  const loaded = servicesQuery.data?.content ?? [];
  const rows = loaded
    .filter((service) => service.takenByUserId === null)
    .sort((a, b) => a.promisedDate.localeCompare(b.promisedDate));
  const isIncomplete = (servicesQuery.data?.totalElements ?? 0) > loaded.length;

  const nameById = new Map(
    (customersQuery.data?.content ?? []).map((customer) => [customer.id, customer.legalName])
  );

  return (
    <div className="space-y-3">
      {!isPending && !isError && isIncomplete ? (
        <p className="rounded-xl bg-stat-amber px-4 py-3 text-sm text-stat-amber-foreground">
          Hay más de {PAGE_SIZE} servicios en proceso: aquí solo se revisan los
          primeros {PAGE_SIZE}, así que puede faltar alguno sin asignar.
        </p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton /> : null}
        {isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">
            No se pudieron cargar los servicios.
          </p>
        ) : null}
        {!isPending && !isError && rows.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="Todos los servicios en progreso ya tienen un responsable"
          />
        ) : null}
        {!isPending && !isError && rows.length > 0 ? (
          <>
            <div className="space-y-3 p-3 md:hidden">
              {rows.map((row) => (
                <article
                  key={row.id}
                  className="space-y-2 rounded-xl border border-border bg-background p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{row.serviceName}</p>
                    <p className="text-xs text-muted-foreground">{row.code}</p>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {nameById.get(row.customerId) ?? `Cliente #${row.customerId}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Promesa {formatDate(row.promisedDate)}
                  </p>
                  <ServiceTaker service={row} />
                </article>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Servicio</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Promesa</TableHead>
                    <TableHead>Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {row.code}
                      </TableCell>
                      <TableCell className="font-medium">{row.serviceName}</TableCell>
                      <TableCell>
                        {nameById.get(row.customerId) ?? `Cliente #${row.customerId}`}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(row.promisedDate)}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <ServiceTaker service={row} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
