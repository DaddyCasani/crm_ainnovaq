"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DeliverableFields } from "@/features/deliverables/deliverable-fields";
import {
  hasErrors,
  validateDeliverableForm,
  type DeliverableFormValues,
} from "@/features/deliverables/deliverable-form";
import { deliverableKeys } from "@/features/deliverables/services/deliverables.api";
import { createDeliverable, serviceKeys } from "@/features/services/services/services.api";
import { errorMessage } from "@/lib/api";
import type { ContractedService, DeliverableType } from "@/lib/types";

const DEFAULT_TYPE: DeliverableType = "CAD_PLAN";

function emptyForm(): DeliverableFormValues {
  return { type: DEFAULT_TYPE, fileName: "", fileUrl: "" };
}

/**
 * Adds a deliverable to a service. The file can be chosen from Google Drive (the Picker fills
 * the name and the link) or the link can be pasted by hand. Render it with `key={service?.id}`
 * so each service opens a clean form.
 */
export function AddDeliverableDialog({
  service,
  initialFolderId,
  initialFolderName,
  onClose,
}: {
  service: ContractedService | null;
  initialFolderId?: string | null;
  initialFolderName?: string | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<DeliverableFormValues>(emptyForm);
  const [showErrors, setShowErrors] = useState(false);

  const open = service !== null;
  const errors = validateDeliverableForm(values);

  const createMutation = useMutation({
    mutationFn: () =>
      createDeliverable(service!.id, {
        type: values.type,
        fileName: values.fileName.trim(),
        fileUrl: values.fileUrl.trim(),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.deliverables(service!.id) }),
        queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
      ]);
      handleOpenChange(false);
    },
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      setValues(emptyForm());
      setShowErrors(false);
      createMutation.reset();
      onClose();
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (hasErrors(errors)) {
      return;
    }
    createMutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar entregable</DialogTitle>
          <DialogDescription>
            {service
              ? `${service.code} — elige el archivo en Google Drive o pega su link.`
              : "Elige el archivo en Google Drive o pega su link."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <DeliverableFields
            values={values}
            errors={errors}
            showErrors={showErrors}
            onChange={setValues}
            initialFolderId={initialFolderId}
            initialFolderName={initialFolderName}
          />

          {createMutation.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage(createMutation.error, "No se pudo agregar el entregable.")}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Guardando..." : "Agregar entregable"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
