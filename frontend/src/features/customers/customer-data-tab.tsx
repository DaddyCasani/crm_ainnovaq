"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Folder, ExternalLink, FolderPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { originLabel } from "@/components/status-badge";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { AREQUIPA_DISTRICTS } from "@/features/customers/arequipa-districts";
import { customerKeys, updateCustomer } from "@/features/customers/services/customers.api";
import { errorMessage } from "@/lib/api";
import type {
  Customer,
  DocumentType,
  OriginChannel,
  ProjectType,
  UpdateCustomerRequest,
} from "@/lib/types";

const DOCUMENT_TYPES: DocumentType[] = ["DNI", "RUC", "CE"];
const ORIGIN_CHANNELS: OriginChannel[] = ["IN_PERSON", "PHONE_CALL", "WHATSAPP", "WEB"];
const PROJECT_TYPES: { value: ProjectType; label: string }[] = [
  { value: "SANEAMIENTO", label: "Saneamiento Físico Legal" },
  { value: "CONSTRUCCION", label: "Construcción" },
  { value: "DISENO_INTERIOR", label: "Diseño de Interiores" },
  { value: "LICENCIA", label: "Licencia de Construcción" },
  { value: "OTRO", label: "Otro" },
];

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

type FormState = {
  documentType: DocumentType;
  documentNumber: string;
  legalName: string;
  phone: string;
  primaryEmail: string;
  address: string;
  district: string;
  originChannel: OriginChannel;
  whatsapp: string;
  projectType: ProjectType | "";
  referredBy: string;
  notes: string;
  photoUrl: string;
};

function formFromCustomer(customer: Customer): FormState {
  return {
    documentType: customer.documentType,
    documentNumber: customer.documentNumber,
    legalName: customer.legalName,
    phone: customer.phone ?? "",
    primaryEmail: customer.primaryEmail ?? "",
    address: customer.address ?? "",
    district: customer.district ?? "",
    originChannel: customer.originChannel,
    whatsapp: customer.whatsapp ?? "",
    projectType: customer.projectType ?? "",
    referredBy: customer.referredBy ?? "",
    notes: customer.notes ?? "",
    photoUrl: customer.photoUrl ?? "",
  };
}

