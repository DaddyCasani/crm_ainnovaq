"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { originLabel } from "@/components/status-badge";
import { AREQUIPA_DISTRICTS } from "@/features/customers/arequipa-districts";
import { createCustomer, customerKeys } from "@/features/customers/services/customers.api";
import { errorMessage } from "@/lib/api";
import type { CreateCustomerRequest, DocumentType, OriginChannel } from "@/lib/types";

const DOCUMENT_TYPES: DocumentType[] = ["DNI", "RUC", "CE"];
const ORIGIN_CHANNELS: OriginChannel[] = ["IN_PERSON", "PHONE_CALL", "WHATSAPP", "WEB"];

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export function CreateCustomerDialog() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const [documentType, setDocumentType] = useState<DocumentType>("DNI");
  const [documentNumber, setDocumentNumber] = useState("");
  const [legalName, setLegalName] = useState("");
  const [originChannel, setOriginChannel] = useState<OriginChannel>("WHATSAPP");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");

  const createMutation = useMutation({
    mutationFn: async (body: CreateCustomerRequest) => {
      let driveFolderId: string | undefined;
      let driveFolderUrl: string | undefined;

      try {
        const folderRes = await fetch("/api/drive/customer-folder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            legalName: body.legalName,
            district: body.district,
          }),
        });
        if (folderRes.ok) {
          const folderData = await folderRes.json();
          driveFolderId = folderData.folderId;
          driveFolderUrl = folderData.folderUrl;
        }
      } catch (err) {
        console.warn("No se pudo crear automáticamente la carpeta de Drive:", err);
      }

      return createCustomer({
        ...body,
        driveFolderId,
        driveFolderUrl,
      });
    },
    onSuccess: async (newCustomer) => {
      await queryClient.invalidateQueries({ queryKey: customerKeys.all });
      setOpen(false);
      // Navegar a la ficha del nuevo cliente
      router.push(`/clientes/${newCustomer.id}`);
    },
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setDocumentNumber("");
      setLegalName("");
      setPhone("");
      setDistrict("");
      setDocumentType("DNI");
      setOriginChannel("WHATSAPP");
      createMutation.reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="size-4" />
          Nuevo cliente
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo Cliente</DialogTitle>
          <DialogDescription>
            Registra un nuevo cliente para gestionar sus proyectos y servicios.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              documentType,
              documentNumber: documentNumber.trim(),
              legalName: legalName.trim(),
              originChannel,
              phone: phone.trim() || undefined,
              district: district.trim() || undefined,
            });
          }}
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="create-doc-type">Tipo documento</Label>
              <select
                id="create-doc-type"
                className={selectClass}
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              >
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-doc-number">Número</Label>
              <Input
                id="create-doc-number"
                required
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-name">
              {documentType === "DNI" ? "Nombres y apellidos" : "Razón social"}
            </Label>
            <Input
              id="create-name"
              required
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="create-phone">Teléfono / WhatsApp</Label>
              <Input
                id="create-phone"
                placeholder="Ej. 987654321"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-origin">Canal de origen</Label>
              <select
                id="create-origin"
                className={selectClass}
                value={originChannel}
                onChange={(e) => setOriginChannel(e.target.value as OriginChannel)}
              >
                {ORIGIN_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>{originLabel(ch)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="create-district">Distrito de Arequipa (opcional)</Label>
            <Input
              id="create-district"
              list="create-districts-list"
              placeholder="Ej. Cayma, Yanahuara, Cerro Colorado..."
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
            <datalist id="create-districts-list">
              {AREQUIPA_DISTRICTS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>

          {createMutation.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage(createMutation.error, "No se pudo crear el cliente.")}
            </p>
          ) : null}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !documentNumber.trim() || !legalName.trim()}
            >
              {createMutation.isPending ? "Creando..." : "Crear cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
