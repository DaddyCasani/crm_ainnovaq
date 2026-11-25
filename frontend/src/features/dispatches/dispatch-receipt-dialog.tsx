"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer, FileText, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import type { Customer } from "@/lib/types";
import { customerKeys, getCustomer } from "@/features/customers/services/customers.api";
import type { DispatchRow } from "@/features/dispatches/services/dispatches.api";
import { WhatsAppShare } from "@/features/dispatches/whatsapp-share";

interface DispatchReceiptDialogProps {
  dispatch: DispatchRow | null;
  customer?: Customer | null;
  customerLoading?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export function DispatchReceiptDialog({
  dispatch,
  customer: customerProp = null,
  customerLoading = false,
  open,
  onOpenChange,
}: DispatchReceiptDialogProps) {
  const { data: fetchedCustomer, isPending: queryLoading } = useQuery({
    queryKey: customerKeys.detail(dispatch?.customerId ?? 0),
    queryFn: () => getCustomer(dispatch!.customerId),
    enabled: open && !!dispatch?.customerId,
    initialData: customerProp ?? undefined,
  });

  if (!dispatch) return null;

  const customer = fetchedCustomer ?? customerProp;
  const isFetchingPhone = customerLoading || queryLoading;

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = `Cargo_${dispatch.serviceCode}_${dispatchCode}`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1500);
  };

  const recipientDisplayName =
    customer?.legalName ||
    dispatch.recipientEmail;

  const dispatchCode = `DSP-${String(dispatch.id).padStart(5, "0")}`;
  const isRuc = customer?.documentType === "RUC" || customer?.documentNumber?.length === 11;
  const docTypeLabel = isRuc ? "RUC" : "DNI";
  const entityLabel = isRuc ? "Razón Social / Entidad:" : "Cliente / Titular:";
  const docNumber = customer?.documentNumber || "No registrado";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto p-0 border border-border print:absolute print:top-0 print:left-0 print:right-0 print:transform-none print:translate-x-0 print:translate-y-0 print:max-h-none print:overflow-visible print:border-none print:shadow-none print:p-0 print:w-full print:bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/95 px-6 py-3.5 backdrop-blur print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <span className="font-semibold text-sm">Cargo de Despacho ({dispatchCode})</span>
          </div>
          <div className="flex items-center gap-2">
            {dispatch.dispatchStatus === "SENT" ? (
              <WhatsAppShare
                row={dispatch}
                phone={customer?.phone ?? null}
                phoneLoading={isFetchingPhone}
              />
            ) : null}
            <Button size="sm" onClick={handlePrint} className="gap-2">
              <Printer className="h-4 w-4" />
              Imprimir Cargo
            </Button>
          </div>
        </div>

        <div className="print-page-document p-6 sm:p-8 bg-card text-card-foreground print:bg-white print:text-black">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b-2 border-primary/20 print:border-black">
            <div className="flex items-center gap-3.5">
              <img
                src="/ainnnovaqlogof.png"
                alt="Logo AINNOVAQ"
                className="h-14 w-auto object-contain"
              />
              <div>
                <h1 className="text-lg font-bold tracking-tight text-foreground print:text-black">
                  AINNOVAQ
                </h1>
                <p className="text-xs text-muted-foreground print:text-gray-600 font-medium">
                  Arquitectura · Construcción · Saneamiento Físico Legal
                </p>
                <p className="text-[11px] text-muted-foreground print:text-gray-500">
                  Arequipa — Perú
                </p>
              </div>
            </div>

            <div className="sm:text-right text-left bg-muted/40 print:bg-transparent p-2.5 sm:p-0 rounded-lg">
              <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-primary text-primary-foreground print:bg-black print:text-white print:border print:border-black mb-1">
                Cargo de Entrega
              </span>
              <p className="text-xs font-semibold text-foreground print:text-black">
                N° Control: <span className="font-mono">{dispatchCode}</span>
              </p>
              <p className="text-xs text-muted-foreground print:text-gray-600">
                Fecha de Emisión: {formatDateTime(dispatch.dispatchedAt)}
              </p>
            </div>
          </div>

          <div className="my-5 text-center">
            <h2 className="text-base font-bold uppercase tracking-wider text-foreground print:text-black">
              Constancia de Entrega de Documentación Técnica
            </h2>
            <p className="text-xs text-muted-foreground print:text-gray-600 mt-0.5">
              Expediente / Ref. del Servicio: <strong className="font-mono text-foreground print:text-black">{dispatch.serviceCode}</strong>
              {dispatch.serviceName ? ` — ${dispatch.serviceName}` : ""}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-border print:border-gray-400 p-3.5 bg-muted/20 print:bg-transparent space-y-2">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-border/60 print:border-gray-300 font-semibold text-foreground print:text-black">
                <Building2 className="h-3.5 w-3.5 text-primary print:text-black" />
                <span>Datos del Destinatario / Receptor</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">{entityLabel}</span>
                <span className="col-span-2 font-semibold text-foreground print:text-black">{recipientDisplayName}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">{docTypeLabel}:</span>
                <span className="col-span-2 font-mono font-semibold text-foreground print:text-black">{docNumber}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">Destino / Email:</span>
                <span className="col-span-2 break-all">{dispatch.recipientEmail}</span>
              </div>
              {customer?.district ? (
                <div className="grid grid-cols-3 gap-1">
                  <span className="text-muted-foreground print:text-gray-600 font-medium">Distrito:</span>
                  <span className="col-span-2">{customer.district}, Arequipa</span>
                </div>
              ) : null}
              {customer?.phone ? (
                <div className="grid grid-cols-3 gap-1">
                  <span className="text-muted-foreground print:text-gray-600 font-medium">Teléfono:</span>
                  <span className="col-span-2">{customer.phone}</span>
                </div>
              ) : null}
            </div>

            <div className="rounded-lg border border-border print:border-gray-400 p-3.5 bg-muted/20 print:bg-transparent space-y-2">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-border/60 print:border-gray-300 font-semibold text-foreground print:text-black">
                <FileText className="h-3.5 w-3.5 text-primary print:text-black" />
                <span>Detalle del Despacho y Trazabilidad</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">Remitente:</span>
                <span className="col-span-2 font-medium">{dispatch.dispatchedBy || "Oficina Técnica AINNOVAQ"}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">Asunto:</span>
                <span className="col-span-2 font-medium">{dispatch.subject}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-muted-foreground print:text-gray-600 font-medium">Estado:</span>
                <span className="col-span-2 font-semibold">
                  {dispatch.dispatchStatus === "SENT" ? "Transmitido y Notificado" : "Pendiente / Fallido"}
                </span>
              </div>
              {dispatch.firstAccessedAt ? (
                <div className="grid grid-cols-3 gap-1">
                  <span className="text-muted-foreground print:text-gray-600 font-medium">Apertura:</span>
                  <span className="col-span-2 text-emerald-600 print:text-black font-medium">
                    {formatDateTime(dispatch.firstAccessedAt)}
                  </span>
                </div>
              ) : null}
              {dispatch.responseDeadlineDate ? (
                <div className="grid grid-cols-3 gap-1">
                  <span className="text-muted-foreground print:text-gray-600 font-medium">Plazo SUNARP:</span>
                  <span className="col-span-2 font-medium text-amber-600 print:text-black">
                    {formatDate(dispatch.responseDeadlineDate)}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground print:text-black mb-2 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-primary print:text-black" />
              <span>Documentos e Información Técnica Remitida</span>
            </h3>

            {dispatch.sentDocuments.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-border print:border-gray-400">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-muted print:bg-gray-100 text-muted-foreground print:text-black font-semibold border-b border-border print:border-gray-400">
                    <tr>
                      <th className="py-2 px-3 w-12 text-center">Ítem</th>
                      <th className="py-2 px-3">Denominación del Documento / Archivo</th>
                      <th className="py-2 px-3 w-32">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border print:divide-gray-300">
                    {dispatch.sentDocuments.map((doc, idx) => (
                      <tr key={doc.deliverableId} className="print:text-black">
                        <td className="py-2 px-3 text-center font-mono font-medium">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="py-2 px-3 font-medium">
                          {doc.fileName}
                        </td>
                        <td className="py-2 px-3 text-emerald-600 print:text-black font-medium">
                          Entregado conforme
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground print:text-gray-600 italic border border-dashed border-border print:border-gray-400 p-3 rounded-lg text-center">
                Documentación técnica disponible en el repositorio digital del servicio.
              </p>
            )}

            {dispatch.driveFolderUrl ? (
              <div className="mt-3 p-2.5 rounded-lg border border-border print:border-gray-300 bg-muted/10 text-xs">
                <span className="font-semibold block mb-0.5">Expediente Digital en Google Drive:</span>
                <span className="text-muted-foreground print:text-black break-all font-mono text-[11px]">
                  {dispatch.driveFolderUrl}
                </span>
              </div>
            ) : null}
          </div>

          <div className="mt-8 pt-4 border-t border-border print:border-gray-300 flex flex-col sm:flex-row items-center justify-between text-[11px] text-muted-foreground print:text-gray-600 gap-2">
            <span>Comprobante de entrega digital emitido a través de AINNOVAQ CRM · Arequipa, Perú</span>
            <span className="font-mono">{dispatch.serviceCode} · {dispatchCode}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
