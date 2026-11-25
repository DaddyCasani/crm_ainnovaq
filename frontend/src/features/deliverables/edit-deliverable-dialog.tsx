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
import {
  deliverableKeys,
  updateDeliverable,
} from "@/features/deliverables/services/deliverables.api";
import { serviceKeys } from "@/features/services/services/services.api";
import { errorMessage } from "@/lib/api";
import type { DeliverableBoardItem } from "@/lib/types";

/**
 * Edit name, type or Drive link of a deliverable that has not been dispatched yet.
 */
export function EditDeliverableDialog({
  item,
  onClose,
}: {
  item: DeliverableBoardItem | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<DeliverableFormValues | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const open = item !== null;
  const form = values ??
    (item
      ? { type: item.type, fileName: item.fileName, fileUrl: item.fileUrl }
      : { type: "CAD_PLAN" as const, fileName: "", fileUrl: "" });
  const errors = validateDeliverableForm(form);

  const updateMutation = useMutation({
    mutationFn: () =>
      updateDeliverable(item!.id, {
        type: form.type,
        fileName: form.fileName.trim(),
        fileUrl: form.fileUrl.trim(),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
        queryClient.invalidateQueries({ queryKey: serviceKeys.deliverables(item!.serviceId) }),
      ]);
      handleOpenChange(false);
    },
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      setValues(null);
      setShowErrors(false);
      updateMutation.reset();
      onClose();
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (hasErrors(errors)) {
      return;
    }
    updateMutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar entregable</DialogTitle>
          <DialogDescription>
            {item
              ? `${item.fileName} — ${item.serviceCode}. Elige otro archivo en Drive o pega el link.`
              : "Elige otro archivo en Drive o pega el link."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <DeliverableFields
            values={form}
            errors={errors}
            showErrors={showErrors}
            onChange={setValues}
          />

          {updateMutation.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage(updateMutation.error, "No se pudo guardar el entregable.")}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
