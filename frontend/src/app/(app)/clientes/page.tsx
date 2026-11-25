import { CreateCustomerDialog } from "@/features/customers/create-customer-dialog";
import { CustomersTable } from "@/features/customers/customers-table";
import { parseActive, type RawSearchParam } from "@/lib/url-filters";

// In Next 16 `searchParams` is a Promise: it must be awaited before reading it.
export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ active?: RawSearchParam }>;
}) {
  const { active } = await searchParams;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Directorio general de clientes y expedientes institucionales.
          </p>
        </div>
        <CreateCustomerDialog />
      </div>
      <CustomersTable active={parseActive(active)} />
    </div>
  );
}
