"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, MessageCircle, Folder, FolderPlus, LoaderCircle, AlertTriangle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ActiveBadge } from "@/components/status-badge";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { ContactHistoryTab } from "@/features/customers/contact-history-tab";
import { CustomerServicesTab } from "@/features/customers/customer-services-tab";
import { CustomerTimelineTab } from "@/features/customers/customer-timeline-tab";
import { EditCustomerDialog } from "@/features/customers/edit-customer-dialog";
import {
  changeCustomerStatus,
  customerKeys,
  getCustomer,
  updateCustomer,
} from "@/features/customers/services/customers.api";
import { ApiError, errorMessage } from "@/lib/api";

export function CustomerFile({
  customerId,
  initialTab = "servicios",
  highlightServiceId = null,
}: {
  customerId: number;
  initialTab?: string;
  highlightServiceId?: number | null;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string>(initialTab);
  const [editing, setEditing] = useState(false);
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] = useState(false);

  const customerQuery = useQuery({
    queryKey: customerKeys.detail(customerId),
    queryFn: () => getCustomer(customerId),
  });

  const statusMutation = useMutation({
    mutationFn: (active: boolean) => changeCustomerStatus(customerId, active),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.detail(customerId) }),
        queryClient.invalidateQueries({ queryKey: customerKeys.list() }),
        queryClient.invalidateQueries({ queryKey: customerKeys.count() }),
        queryClient.invalidateQueries({ queryKey: alertKeys.customers() }),
        queryClient.invalidateQueries({ queryKey: customerKeys.auditLog(customerId) }),
      ]);
    },
  });

  const customer = customerQuery.data;

  if (customerQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (customerQuery.isError || !customer) {
    const notFound =
      customerQuery.error instanceof ApiError && customerQuery.error.status === 404;
    return (
      <p className="text-sm text-destructive">
        {notFound
          ? "No se encontró el cliente."
          : errorMessage(customerQuery.error, "No se pudo cargar el cliente.")}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{customer.legalName}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{customer.documentType} {customer.documentNumber}</span>
            {customer.district ? (
              <>
                <span>·</span>
                <span className="font-medium text-foreground/80">📍 {customer.district}</span>
              </>
            ) : null}
            <ActiveBadge active={customer.active} />
          </div>

          {/* Quick Communication Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {customer.phone ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 border-emerald-500/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                asChild
              >
                <a
                  href={`https://wa.me/51${customer.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Hola ${customer.legalName}, le saludo de AINNOVAQ.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Abrir WhatsApp Web con saludo precargado"
                >
                  <MessageCircle className="size-3.5 fill-emerald-600 dark:fill-emerald-400" />
                  WhatsApp ({customer.phone})
                </a>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled className="h-8 gap-1.5 text-xs text-muted-foreground opacity-60">
                <MessageCircle className="size-3.5" />
                Sin WhatsApp
              </Button>
            )}

            {customer.primaryEmail ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-foreground hover:bg-muted"
                asChild
              >
                <a
                  href={`mailto:${customer.primaryEmail}?subject=${encodeURIComponent("Contacto AINNOVAQ")}`}
                  title="Enviar correo institucional"
                >
                  <Mail className="size-3.5" />
                  {customer.primaryEmail}
                </a>
              </Button>
            ) : null}

            {customer.driveFolderUrl ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 border-amber-500/40 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800"
                asChild
              >
                <a
                  href={customer.driveFolderUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="Abrir carpeta del cliente en Google Drive"
                >
                  <Folder className="size-3.5 fill-amber-500 text-amber-600" />
                  <span>Carpeta Drive</span>
                </a>
              </Button>
            ) : (
              <SyncDriveFolderButton customer={customer} />
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setEditing(true)}>
            Editar cliente
          </Button>
          <Button
            type="button"
            variant={customer.active ? "destructive" : "default"}
            disabled={statusMutation.isPending}
            onClick={() => {
              if (customer.active) {
                setConfirmDeactivateOpen(true);
              } else {
                statusMutation.mutate(true);
              }
            }}
          >
            {statusMutation.isPending
              ? "Guardando..."
              : customer.active
                ? "Desactivar"
                : "Activar"}
          </Button>
        </div>
      </div>

      {statusMutation.isError ? (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage(statusMutation.error, "No se pudo cambiar el estado.")}
        </p>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList className="w-full max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto sm:w-fit">
          <TabsTrigger value="servicios" className="flex-none">
            Expediente y Servicios
          </TabsTrigger>
          <TabsTrigger value="timeline" className="flex-none">
            Registro de Auditoría
          </TabsTrigger>
          <TabsTrigger value="historial" className="flex-none">
            Contactos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="servicios">
          <CustomerServicesTab
            customerId={customerId}
            recipientEmail={customer.primaryEmail}
            highlightServiceId={highlightServiceId}
            customerDriveFolderUrl={customer.driveFolderUrl}
            customerDriveFolderId={customer.driveFolderId}
            customerName={customer.legalName}
            customerPhone={customer.whatsapp || customer.phone}
          />
        </TabsContent>
        <TabsContent value="timeline">
          <CustomerTimelineTab customerId={customerId} />
        </TabsContent>
        <TabsContent value="historial">
          <ContactHistoryTab customerId={customerId} />
        </TabsContent>
      </Tabs>
      
      {editing ? (
        <EditCustomerDialog
          customer={customer}
          onClose={() => setEditing(false)}
        />
      ) : null}

      <Dialog open={confirmDeactivateOpen} onOpenChange={setConfirmDeactivateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5 shrink-0" />
              <DialogTitle className="text-base font-semibold">
                ¿Está seguro de que desea desactivar este cliente?
              </DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-sm text-muted-foreground leading-relaxed">
              El cliente <strong className="text-foreground">{customer.legalName}</strong> pasará al listado de <strong>&quot;De baja (Inactivos)&quot;</strong>.
              <br className="my-1.5" />
              Su expediente, servicios, entregables y contactos se conservarán intactos y podrás reactivarlo en cualquier momento.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeactivateOpen(false)}
              disabled={statusMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={statusMutation.isPending}
              onClick={async () => {
                await statusMutation.mutateAsync(false);
                setConfirmDeactivateOpen(false);
              }}
            >
              {statusMutation.isPending ? "Desactivando..." : "Sí, desactivar cliente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SyncDriveFolderButton({ customer }: { customer: any }) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  async function handleSync() {
    setLoading(true);
    try {
      const res = await fetch("/api/drive/customer-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legalName: customer.legalName,
          district: customer.district,
          customerId: customer.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        await updateCustomer(customer.id, {
          driveFolderId: data.folderId,
          driveFolderUrl: data.folderUrl,
        });
        await queryClient.invalidateQueries({ queryKey: customerKeys.detail(customer.id) });
        await queryClient.invalidateQueries({ queryKey: customerKeys.list() });
      }
    } catch (err) {
      console.error("Error sincronizando carpeta:", err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground border-dashed"
      onClick={handleSync}
      disabled={loading}
      title="Crear o vincular carpeta institucional en Google Drive para este cliente"
    >
      {loading ? (
        <LoaderCircle className="size-3.5 animate-spin" />
      ) : (
        <FolderPlus className="size-3.5" />
      )}
      <span>{loading ? "Creando en Drive..." : "Crear carpeta Drive"}</span>
    </Button>
  );
}

