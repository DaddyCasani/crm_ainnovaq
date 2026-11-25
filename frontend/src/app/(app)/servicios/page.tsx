import { CreateServiceDialog } from "@/features/services/create-service-dialog";
import { ServicesTable } from "@/features/services/services-table";
import { parseServiceStatus, type RawSearchParam } from "@/lib/url-filters";

// In Next 16 `searchParams` is a Promise: it must be awaited before reading it.
export default async function ServiciosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: RawSearchParam }>;
}) {
  const { status } = await searchParams;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Servicios</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control y seguimiento operativo de proyectos y servicios contratados.
          </p>
        </div>
        <CreateServiceDialog />
      </div>
      <ServicesTable status={parseServiceStatus(status)} />
    </div>
  );
}
