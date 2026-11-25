// "Today" for deadlines is the business timezone (America/Lima, like the
// backend's app.timezone), not the browser's. en-CA formats as yyyy-mm-dd.
export function todayInLima(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

// Both arguments are yyyy-mm-dd, so comparing them as text is comparing them as dates.
export function deadlineLabel(date: string, today: string): string {
  if (date < today) return `Vencido el ${formatDate(date)}`;
  if (date === today) return "Vence hoy";
  return `Vence el ${formatDate(date)}`;
}
