"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DELIVERABLE_TYPES,
  deliverableTypeLabel,
} from "@/features/deliverables/deliverable-labels";
import {
  FILE_NAME_MAX,
  FILE_URL_MAX,
  type DeliverableFormErrors,
  type DeliverableFormValues,
} from "@/features/deliverables/deliverable-form";
import { DrivePickerButton, DriveShareNotice } from "@/features/google/drive-picker-button";
import type { DeliverableType } from "@/lib/types";

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

/** Shared fields of create and edit: Drive picker + name + link. */
export function DeliverableFields({
  values,
  errors,
  showErrors,
  onChange,
  initialFolderId,
  initialFolderName,
}: {
  values: DeliverableFormValues;
  errors: DeliverableFormErrors;
  showErrors: boolean;
  onChange: (next: DeliverableFormValues) => void;
  initialFolderId?: string | null;
  initialFolderName?: string | null;
}) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="deliverableType">Tipo</Label>
        <select
          id="deliverableType"
          className={selectClass}
          value={values.type}
          onChange={(event) =>
            onChange({ ...values, type: event.target.value as DeliverableType })
          }
        >
          {DELIVERABLE_TYPES.map((item) => (
            <option key={item} value={item}>
              {deliverableTypeLabel(item)}
            </option>
          ))}
        </select>
      </div>

      <DrivePickerButton
        mode="file"
        initialFolderId={initialFolderId}
        initialFolderName={initialFolderName}
        onPick={(item) => onChange({ ...values, fileName: item.name, fileUrl: item.url })}
      />

      <div className="space-y-2">
        <Label htmlFor="deliverableFileName">Nombre del archivo</Label>
        <Input
          id="deliverableFileName"
          value={values.fileName}
          maxLength={FILE_NAME_MAX + 50}
          aria-invalid={showErrors && errors.fileName !== undefined}
          onChange={(event) => onChange({ ...values, fileName: event.target.value })}
        />
        {showErrors && errors.fileName ? (
          <p className="text-xs text-destructive" role="alert">
            {errors.fileName}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="deliverableFileUrl">Link del archivo</Label>
        <Input
          id="deliverableFileUrl"
          type="url"
          inputMode="url"
          placeholder="https://drive.google.com/..."
          value={values.fileUrl}
          maxLength={FILE_URL_MAX + 100}
          aria-invalid={showErrors && errors.fileUrl !== undefined}
          onChange={(event) => onChange({ ...values, fileUrl: event.target.value })}
        />
        {showErrors && errors.fileUrl ? (
          <p className="text-xs text-destructive" role="alert">
            {errors.fileUrl}
          </p>
        ) : null}
        <DriveShareNotice kind="file" />
      </div>
    </>
  );
}
