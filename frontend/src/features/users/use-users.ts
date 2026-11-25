"use client";

import { useQuery } from "@tanstack/react-query";
import { listUsers, userKeys } from "./services/users.api";

// The backend only filters by email (`search`) and cannot filter by role, so
// the page loads the whole team once (a CRM team is small) and filters, searches
// and counts in the browser. 100 is the backend's maximum page size.
const ALL_USERS_PARAMS = { size: 100 } as const;

export function useUsers() {
  return useQuery({
    queryKey: userKeys.list(ALL_USERS_PARAMS),
    queryFn: () => listUsers(ALL_USERS_PARAMS),
  });
}
