import { DispatchesTable } from "@/features/dispatches/dispatches-table";

export default function DespachosPage() {
  return (
    <div className="space-y-5 print:hidden">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Despachos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Historial y trazabilidad de documentos enviados a clientes y entidades.
        </p>
      </div>
      <DispatchesTable />
    </div>
  );
}
