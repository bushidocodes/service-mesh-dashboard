import state from "../../json/mockReduxState";

import {
  getRoutesTable,
  getThreadCounts,
  getVisibleThreads
} from "./selectors";

describe("createSelector getVisibleThreads", () =>
  test("returns an array of thread objects matching state.settings.threadsFilter ", () => {
    expect(getVisibleThreads(state)).toEqual([
      {
        daemon: true,
        id: "2",
        name: "Test Runnable",
        priority: 8,
        stack: [
          "java.lang.Object.wait(Native Method)",
          "java.lang.ref.ReferenceQueue.remove(ReferenceQueue.java:143)",
          "java.lang.ref.ReferenceQueue.remove(ReferenceQueue.java:164)",
          "java.lang.ref.Finalizer$FinalizerThread.run(Finalizer.java:209)"
        ],
        state: "RUNNABLE"
      }
    ]);
  }));

describe("createSelector getThreadCounts", () =>
  test("returns an array of totals for each thread type ", () => {
    expect(getThreadCounts(state)).toEqual({
      active: 1,
      all: 6,
      idle: 2,
      stopped: 3
    });
  }));

describe("createSelector getRoutesTable", () => {
  test("reads root-route latency from route/GET/time.p50 and time.p99", () => {
    const series = (value: number) => ({ "1500416014314": value });
    const table = getRoutesTable({
      instance: {
        metrics: {
          // Finagle's root route has an empty path: `route/GET/...`.
          "route/GET/requests": series(10),
          "route/GET/status/2XX": series(8),
          "route/GET/time.p50": series(42),
          "route/GET/time.p99": series(99),
          // The doubled-slash keys are a different convention. Root latency
          // must not read them.
          "route//GET/time.p50": series(1),
          "route//GET/time.p99": series(2),
          "route/users/POST/requests": series(4),
          "route/users/POST/status/2XX": series(4),
          "route/users/POST/time.p50": series(3),
          "route/users/POST/time.p99": series(7)
        }
      }
    });

    expect(
      table.find((row) => row.route === "/" && row.verb === "GET")
    ).toMatchObject({
      requests: 10,
      latency50: 42,
      latency99: 99
    });
    expect(
      table.find((row) => row.route === "/users" && row.verb === "POST")
    ).toMatchObject({
      requests: 4,
      latency50: 3,
      latency99: 7
    });
  });
});
