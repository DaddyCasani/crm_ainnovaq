"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Mail,
  FolderOpen,
  MessageCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import {
  buildTrackingLink,
  buildWhatsAppUrl,
  isValidPeruPhone,
  normalizePeruPhone,
} from "@/features/dispatches/whatsapp";
import type { ContractedService, Dispatch } from "@/lib/types";

export type DispatchSuccessInfo = {
  dispatch: Dispatch;
  service: ContractedService;
  recipientEmail: string;
  senderEmail: string;
  customerName?: string | null;
  customerPhone?: string | null;
};

export function DispatchSuccessDialog({
  info,
  onClose,
}: {
  info: DispatchSuccessInfo | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [customPhone, setCustomPhone] = useState(info?.customerPhone ?? "");

  // Update phone if info changes
  const initialPhone = info?.customerPhone ?? "";
  const [phone, setPhone] = useState(initialPhone);

  const open = info !== null;

  // Tracking link resolution
  const trackingLink = useMemo(() => {
    if (!info?.dispatch.trackingToken || !info.dispatch.driveFolderUrl) {
      return info?.dispatch.driveFolderUrl ?? "";
    }
    const envBase =
      process.env.NEXT_PUBLIC_TRACKING_BASE_URL?.trim() ||
      process.env.NEXT_PUBLIC_API_URL?.trim();
    const defaultBase =
      typeof window !== "undefined"
        ? window.location.protocol === "http:"
          ? `${window.location.protocol}//${window.location.hostname}:8080`
          : window.location.origin
        : "http://localhost:8080";
    const baseUrl = envBase && envBase.length > 0 ? envBase : defaultBase;
    return buildTrackingLink(baseUrl, info.dispatch.trackingToken);
  }, [info]);

  // Mensaje oficial generado para WhatsApp
  const whatsappMessage = useMemo(() => {
    if (!info) return "";
    const clientGreeting = info.customerName ? `Hola ${info.customerName}` : "Hola";
    const linkPart = trackingLink ? `\n\nPuede acceder directamente a su expediente digital aquí:\n${trackingLink}` : "";
    return (
      `${clientGreeting}, le saluda el equipo de *AINNOVAQ S.A.C.* 🏛️\n\n` +
      `Le informamos que acabamos de enviar a su correo electrónico (*${info.recipientEmail}*) los entregables y documentos de su servicio *${info.service.code}* — _${info.service.serviceName}_.` +
      `${linkPart}\n\n` +
      `¡Quedamos atentos a cualquier consulta!`
    );
  }, [info, trackingLink]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleOpenWhatsApp = () => {
    const targetPhone = phone.trim() !== "" ? phone : (info?.customerPhone ?? "");
    const url = buildWhatsAppUrl({
      phone: targetPhone,
      message: whatsappMessage,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (!info) return null;

  const docsCount = info.dispatch.sentDocuments?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
        {/* ENCABEZADO CELEBRATORIO */}
        <DialogHeader className="text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 ring-4 ring-emerald-500/10">
              <CheckCircle2 className="size-6" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                ¡Despacho enviado con éxito!
                <Sparkles className="size-4 text-amber-500" />
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                El correo fue despachado formalmente con los documentos del expediente.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* TARJETA INFORMATIVA DEL ENVÍO */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
                <Mail className="size-3.5 text-primary" />
                Destinatario del cliente:
              </p>
              <p className="font-semibold text-foreground text-xs mt-0.5 break-all">
                {info.recipientEmail}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground font-medium">Canal remitente:</p>
              <p className="font-medium text-foreground text-xs mt-0.5 break-all">
                {info.senderEmail}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-border/60 text-xs">
            <p className="text-[11px] text-muted-foreground font-medium">Servicio despachado:</p>
            <p className="font-medium text-foreground mt-0.5">
              <span className="font-mono text-primary font-semibold">{info.service.code}</span> —{" "}
              {info.service.serviceName}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground">{docsCount}</span>
              <span>entregable{docsCount !== 1 ? "s" : ""} adjunto{docsCount !== 1 ? "s" : ""}</span>
            </div>

            {info.dispatch.driveFolderUrl && (
              <a
                href={info.dispatch.driveFolderUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline font-medium text-xs"
              >
                <FolderOpen className="size-3.5" />
                <span>Ver carpeta Drive</span>
                <ExternalLink className="size-3" />
              </a>
            )}
          </div>

          {info.dispatch.responseDeadlineDate && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <Clock className="size-3.5 shrink-0" />
              <span>
                <strong>Plazo de respuesta externa:</strong> hasta el {info.dispatch.responseDeadlineDate} (alerta en Dashboard).
              </span>
            </div>
          )}
        </div>

        {/* SECCIÓN WHATSAPP INTERACTIVA Y CON BUENA EXPERIENCIA UI/UX */}
        <div className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xs">
                <MessageCircle className="size-4" />
              </span>
              <div>
                <h4 className="text-xs font-bold text-foreground">Confirmar por WhatsApp</h4>
                <p className="text-[11px] text-muted-foreground">
                  Avisa al cliente al instante con el enlace directo a su expediente.
                </p>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
              Recomendado
            </span>
          </div>

          {/* Campo de teléfono con sugerencia del cliente */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <Label htmlFor="whatsappPhone" className="text-[11px] font-semibold text-muted-foreground">
                Número de WhatsApp:
              </Label>
              {info.customerPhone && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                  ✓ Número del cliente
                </span>
              )}
            </div>
            <Input
              id="whatsappPhone"
              placeholder="Ej. 959123456"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="text-xs h-9 bg-background"
            />
          </div>

          {/* Burbuja estilo chat para previsualizar el mensaje */}
          <div className="relative rounded-xl border border-emerald-300/60 dark:border-emerald-800 bg-background/90 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground border-b border-border/50 pb-1">
              <span className="font-semibold text-foreground/80">Mensaje predeterminado:</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Copiar texto</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-foreground/90 whitespace-pre-line leading-relaxed font-sans">
              {whatsappMessage}
            </p>
          </div>

          {/* Botón principal de WhatsApp */}
          <Button
            type="button"
            onClick={handleOpenWhatsApp}
            className="w-full h-10 gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs shadow-sm cursor-pointer transition-all active:scale-[0.99]"
          >
            <MessageCircle className="size-4" />
            <span>Abrir WhatsApp y enviar mensaje</span>
          </Button>
        </div>

        {/* PIE DEL MODAL */}
        <DialogFooter className="pt-2 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs px-4"
          >
            Finalizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
