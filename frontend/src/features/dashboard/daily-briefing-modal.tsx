"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Clock, AlertTriangle, ArrowRight, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/auth-provider";
import { useMyActions } from "@/features/services/use-my-actions";
import { useAlerts } from "@/features/alerts/use-alerts";
import { serviceFileHref, nextActionLabel } from "@/features/services/ownership";
import { todayInLima, deadlineLabel, formatDate } from "@/features/alerts/alert-format";
import { CreateDeliverableDialog } from "@/features/deliverables/create-deliverable-dialog";
import type { ContractedService } from "@/lib/types";

function formatOverdueDetails(promisedDate: string, todayStr: string): { label: string; isUrgent: boolean } {
  if (promisedDate < todayStr) {
    const d1 = new Date(promisedDate + "T00:00:00");
    const d2 = new Date(todayStr + "T00:00:00");
    const diffDays = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
    return {
      label: `Vencido hace ${diffDays} día${diffDays > 1 ? "s" : ""} (${formatDate(promisedDate)})`,
      isUrgent: true,
    };
  }
  if (promisedDate === todayStr) {
    return { label: "Vence hoy", isUrgent: true };
  }
  return { label: deadlineLabel(promisedDate, todayStr), isUrgent: false };
}

export function DailyBriefingModal() {
  const { user } = useAuth();
  const myActions = useMyActions();
  const alerts = useAlerts();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "URGENT">("ALL");
  const [uploadService, setUploadService] = useState<ContractedService | null>(null);
  const today = todayInLima();

  useEffect(() => {
    // Only open once per browser session
    const seen = sessionStorage.getItem("ainnovaq_daily_briefing_seen");
    if (!seen && myActions.data && myActions.data.length > 0) {
      setOpen(true);
    }
  }, [myActions.data]);

  const handleClose = () => {
    sessionStorage.setItem("ainnovaq_daily_briefing_seen", "true");
    setOpen(false);
  };

  const services = myActions.data ?? [];
  const pendingCount = services.length;
  const isUrgentService = (s: ContractedService) => s.promisedDate <= today;
  const urgentCount = services.filter(isUrgentService).length;

  const filteredServices = filter === "URGENT"
    ? services.filter(isUrgentService)
    : services;

  if (pendingCount === 0) return null;

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) handleClose(); }}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col p-6">
        <DialogHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckCircle2 className="size-4" />
            </span>
            <DialogTitle className="text-lg font-semibold">
              ¡Buenos días, {user?.email.split("@")[0]}!
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs pt-1">
            Resumen de tareas y responsabilidades asignadas para tu jornada de hoy.
          </DialogDescription>
        </DialogHeader>

        {/* Tarjetas KPI interactivas con filtro en 1 clic */}
        <div className="flex gap-3 py-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`flex-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
              filter === "ALL"
                ? "border-primary bg-primary/10 shadow-xs ring-2 ring-primary/25"
                : "border-border bg-muted/30 hover:bg-muted/70 opacity-80 hover:opacity-100"
            }`}
            title="Mostrar todos los servicios asignados a ti"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground font-medium">Asignados a ti</p>
              {filter === "ALL" && (
                <span className="text-[10px] bg-primary/20 text-primary font-bold px-1.5 py-0.5 rounded-md">
                  Viendo todos
                </span>
              )}
            </div>
            <p className="text-2xl font-bold mt-1 text-foreground">{pendingCount}</p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {filter === "ALL" ? "✓ Mostrando lista completa" : "👉 Clic para ver todos"}
            </p>
          </button>

          {urgentCount > 0 ? (
            <button
              type="button"
              onClick={() => setFilter("URGENT")}
              className={`flex-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                filter === "URGENT"
                  ? "border-destructive bg-destructive/15 shadow-xs ring-2 ring-destructive/30"
                  : "border-destructive/30 bg-destructive/5 hover:bg-destructive/10 opacity-85 hover:opacity-100"
              }`}
              title="Filtrar solo los servicios vencidos o urgentes"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-destructive font-semibold text-xs">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  <span>Vencidos o Urgentes</span>
                </div>
                {filter === "URGENT" && (
                  <span className="text-[10px] bg-destructive text-destructive-foreground font-bold px-1.5 py-0.5 rounded-md">
                    Filtrando
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-destructive mt-1">{urgentCount}</p>
              <p className="text-[11px] text-destructive/90 mt-1 font-medium">
                {filter === "URGENT" ? "⚠️ Mostrando solo urgentes" : "👉 Clic para filtrar urgentes"}
              </p>
            </button>
          ) : (
            <div className="flex-1 rounded-xl border border-border bg-muted/40 p-3.5">
              <p className="text-xs text-muted-foreground font-medium">Alertas de riesgo</p>
              <p className="text-2xl font-bold mt-1">{alerts.total}</p>
              <p className="text-[11px] text-muted-foreground mt-1">Sin servicios vencidos</p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 py-2 pr-1">
          <div className="flex items-center justify-between px-1 mb-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {filter === "URGENT"
                ? `Servicios vencidos o urgentes (${filteredServices.length}):`
                : `Tus servicios en proceso (${filteredServices.length}):`}
            </p>
            {filter === "URGENT" && (
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className="text-xs text-primary hover:underline font-medium"
              >
                Ver todos ({pendingCount})
              </button>
            )}
          </div>

          {filteredServices.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
              {filter === "URGENT"
                ? "¡Excelente! No tienes servicios vencidos ni urgentes pendientes."
                : "No tienes servicios asignados pendientes."}
            </div>
          ) : (
            filteredServices.map((service) => {
              const { label: timeLabel, isUrgent } = formatOverdueDetails(service.promisedDate, today);
              return (
                <div
                  key={service.id}
                  className={`group flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                    isUrgent
                      ? "border-destructive/30 bg-destructive/5 hover:border-destructive/60"
                      : "border-border bg-card hover:border-primary/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-primary">
                        {service.code}
                      </span>
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs font-medium truncate">
                        {service.serviceName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground">
                      <Clock className="size-3 shrink-0" />
                      <span className={isUrgent ? "text-destructive font-semibold" : ""}>
                        {timeLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {service.status === "IN_PROGRESS" && (
                      <Button
                        size="sm"
                        className="h-8 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
                        onClick={() => setUploadService(service)}
                        title="Subir planos o documentos directamente a este expediente"
                      >
                        <UploadCloud className="size-3.5" />
                        <span>Subir</span>
                      </Button>
                    )}

                    <Link
                      href={serviceFileHref(service)}
                      onClick={handleClose}
                    >
                      <Button size="sm" variant="outline" className="h-8 gap-1 text-xs">
                        {nextActionLabel(service.status)}
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-border flex sm:justify-between items-center">
          <p className="text-xs text-muted-foreground hidden sm:block">
            Puedes consultar tus tareas siempre en el Dashboard.
          </p>
          <Button onClick={handleClose} className="gap-2">
            Comenzar jornada
            <ArrowRight className="size-4" />
          </Button>
        </DialogFooter>
      </DialogContent>

      {uploadService && (
        <CreateDeliverableDialog
          initialServiceId={uploadService.id}
          initialCustomerId={uploadService.customerId}
          open={uploadService !== null}
          onOpenChange={(val) => {
            if (!val) setUploadService(null);
          }}
        />
      )}
    </Dialog>
  );
}
