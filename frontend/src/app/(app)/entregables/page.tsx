import { DeliverablesBoard } from "@/features/deliverables/deliverables-board";

export default function EntregablesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Entregables (Expedientes)</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestión de documentos y archivos agrupados por proyecto y cliente.
        </p>
      </div>
      <DeliverablesBoard />
    </div>
  );
}
