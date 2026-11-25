"use client";

import { useParams, useSearchParams } from "next/navigation";
import { CustomerFile } from "@/features/customers/customer-file";
import { parseCustomerTab, parseServiceParam } from "@/features/customers/customer-tabs";

export default function ClienteDetallePage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = Number(params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return <p className="text-sm text-destructive">Cliente no válido.</p>;
  }

  // `?tab=servicios&service=12` is how "take this action" and the "Mis acciones" lists lead
  // here. The key remounts the file when the link changes, so the new tab/service is applied
  // even when the user is already on this same customer.
  const tab = parseCustomerTab(searchParams.get("tab"));
  const serviceId = parseServiceParam(searchParams.get("service"));

  return (
    <CustomerFile
      key={`${id}-${tab}-${serviceId ?? ""}`}
      customerId={id}
      initialTab={tab}
      highlightServiceId={serviceId}
    />
  );
}
