"use client";

import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  PhoneCall,
  MapPin,
  Mail,
  Plus,
  Search,
  Calendar,
  CalendarCheck,
  Clock,
  Pencil,
  Trash2,
  Sparkles,
  History,
  X,
  Filter,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createContactHistory,
  updateContactHistory,
  deleteContactHistory,
  customerKeys,
  listContactHistory,
} from "@/features/customers/services/customers.api";
import { errorMessage } from "@/lib/api";
import type { ContactChannel, CreateContactHistoryRequest, ContactHistory } from "@/lib/types";

export const CHANNELS: ContactChannel[] = ["WHATSAPP", "PHONE_CALL", "IN_PERSON", "WEB"];

export const CHANNEL_CONFIG: Record<
  ContactChannel,
  {
    label: string;
    shortLabel: string;
    icon: typeof MessageSquare;
    colorClass: string;
    bgClass: string;
    borderClass: string;
    badgeClass: string;
    nodeClass: string;
  }
> = {
  WHATSAPP: {
    label: "WhatsApp",
    shortLabel: "WhatsApp",
    icon: MessageSquare,
    colorClass: "text-emerald-600 dark:text-emerald-400",
    bgClass: "bg-emerald-500/10 dark:bg-emerald-500/20",
    borderClass: "border-emerald-500/30",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    nodeClass: "bg-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-sm",
  },
  PHONE_CALL: {
    label: "Llamada telefónica",
    shortLabel: "Llamada",
    icon: PhoneCall,
    colorClass: "text-blue-600 dark:text-blue-400",
    bgClass: "bg-blue-500/10 dark:bg-blue-500/20",
    borderClass: "border-blue-500/30",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25",
    nodeClass: "bg-blue-600 text-white ring-4 ring-blue-500/20 shadow-sm",
  },
  IN_PERSON: {
    label: "Visita presencial / Obra",
    shortLabel: "Presencial",
    icon: MapPin,
    colorClass: "text-amber-600 dark:text-amber-400",
    bgClass: "bg-amber-500/10 dark:bg-amber-500/20",
    borderClass: "border-amber-500/30",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
    nodeClass: "bg-amber-600 text-white ring-4 ring-amber-500/20 shadow-sm",
  },
  WEB: {
    label: "Correo / Trámite",
    shortLabel: "Correo / Web",
    icon: Mail,
    colorClass: "text-purple-600 dark:text-purple-400",
    bgClass: "bg-purple-500/10 dark:bg-purple-500/20",
    borderClass: "border-purple-500/30",
    badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/25",
    nodeClass: "bg-purple-600 text-white ring-4 ring-purple-500/20 shadow-sm",
  },
};

const QUICK_TEMPLATES = [
  {
    label: "Seguimiento de cotización",
    icon: "📋",
    channel: "PHONE_CALL" as ContactChannel,
    summary: "Seguimiento de cotización y propuesta económica",
    detail: "Se contactó al cliente para revisar la propuesta técnica y el presupuesto enviado. ",
  },
  {
    label: "Revisión de planos",
    icon: "📐",
    channel: "IN_PERSON" as ContactChannel,
    summary: "Reunión técnica de revisión de planos",
    detail: "Reunión para presentar la distribución arquitectónica y definir ajustes solicitados. ",
  },
  {
    label: "Trámite SUNARP / Muni",
    icon: "🏛️",
    channel: "IN_PERSON" as ContactChannel,
    summary: "Seguimiento de expediente en SUNARP / Municipalidad",
    detail: "Coordinación sobre el ingreso del expediente y plazos legales de respuesta. ",
  },
  {
    label: "Recepción de documentos",
    icon: "📑",
    channel: "WHATSAPP" as ContactChannel,
    summary: "Recepción de copia literal y documentos del predio",
    detail: "El cliente envió la documentación solicitada para el saneamiento. ",
  },
  {
    label: "Coordinación de pagos",
    icon: "💰",
    channel: "WHATSAPP" as ContactChannel,
    summary: "Coordinación de anticipo y cronograma de pagos",
    detail: "Se coordinó el depósito del anticipo para el inicio de los entregables. ",
  },
  {
    label: "Inspección técnica",
    icon: "🏗️",
    channel: "IN_PERSON" as ContactChannel,
    summary: "Inspección y levantamiento en terreno",
    detail: "Visita al predio para toma de medidas y verificación de linderos. ",
  },
];

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const timeStr = new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  if (diffDays === 0) {
    return `Hoy a las ${timeStr}`;
  }
  if (diffDays === 1) {
    return `Ayer a las ${timeStr}`;
  }
  if (diffDays < 7) {
    return `Hace ${diffDays} días`;
  }
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `Hace ${weeks} sem.`;
  }
  return formatDateTime(value);
}

