"use client";

import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DispatchRow } from "@/features/dispatches/services/dispatches.api";
import {
  buildTrackingLink,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  isValidPeruPhone,
  normalizePeruPhone,
  trackingBaseUrlProblem,
  whatsappShareStatus,
} from "@/features/dispatches/whatsapp";

// Public URL of the BACKEND that serves GET /r/{token}. It must be the same value as the
// backend's APP_PUBLIC_BASE_URL (the one the email uses). No default on purpose: a missing
// value disables the button instead of sharing a dead localhost link.
const TRACKING_BASE_URL = process.env.NEXT_PUBLIC_TRACKING_BASE_URL;

/**
 * "Compartir por WhatsApp" for a dispatch that was already sent. It is a real link
 * (<a target="_blank">), not window.open() in a click handler, so browsers never block it as
 * a popup. The message carries the TRACKING link /r/{token}, never the raw Drive URL, so the
 * client's first access is still recorded.
 * `phone` is the customer's phone (null = unknown); `phoneLoading` while it is being fetched.
 */
export function WhatsAppShare({
  row,
  phone,
  phoneLoading,
  compact = false,
}: {
  row: DispatchRow;
  phone: string | null;
  phoneLoading: boolean;
  compact?: boolean;
}) {
  if (row.dispatchStatus !== "SENT") {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  const status = whatsappShareStatus({
    driveFolderUrl: row.driveFolderUrl,
    baseProblem: trackingBaseUrlProblem(TRACKING_BASE_URL, window.location.hostname),
  });

  if (!status.canShare) {
    if (compact) {
      return (
        <Button type="button" size="icon-sm" variant="ghost" disabled title={status.reason}>
          <MessageCircle className="h-4 w-4" />
        </Button>
      );
    }
    return (
      <div className="max-w-64 space-y-1.5">
        <Button type="button" size="sm" variant="outline" disabled>
          <MessageCircle aria-hidden />
          Compartir por WhatsApp
        </Button>
        <p className="whitespace-normal text-xs text-muted-foreground">{status.reason}</p>
      </div>
    );
  }

  if (phoneLoading) {
    if (compact) {
      return (
        <Button type="button" size="icon-sm" variant="ghost" disabled>
          <MessageCircle className="h-4 w-4 animate-pulse" />
        </Button>
      );
    }
    return (
      <Button type="button" size="sm" variant="outline" disabled>
        <MessageCircle aria-hidden />
        Compartir por WhatsApp
      </Button>
    );
  }

  const trackingLink = buildTrackingLink(TRACKING_BASE_URL!, row.trackingToken);
  const url = buildWhatsAppUrl({
    phone,
    message: buildWhatsAppMessage({ serviceCode: row.serviceCode, trackingLink }),
  });
  const hasValidPhone = isValidPeruPhone(normalizePeruPhone(phone));

  if (compact) {
    return (
      <Button asChild size="icon-sm" variant="ghost" className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40" title="Compartir enlace por WhatsApp">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="h-4 w-4" />
          <span className="sr-only">Compartir por WhatsApp</span>
        </a>
      </Button>
    );
  }

  return (
    <div className="max-w-64 space-y-1.5">
      <Button asChild size="sm" variant="outline">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden />
          Compartir por WhatsApp
        </a>
      </Button>
      {hasValidPhone ? null : (
        <p className="whitespace-normal text-xs text-muted-foreground">
          Sin teléfono válido del cliente: elegirás el contacto en WhatsApp.
        </p>
      )}
    </div>
  );
}