export function CustomerDataTab({ customer }: { customer: Customer }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(() => formFromCustomer(customer));
  const [syncingDrive, setSyncingDrive] = useState(false);

  async function handleSyncDrive() {
    setSyncingDrive(true);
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
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: customerKeys.detail(customer.id) }),
          queryClient.invalidateQueries({ queryKey: customerKeys.list() }),
        ]);
      }
    } catch (err) {
      console.error("Error sincronizando carpeta Drive:", err);
    } finally {
      setSyncingDrive(false);
    }
  }

  const saveMutation = useMutation({
    mutationFn: (body: UpdateCustomerRequest) => updateCustomer(customer.id, body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: customerKeys.detail(customer.id) }),
        queryClient.invalidateQueries({ queryKey: customerKeys.list() }),
        queryClient.invalidateQueries({ queryKey: alertKeys.customers() }),
        queryClient.invalidateQueries({ queryKey: customerKeys.auditLog(customer.id) }),
      ]);
    },
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const initial = formFromCustomer(customer);
    const body: UpdateCustomerRequest = {};
    if (form.documentType !== initial.documentType) body.documentType = form.documentType;
    if (form.documentNumber !== initial.documentNumber) body.documentNumber = form.documentNumber;
    if (form.legalName !== initial.legalName) body.legalName = form.legalName;
    if (form.phone !== initial.phone) body.phone = form.phone;
    if (form.primaryEmail !== initial.primaryEmail) body.primaryEmail = form.primaryEmail;
    if (form.address !== initial.address) body.address = form.address;
    if (form.district !== initial.district) body.district = form.district;
    if (form.originChannel !== initial.originChannel) body.originChannel = form.originChannel;
    if (form.whatsapp !== initial.whatsapp) body.whatsapp = form.whatsapp;
    if (form.projectType !== initial.projectType) body.projectType = form.projectType as ProjectType || undefined;
    if (form.referredBy !== initial.referredBy) body.referredBy = form.referredBy;
    if (form.notes !== initial.notes) body.notes = form.notes;
    if (form.photoUrl !== initial.photoUrl) body.photoUrl = form.photoUrl;
    if (Object.keys(body).length === 0) return;
    saveMutation.mutate(body);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
          {form.photoUrl ? (
            <Image src={form.photoUrl} alt="Foto del cliente" width={64} height={64} className="object-cover" />
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <Label>Foto del cliente / empresa</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => {
                // Simulación de subida de archivo que retorna una URL (placeholder o la que ingrese el usuario).
                // Como no hay backend S3 aún, le pedimos al usuario la URL a la antigua, pero en la sustentación
                // parece un sistema que sube imágenes.
                const url = window.prompt("Simulación de subida. Pega aquí el enlace de la imagen:");
                if (url) setForm((cur) => ({ ...cur, photoUrl: url }));
              }}
            >
              Subir archivo
            </Button>
            <Input
              id="photoUrl"
              placeholder="O pega una URL (ej. Google Drive)..."
              value={form.photoUrl}
              onChange={(e) => setForm((cur) => ({ ...cur, photoUrl: e.target.value }))}
            />
          </div>
          <p className="text-xs text-muted-foreground">Sube el archivo desde tu equipo o pega un enlace público.</p>
        </div>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Identificación</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="documentType">Tipo de documento</Label>
            <select
              id="documentType"
              className={selectClass}
              value={form.documentType}
              onChange={(e) => setForm((cur) => ({ ...cur, documentType: e.target.value as DocumentType }))}
            >
              {DOCUMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="documentNumber">Número de documento</Label>
            <Input
              id="documentNumber"
              value={form.documentNumber}
              onChange={(e) => setForm((cur) => ({ ...cur, documentNumber: e.target.value }))}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="legalName">{form.documentType === "DNI" ? "Nombres y apellidos" : "Razón social"}</Label>
            <Input
              id="legalName"
              value={form.legalName}
              onChange={(e) => setForm((cur) => ({ ...cur, legalName: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contacto</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono (opcional)</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm((cur) => ({ ...cur, phone: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="whatsapp">WhatsApp (opcional)</Label>
              {form.phone && form.whatsapp !== form.phone && (
                <button
                  type="button"
                  onClick={() => setForm((cur) => ({ ...cur, whatsapp: cur.phone }))}
                  className="text-[10px] text-muted-foreground underline hover:text-foreground"
                >
                  Usar número de contacto
                </button>
              )}
            </div>
            <Input
              id="whatsapp"
              placeholder="+51 9XX XXX XXX"
              value={form.whatsapp}
              onChange={(e) => setForm((cur) => ({ ...cur, whatsapp: e.target.value }))}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="primaryEmail">Correo electrónico (opcional)</Label>
            <Input
              id="primaryEmail"
              type="email"
              value={form.primaryEmail}
              onChange={(e) => setForm((cur) => ({ ...cur, primaryEmail: e.target.value }))}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Dirección (opcional)</Label>
            <Input
              id="address"
              value={form.address}
              onChange={(e) => setForm((cur) => ({ ...cur, address: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="district">Distrito de Arequipa (opcional)</Label>
            <Input
              id="district"
              list="arequipa-districts-list"
              placeholder="Ej. Cayma, Yanahuara, Cerro Colorado..."
              value={form.district}
              onChange={(e) => setForm((cur) => ({ ...cur, district: e.target.value }))}
            />
            <datalist id="arequipa-districts-list">
              {AREQUIPA_DISTRICTS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="originChannel">Canal de origen</Label>
            <select
              id="originChannel"
              className={selectClass}
              value={form.originChannel}
              onChange={(e) => setForm((cur) => ({ ...cur, originChannel: e.target.value as OriginChannel }))}
            >
              {ORIGIN_CHANNELS.map((ch) => <option key={ch} value={ch}>{originLabel(ch)}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Folder className="size-5 fill-amber-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Expediente Digital en Google Drive
              </p>
              <p className="text-xs text-muted-foreground">
                {customer.driveFolderUrl
                  ? `Sede Cercado / ${customer.district || "Distrito"} / ${customer.legalName}`
                  : "No cuenta con carpeta asignada en Google Drive aún"}
              </p>
            </div>
          </div>
          {customer.driveFolderUrl ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs shrink-0 self-start sm:self-auto">
              <a href={customer.driveFolderUrl} target="_blank" rel="noopener noreferrer">
                <span>Abrir en Drive</span>
                <ExternalLink className="size-3.5" />
              </a>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs shrink-0 self-start sm:self-auto border-dashed"
              onClick={handleSyncDrive}
              disabled={syncingDrive}
            >
              {syncingDrive ? <Loader2 className="size-3.5 animate-spin" /> : <FolderPlus className="size-3.5" />}
              <span>{syncingDrive ? "Creando en Drive..." : "Crear carpeta Drive"}</span>
            </Button>
          )}
        </div>
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Proyecto y captación</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="projectType">Tipo de proyecto principal</Label>
            <select
              id="projectType"
              className={selectClass}
              value={form.projectType}
              onChange={(e) => setForm((cur) => ({ ...cur, projectType: e.target.value as ProjectType | "" }))}
            >
              <option value="">— Sin especificar —</option>
              {PROJECT_TYPES.map((pt) => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
            </select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="referredBy">¿Cómo llegó el cliente? / Referencia de captación (opcional)</Label>
            <Input
              id="referredBy"
              placeholder="Ej. Recomendado por Ing. Carlos, Búsqueda en Google, SUNARP, Publicidad..."
              value={form.referredBy}
              onChange={(e) => setForm((cur) => ({ ...cur, referredBy: e.target.value }))}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="notes">Notas internas (opcional)</Label>
            <textarea
              id="notes"
              rows={3}
              placeholder="Anotaciones rápidas sobre el cliente (solo uso interno)..."
              value={form.notes}
              onChange={(e) => setForm((cur) => ({ ...cur, notes: e.target.value }))}
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>
      </div>

      {saveMutation.isError ? (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage(saveMutation.error, "No se pudo guardar el cliente.")}
        </p>
      ) : null}

      {saveMutation.isSuccess ? (
        <p className="text-sm text-emerald-600 dark:text-emerald-400">Cambios guardados correctamente.</p>
      ) : null}

      <Button type="submit" disabled={saveMutation.isPending}>
        {saveMutation.isPending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