export function toLocalDatetimeInput(isoString?: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function parseCommitment(detailText: string | null): {
  cleanDetail: string;
  commitment: { text: string; date?: string } | null;
} {
  if (!detailText) return { cleanDetail: "", commitment: null };
  const match = detailText.match(/📌 Compromiso: ([\s\S]*?)(?: \(Fecha límite: ([\s\S]*?)\))?$/);
  if (!match) return { cleanDetail: detailText, commitment: null };
  const cleanDetail = detailText.replace(/📌 Compromiso: [\s\S]*$/, "").trim();
  return {
    cleanDetail,
    commitment: {
      text: match[1].trim(),
      date: match[2]?.trim(),
    },
  };
}

export function ContactHistoryTab({ customerId }: { customerId: number }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [channel, setChannel] = useState<ContactChannel>("WHATSAPP");
  const [summary, setSummary] = useState("");
  const [detail, setDetail] = useState("");
  const [contactDate, setContactDate] = useState(() => toLocalDatetimeInput());

  // Próximo paso / compromiso opcional
  const [hasFollowUp, setHasFollowUp] = useState(false);
  const [followUpText, setFollowUpText] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  // Filtros de búsqueda en la lista
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<ContactChannel | "ALL">("ALL");

  const historyQuery = useQuery({
    queryKey: customerKeys.contactHistory(customerId),
    queryFn: () => listContactHistory(customerId),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: customerKeys.contactHistory(customerId),
    });
  };

  const createMutation = useMutation({
    mutationFn: (body: CreateContactHistoryRequest) =>
      createContactHistory(customerId, body),
    onSuccess: async () => {
      await invalidate();
      handleOpenChange(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (body: CreateContactHistoryRequest) =>
      updateContactHistory(customerId, editingId!, body),
    onSuccess: async () => {
      await invalidate();
      handleOpenChange(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteContactHistory(customerId, editingId!),
    onSuccess: async () => {
      await invalidate();
      handleOpenChange(false);
    },
  });

  const rows = historyQuery.data ?? [];

  // Micro-KPIs
  const metrics = useMemo(() => {
    if (rows.length === 0) return null;
    const last = rows[0];
    const channelCounts: Record<ContactChannel, number> = {
      WHATSAPP: 0,
      PHONE_CALL: 0,
      IN_PERSON: 0,
      WEB: 0,
    };
    rows.forEach((r) => {
      if (channelCounts[r.channel] !== undefined) channelCounts[r.channel]++;
    });

    let topChannel: ContactChannel = "WHATSAPP";
    let maxCount = -1;
    (Object.keys(channelCounts) as ContactChannel[]).forEach((ch) => {
      if (channelCounts[ch] > maxCount) {
        maxCount = channelCounts[ch];
        topChannel = ch;
      }
    });

    return {
      total: rows.length,
      lastContact: last,
      topChannel,
      topChannelPercent: Math.round((maxCount / rows.length) * 100),
      channelCounts,
    };
  }, [rows]);

  // Filtrado de filas
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const matchChannel = channelFilter === "ALL" || r.channel === channelFilter;
      if (!matchChannel) return false;
      if (!q) return true;
      const matchSummary = r.summary.toLowerCase().includes(q);
      const matchDetail = (r.detail ?? "").toLowerCase().includes(q);
      return matchSummary || matchDetail;
    });
  }, [rows, searchQuery, channelFilter]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setSummary("");
      setDetail("");
      setChannel("WHATSAPP");
      setContactDate(toLocalDatetimeInput());
      setHasFollowUp(false);
      setFollowUpText("");
      setFollowUpDate("");
      setEditingId(null);
      createMutation.reset();
      updateMutation.reset();
      deleteMutation.reset();
    }
  }

  function openCreateWithChannel(preferredChannel: ContactChannel) {
    setChannel(preferredChannel);
    setContactDate(toLocalDatetimeInput());
    setOpen(true);
  }

  function openEdit(row: ContactHistory) {
    setEditingId(row.id);
    setChannel(row.channel);
    setSummary(row.summary);
    setContactDate(toLocalDatetimeInput(row.contactDate));

    const parsed = parseCommitment(row.detail);
    setDetail(parsed.cleanDetail);
    if (parsed.commitment) {
      setHasFollowUp(true);
      setFollowUpText(parsed.commitment.text);
      setFollowUpDate(parsed.commitment.date ?? "");
    } else {
      setHasFollowUp(false);
      setFollowUpText("");
      setFollowUpDate("");
    }
    setOpen(true);
  }

  function applyTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    setSummary(tpl.summary);
    setChannel(tpl.channel);
    if (!detail.trim()) {
      setDetail(tpl.detail);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const error = createMutation.error || updateMutation.error || deleteMutation.error;

  return (
    <div className="space-y-5">
      {/* 1. BARRA SUPERIOR DE ACCIONES RÁPIDAS Y MICRO-KPIS */}
      <div className="grid gap-4 sm:grid-cols-12 items-stretch">
        {/* KPI BANNER (SI HAY DATOS) */}
        {metrics && (
          <div className="sm:col-span-7 rounded-2xl border border-border bg-gradient-to-r from-muted/30 via-card to-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <History className="size-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {metrics.total} {metrics.total === 1 ? "interacción registrada" : "interacciones registradas"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Último contacto:{" "}
                  <span className="font-medium text-foreground">
                    {formatRelativeTime(metrics.lastContact.contactDate)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
              <span className="text-[11px] text-muted-foreground">Frecuente:</span>
              <Badge
                variant="outline"
                className={`text-[10px] py-0.5 px-2 font-medium ${CHANNEL_CONFIG[metrics.topChannel].badgeClass}`}
              >
                {CHANNEL_CONFIG[metrics.topChannel].label} ({metrics.topChannelPercent}%)
              </Badge>
            </div>
          </div>
        )}

        {/* BOTONES DE REGISTRO RÁPIDO */}
        <div
          className={`${
            metrics ? "sm:col-span-5" : "sm:col-span-12"
          } flex flex-wrap items-center justify-end gap-2`}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreateWithChannel("WHATSAPP")}
              className="h-8 text-xs gap-1 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/50"
              title="Registrar mensaje o conversación de WhatsApp"
            >
              <MessageSquare className="size-3.5 text-emerald-600" />
              <span>+ WhatsApp</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreateWithChannel("PHONE_CALL")}
              className="h-8 text-xs gap-1 border-blue-500/30 text-blue-700 dark:text-blue-400 hover:bg-blue-500/10 hover:border-blue-500/50"
              title="Registrar llamada telefónica realizada o recibida"
            >
              <PhoneCall className="size-3.5 text-blue-600" />
              <span>+ Llamada</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreateWithChannel("IN_PERSON")}
              className="h-8 text-xs gap-1 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/50"
              title="Registrar visita en oficina o inspección en obra"
            >
              <MapPin className="size-3.5 text-amber-600" />
              <span>+ Visita</span>
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => handleOpenChange(true)}
            className="h-8 text-xs gap-1.5 shadow-xs"
          >
            <Plus className="size-3.5" />
            <span>Nueva interacción</span>
          </Button>
        </div>
      </div>

      {/* 2. BARRA DE BÚSQUEDA Y FILTROS POR CANAL */}
      {rows.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          {/* TABS DE CANALES */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setChannelFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                channelFilter === "ALL"
                  ? "bg-primary text-primary-foreground shadow-2xs font-semibold"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              Todos ({rows.length})
            </button>
            {CHANNELS.map((ch) => {
              const count = rows.filter((r) => r.channel === ch).length;
              if (count === 0) return null;
              const cfg = CHANNEL_CONFIG[ch];
              const isActive = channelFilter === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-2xs font-semibold"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <cfg.icon className="size-3" />
                  <span>
                    {cfg.shortLabel} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* BUSCADOR EN VIVO */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar en notas o acuerdos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-8 pr-7 text-xs bg-muted/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. LÍNEA DE TIEMPO VISUAL (TIMELINE) */}
      <div className="space-y-4">
        {historyQuery.isPending ? <TableSkeleton /> : null}

        {historyQuery.isError ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center text-sm text-destructive space-y-2">
            <AlertCircle className="size-6 mx-auto" />
            <p className="font-semibold">No se pudo cargar el historial de contacto.</p>
            <p className="text-xs text-muted-foreground">Verifica tu conexión y recarga la página.</p>
          </div>
        ) : null}

        {!historyQuery.isPending && !historyQuery.isError && rows.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Aún no hay interacciones registradas. Registra llamadas, WhatsApp o reuniones para llevar la trazabilidad."
          />
        ) : null}

        {!historyQuery.isPending && !historyQuery.isError && rows.length > 0 && filteredRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center space-y-2 bg-muted/5">
            <Filter className="size-6 mx-auto text-muted-foreground" />
            <p className="text-xs font-semibold text-foreground">
              No hay interacciones que coincidan con los filtros aplicados.
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-primary"
              onClick={() => {
                setSearchQuery("");
                setChannelFilter("ALL");
              }}
            >
              Restablecer filtros
            </Button>
          </div>
        ) : null}

        {!historyQuery.isPending && !historyQuery.isError && filteredRows.length > 0 ? (
          <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-border/60">
            {filteredRows.map((row) => {
              const cfg = CHANNEL_CONFIG[row.channel] || CHANNEL_CONFIG.WEB;
              const Icon = cfg.icon;
              const parsed = parseCommitment(row.detail);

              return (
                <div key={row.id} className="relative group">
                  {/* NODO CIRCULAR CON ÍCONO DE CANAL */}
                  <div
                    className={`absolute -left-6 sm:-left-8 top-1.5 size-7 sm:size-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${cfg.nodeClass}`}
                    title={cfg.label}
                  >
                    <Icon className="size-3.5 sm:size-4" />
                  </div>

                  {/* TARJETA DE LA INTERACCIÓN */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openEdit(row)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openEdit(row);
                      }
                    }}
                    className={`rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-2xs hover:border-primary/40 hover:shadow-sm transition-all cursor-pointer space-y-3 ${cfg.borderClass} group-hover:bg-muted/10`}
                  >
                    {/* CABECERA DE LA TARJETA */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold py-0.5 px-2 ${cfg.badgeClass}`}
                        >
                          <Icon className="size-3 mr-1" />
                          {cfg.label}
                        </Badge>
                        <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                          {row.summary}
                        </h4>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                        <Clock className="size-3 text-muted-foreground/70" />
                        <span className="font-medium text-foreground/90">
                          {formatRelativeTime(row.contactDate)}
                        </span>
                        <span className="text-[11px] text-muted-foreground/60 hidden sm:inline">
                          ({formatDateTime(row.contactDate)})
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 opacity-60 group-hover:opacity-100 hover:text-primary transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(row);
                          }}
                          title="Editar interacción"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* DETALLE / NOTAS */}
                    {parsed.cleanDetail ? (
                      <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                        {parsed.cleanDetail}
                      </p>
                    ) : null}

                    {/* COMPROMISO / PRÓXIMO PASO ACORDADO */}
                    {parsed.commitment && (
                      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 flex items-start gap-2.5 text-xs">
                        <div className="size-6 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                          <CalendarCheck className="size-3.5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider text-[10px]">
                              Compromiso / Próximo paso acordado:
                            </span>
                            {parsed.commitment.date && (
                              <Badge
                                variant="outline"
                                className="text-[10px] bg-background border-amber-500/30 text-amber-800 dark:text-amber-300 font-semibold py-0 px-1.5 h-4.5"
                              >
                                Plazo: {parsed.commitment.date}
                              </Badge>
                            )}
                          </div>
                          <p className="text-foreground font-medium text-xs">
                            {parsed.commitment.text}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* 4. MODAL ENRIQUECIDO DE REGISTRO / EDICIÓN */}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl w-[95vw] p-0 overflow-hidden rounded-2xl shadow-2xl border border-border">
          <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border bg-muted/15">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl p-2.5 bg-primary/10 text-primary shrink-0">
                <MessageSquare className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold">
                  {editingId ? "Editar Interacción" : "Registrar Interacción con el Cliente"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {editingId
                    ? "Actualiza los detalles, notas o compromisos de este contacto comercial."
                    : "Registra llamadas, visitas presenciales o mensajes para la trazabilidad de AINNOVAQ."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            className="flex flex-col flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              let finalDetail = detail.trim();
              if (hasFollowUp && followUpText.trim()) {
                finalDetail += `\n\n📌 Compromiso: ${followUpText.trim()}${
                  followUpDate ? ` (Fecha límite: ${followUpDate})` : ""
                }`;
              }

              const body: CreateContactHistoryRequest = {
                channel,
                summary: summary.trim(),
                detail: finalDetail || undefined,
                contactDate: contactDate ? new Date(contactDate).toISOString() : undefined,
              };

              if (editingId) {
                updateMutation.mutate(body);
              } else {
                createMutation.mutate(body);
              }
            }}
          >
            <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* SELECTOR VISUAL DE CANAL */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Canal de comunicación</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHANNELS.map((item) => {
                    const cfg = CHANNEL_CONFIG[item];
                    const Icon = cfg.icon;
                    const isSelected = channel === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setChannel(item)}
                        className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? `${cfg.badgeClass} ring-2 ring-primary/40 font-bold shadow-xs`
                            : "border-border hover:bg-muted/40 text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-3.5" />
                        <span>{cfg.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* FECHA Y HORA DEL CONTACTO (RETROACTIVA O ACTUAL) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="contactDate" className="text-xs font-semibold">
                    Fecha y hora del contacto
                  </Label>
                  <button
                    type="button"
                    onClick={() => setContactDate(toLocalDatetimeInput())}
                    className="text-[11px] text-primary hover:underline font-medium"
                  >
                    Ahora mismo
                  </button>
                </div>
                <Input
                  id="contactDate"
                  type="datetime-local"
                  value={contactDate}
                  onChange={(e) => setContactDate(e.target.value)}
                  className="text-xs h-9 bg-muted/15"
                />
              </div>

              {/* PLANTILLAS SUGERIDAS DE AINNOVAQ */}
              {!editingId && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                    <Sparkles className="size-3.5 text-amber-500" />
                    <span>Plantillas rápidas sugeridas:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className="px-2 py-1 rounded-lg border border-border bg-muted/20 hover:border-primary/50 hover:bg-primary/5 text-[11px] text-muted-foreground hover:text-foreground transition-all flex items-center gap-1"
                      >
                        <span>{tpl.icon}</span>
                        <span>{tpl.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ASUNTO / RESUMEN */}
              <div className="space-y-1.5">
                <Label htmlFor="summary" className="text-xs font-semibold">
                  Asunto o motivo de la interacción *
                </Label>
                <Input
                  id="summary"
                  placeholder="Ej. Visita a obra / Consulta sobre requisitos SUNARP / Coordinación de presupuesto"
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  required
                  className="text-xs h-9"
                />
              </div>

              {/* DETALLE Y ACUERDOS */}
              <div className="space-y-1.5">
                <Label htmlFor="detail" className="text-xs font-semibold">
                  Notas y puntos tratados
                </Label>
                <Textarea
                  id="detail"
                  placeholder="Escribe los acuerdos, consultas o temas tratados con el cliente..."
                  value={detail}
                  rows={4}
                  onChange={(event) => setDetail(event.target.value)}
                  className="text-xs leading-relaxed"
                />
              </div>

              {/* COMPROMISO / PRÓXIMO PASO (OPCIONAL) */}
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasFollowUp}
                      onChange={(e) => setHasFollowUp(e.target.checked)}
                      className="size-3.5 text-amber-600 accent-amber-600 rounded"
                    />
                    <span className="text-xs font-bold text-foreground">
                      📌 Agregar compromiso o próximo paso acordado
                    </span>
                  </label>
                  {hasFollowUp && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                      Quedará destacado
                    </span>
                  )}
                </div>

                {hasFollowUp && (
                  <div className="grid gap-2 sm:grid-cols-3 pt-1">
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="followUpText" className="text-[11px]">
                        ¿Qué quedó pendiente o acordado?
                      </Label>
                      <Input
                        id="followUpText"
                        placeholder="Ej. El cliente enviará copia literal visada"
                        value={followUpText}
                        onChange={(e) => setFollowUpText(e.target.value)}
                        className="text-xs h-8 bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="followUpDate" className="text-[11px]">
                        Fecha límite
                      </Label>
                      <Input
                        id="followUpDate"
                        type="date"
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className="text-xs h-8 bg-background"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error ? (
                <div className="flex items-center gap-2 text-xs text-destructive p-2.5 rounded-lg bg-destructive/10">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errorMessage(error, "No se pudo guardar la interacción.")}</span>
                </div>
              ) : null}
            </div>

            {/* FOOTER */}
            <DialogFooter className="m-0 px-6 py-4 border-t border-border bg-muted/20 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3">
              {editingId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleteMutation.isPending || isSaving}
                  onClick={() => {
                    if (window.confirm("¿Seguro que deseas eliminar esta interacción del historial?")) {
                      deleteMutation.mutate();
                    }
                  }}
                  className="text-destructive hover:bg-destructive/10 hover:border-destructive/30 text-xs h-9 gap-1.5 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>Eliminar registro</span>
                </Button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  className="h-9 sm:h-10 px-4 text-xs font-medium cursor-pointer"
                  onClick={() => handleOpenChange(false)}
                  disabled={isSaving}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="default"
                  disabled={isSaving || !summary.trim()}
                  className="h-9 sm:h-10 px-5 gap-1.5 text-xs font-semibold shadow-xs cursor-pointer"
                >
                  {isSaving ? (
                    "Guardando..."
                  ) : editingId ? (
                    "Guardar cambios"
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>Registrar interacción</span>
                    </>
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
