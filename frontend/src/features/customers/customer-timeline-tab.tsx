"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, FileText, Send, Phone, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { contactChannelLabel } from "@/components/status-badge";
import {
  buildTimeline,
  type TimelineEvent,
} from "@/features/customers/build-timeline";
import { customerKeys, getCustomer, listContactHistory } from "@/features/customers/services/customers.api";
import { dispatchKeys, listDispatches } from "@/features/dispatches/services/dispatches.api";
import { listServices, serviceKeys } from "@/features/services/services/services.api";

// We fetch 100 maximum to build the timeline
const PAGE_SIZE = 100;

function formatDayHeader(dateString: string): string {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) {
    return "Hoy, " + date.toLocaleDateString("es-PE", { day: "numeric", month: "long" });
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "Ayer, " + date.toLocaleDateString("es-PE", { day: "numeric", month: "long" });
  }
  return date.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
}

function formatTime(dateString: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

function describe(event: TimelineEvent): {
  icon: any;
  text: string;
  subtext?: string;
  isSystem?: boolean;
} {
  switch (event.kind) {
    case "customer_registered":
      return { icon: UserPlus, text: "Cliente registrado", subtext: event.customerName, isSystem: true };
    case "contact":
      return {
        icon: Phone,
        text: `Contacto por ${contactChannelLabel(event.channel)}: ${event.summary}`,
        subtext: event.detail ?? undefined,
      };
    case "service_contracted":
      return {
        icon: FileText,
        text: `Servicio contratado: ${event.serviceCode} - ${event.serviceName}`,
      };
    case "dispatch_sent":
      return {
        icon: Send,
        text: `Despacho enviado: ${event.serviceCode} a ${event.recipientEmail}`,
        subtext: event.documentNames.length > 0 ? `Doc: ${event.documentNames.join(", ")}` : undefined,
      };
    case "dispatch_viewed":
      return {
        icon: History,
        text: `Enlace de despacho visto: ${event.serviceCode}`,
        subtext: `${event.recipientEmail} abrió el enlace.`,
        isSystem: true
      };
  }
}

type FilterType = "ALL" | "CONTACT" | "SERVICE" | "DISPATCH";
const FILTER_CHIPS: { value: FilterType; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: "DISPATCH", label: "Despachos" },
  { value: "SERVICE", label: "Servicios" },
  { value: "CONTACT", label: "Contactos" },
];

export function CustomerTimelineTab({ customerId }: { customerId: number }) {
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [limit, setLimit] = useState(10);

  const customerQuery = useQuery({ queryKey: customerKeys.detail(customerId), queryFn: () => getCustomer(customerId) });
  const contactsQuery = useQuery({ queryKey: customerKeys.contactHistory(customerId), queryFn: () => listContactHistory(customerId) });
  const servicesQuery = useQuery({ queryKey: serviceKeys.list({ customerId, size: PAGE_SIZE }), queryFn: () => listServices({ customerId, size: PAGE_SIZE }) });
  const dispatchesQuery = useQuery({ queryKey: dispatchKeys.byCustomer(customerId), queryFn: () => listDispatches({ customerId, size: PAGE_SIZE }) });

  const events = useMemo(() => 
    (customerQuery.data && contactsQuery.data && servicesQuery.data && dispatchesQuery.data)
      ? buildTimeline({
          customer: customerQuery.data,
          contacts: contactsQuery.data,
          services: servicesQuery.data.content,
          dispatches: dispatchesQuery.data.content,
        })
      : null,
    [customerQuery.data, contactsQuery.data, servicesQuery.data, dispatchesQuery.data]
  );

  const filteredEvents = useMemo(() => {
    if (!events) return [];
    let filtered = events.filter((e) => {
      // Hide developer test noise if any (basic logic to filter out common dev test data)
      if ("summary" in e && typeof e.summary === "string" && e.summary.toLowerCase().includes("test ui")) return false;
      
      if (filter === "ALL") return true;
      if (filter === "CONTACT") return e.kind === "contact";
      if (filter === "SERVICE") return e.kind === "service_contracted";
      if (filter === "DISPATCH") return e.kind === "dispatch_sent" || e.kind === "dispatch_viewed";
      return true;
    });
    return filtered;
  }, [events, filter]);

  const displayedEvents = filteredEvents.slice(0, limit);
  const hasMore = limit < filteredEvents.length;

  const grouped = useMemo(() => {
    const groups = new Map<string, typeof displayedEvents>();
    for (const event of displayedEvents) {
      const day = formatDayHeader(event.occurredAt);
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day)!.push(event);
    }
    return Array.from(groups.entries());
  }, [displayedEvents]);

  const isError = customerQuery.isError || contactsQuery.isError || servicesQuery.isError || dispatchesQuery.isError;
  const isPending = !events && !isError;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip.value}
            onClick={() => { setFilter(chip.value); setLimit(10); }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors border ${
              filter === chip.value
                ? "bg-foreground text-background border-foreground"
                : "bg-background text-muted-foreground border-border hover:bg-muted"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card">
        {isPending ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <p className="p-6 text-center text-sm text-destructive">No se pudo cargar la auditoría.</p>
        ) : filteredEvents.length === 0 ? (
          <EmptyState icon={History} title="No hay actividad para mostrar" />
        ) : (
          <div className="py-2">
            {grouped.map(([day, dayEvents], groupIdx) => (
              <div key={day} className="mb-4 last:mb-0">
                <div className="sticky top-0 bg-card/95 backdrop-blur z-10 px-4 py-2 border-y border-border/50 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {day}
                </div>
                <div className="px-2">
                  {dayEvents.map((event) => {
                    const desc = describe(event);
                    const Icon = desc.icon;
                    return (
                      <div key={event.id} className="group flex items-start gap-3 px-4 py-2.5 hover:bg-muted/40 rounded-lg transition-colors">
                        <div className="w-12 shrink-0 pt-0.5 text-right text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                          {formatTime(event.occurredAt)}
                        </div>
                        <div className="mt-0.5 rounded-full p-1 bg-muted text-muted-foreground shrink-0">
                          <Icon className="size-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm ${desc.isSystem ? 'text-muted-foreground' : 'text-foreground font-medium'} truncate`}>
                            {desc.text}
                          </p>
                          {desc.subtext && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {desc.subtext}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            
            {hasMore ? (
              <div className="p-4 border-t border-border flex justify-center">
                <Button variant="outline" size="sm" onClick={() => setLimit(l => l + 20)}>
                  Cargar más historial
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
