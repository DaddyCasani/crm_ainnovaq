import { hashKey, partialMatchKey } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { customerKeys } from "@/features/customers/services/customers.api";
import { serviceKeys } from "@/features/services/services/services.api";

// The rule these keys follow: the key holds every parameter that changes the response, so two
// screens asking for different things never share (and overwrite) one cache entry.
describe("customerKeys.list", () => {
  it("keeps lists with a different filter or page size apart", () => {
    const all = hashKey(customerKeys.list());
    const onlyActive = hashKey(customerKeys.list({ active: true }));
    const inactive = hashKey(customerKeys.list({ active: false }));
    const big = hashKey(customerKeys.list({ size: 100 }));

    expect(new Set([all, onlyActive, inactive, big]).size).toBe(4);
  });

  it("is still a prefix of every list, so invalidating list() refreshes them all", () => {
    const prefix = customerKeys.list();
    expect(partialMatchKey(customerKeys.list({ active: true }), prefix)).toBe(true);
    expect(partialMatchKey(customerKeys.list({ size: 100 }), prefix)).toBe(true);
  });

  it("does not mix lists with the counts of the dashboard", () => {
    expect(partialMatchKey(customerKeys.count({ active: true }), customerKeys.list())).toBe(false);
    // ...but a mutation invalidating everything customers-related reaches the counts too.
    expect(partialMatchKey(customerKeys.count({ active: true }), customerKeys.all)).toBe(true);
  });
});

// The mutations rely on these prefixes (e.g. deactivating a customer invalidates count()), so a
// refactor of the key shapes must not silently break them.
describe("what each mutation's invalidation reaches", () => {
  it("customerKeys.count() reaches every count, whatever its filter", () => {
    expect(partialMatchKey(customerKeys.count({ active: true }), customerKeys.count())).toBe(true);
    expect(partialMatchKey(customerKeys.count({ active: false }), customerKeys.count())).toBe(true);
  });

  it("customerKeys.list() does NOT reach the counts (they need their own invalidation)", () => {
    expect(partialMatchKey(customerKeys.count({ active: true }), customerKeys.list())).toBe(false);
  });

  it("alertKeys.all reaches the three alert sources; alertKeys.customers() only its own", () => {
    expect(partialMatchKey(alertKeys.services(), alertKeys.all)).toBe(true);
    expect(partialMatchKey(alertKeys.dispatches(), alertKeys.all)).toBe(true);
    expect(partialMatchKey(alertKeys.customers(), alertKeys.all)).toBe(true);
    expect(partialMatchKey(alertKeys.services(), alertKeys.customers())).toBe(false);
  });

  it("serviceKeys.all does NOT reach the alerts (their service copy needs its own invalidation)", () => {
    expect(partialMatchKey(alertKeys.services(), serviceKeys.all)).toBe(false);
  });
});

describe("serviceKeys.list", () => {
  it("keeps the filtered view apart from the same filter with another page size", () => {
    const view = hashKey(serviceKeys.list({ status: "READY_FOR_DELIVERY" }));
    const unassigned = hashKey(serviceKeys.list({ status: "READY_FOR_DELIVERY", size: 100 }));
    expect(view).not.toBe(unassigned);
  });

  it("shares the entry when the request really is the same", () => {
    expect(hashKey(serviceKeys.list({ customerId: 1, size: 100 }))).toBe(
      hashKey(serviceKeys.list({ size: 100, customerId: 1 }))
    );
  });

  it("is refreshed by invalidating all services, counts included", () => {
    expect(partialMatchKey(serviceKeys.count("IN_PROGRESS"), serviceKeys.all)).toBe(true);
    expect(partialMatchKey(serviceKeys.list({ status: "DELIVERED" }), serviceKeys.all)).toBe(true);
  });
});
