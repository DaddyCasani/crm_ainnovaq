export const CUSTOMER_TABS = ["servicios", "timeline", "historial"] as const;
export type CustomerTab = (typeof CUSTOMER_TABS)[number];

/** `?tab=` from the URL; anything unknown opens the first tab instead of an empty one. */
export function parseCustomerTab(value: string | null): CustomerTab {
  return CUSTOMER_TABS.find((tab) => tab === value) ?? "servicios";
}

/** `?service=` from the URL: a positive integer id, or null. */
export function parseServiceParam(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
}
