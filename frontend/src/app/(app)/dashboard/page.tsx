import { DailyBriefingModal } from "@/features/dashboard/daily-briefing-modal";
import { MyActions } from "@/features/dashboard/my-actions";
import { PendingList } from "@/features/dashboard/pending-list";
import { RecentActivity } from "@/features/dashboard/recent-activity";
import { StatCards } from "@/features/dashboard/stat-cards";
import { WeeklyDispatches } from "@/features/dashboard/weekly-dispatches";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <DailyBriefingModal />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Resumen operativo — AINNOVAQ CRM / Saneamiento
        </p>
      </div>
      <StatCards />
      <MyActions />
      <PendingList />
      <div className="grid gap-6 lg:grid-cols-2">
        <RecentActivity />
        <WeeklyDispatches />
      </div>
    </div>
  );
}
