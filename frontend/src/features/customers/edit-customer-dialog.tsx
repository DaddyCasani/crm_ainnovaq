"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CustomerDataTab } from "@/features/customers/customer-data-tab";
import type { Customer } from "@/lib/types";

export function EditCustomerDialog({
  customer,
  onClose,
}: {
  customer: Customer | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={customer !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Datos del Cliente</DialogTitle>
        </DialogHeader>
        {customer ? <CustomerDataTab customer={customer} /> : null}
      </DialogContent>
    </Dialog>
  );
}
