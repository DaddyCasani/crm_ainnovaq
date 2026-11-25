import { AlertsView } from "@/features/alerts/alerts-view";

export default function AlertasPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Alertas de riesgo</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Filtra y busca servicios por vencer, despachos sin respuesta y clientes sin actividad.
        </p>
      </div>
      <AlertsView />
    </div>
  );
}
