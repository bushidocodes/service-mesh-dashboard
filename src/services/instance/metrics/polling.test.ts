import createTestStore from "json/createTestStore";
import { toast } from "react-toastify";
import { setIsPollingInstanceMetrics } from "store/states/instance";
import {
  changeInstanceMetricsPollingInterval,
  fetchMetricsFailure
} from "./index";

function clearMetricsTimer() {
  if (window.refreshInstanceMetricsPollingInterval != null) {
    clearInterval(window.refreshInstanceMetricsPollingInterval);
    window.refreshInstanceMetricsPollingInterval = null;
  }
}

function toastAutoClose() {
  return vi.mocked(toast.error).mock.calls.map((call) => call[1]?.autoClose);
}

describe("changeInstanceMetricsPollingInterval", () => {
  afterEach(() => {
    clearMetricsTimer();
  });

  test("updates the interval without resuming when polling is paused", () => {
    const store = createTestStore();
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(false);

    store.dispatch(changeInstanceMetricsPollingInterval(30000));

    expect(store.getState().instance.instanceMetricsPollingInterval).toBe(
      30000
    );
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(false);
    expect(window.refreshInstanceMetricsPollingInterval).toBeFalsy();
  });

  test("keeps polling and applies the new interval when polling is active", () => {
    const store = createTestStore();
    store.dispatch(setIsPollingInstanceMetrics(true));

    store.dispatch(changeInstanceMetricsPollingInterval(15000));

    expect(store.getState().instance.instanceMetricsPollingInterval).toBe(
      15000
    );
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(true);
    expect(window.refreshInstanceMetricsPollingInterval).toBeTruthy();
  });
});

describe("fetchMetricsFailure", () => {
  beforeEach(() => {
    vi.spyOn(toast, "error").mockImplementation(() => "toast");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearMetricsTimer();
  });

  test("warns on the first two failures and disables polling on the third", () => {
    const store = createTestStore();
    store.dispatch(setIsPollingInstanceMetrics(true));

    store.dispatch(fetchMetricsFailure(new Error("attempt 1")));
    expect(store.getState().instance.metricsPollingFailures).toBe(1);
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(true);

    store.dispatch(fetchMetricsFailure(new Error("attempt 2")));
    expect(store.getState().instance.metricsPollingFailures).toBe(2);
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(true);

    store.dispatch(fetchMetricsFailure(new Error("attempt 3")));
    expect(store.getState().instance.metricsPollingFailures).toBe(0);
    expect(store.getState().instance.isPollingInstanceMetrics).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(3);
    // Warning toasts auto-close. The "after three attempts" toast stays up.
    expect(toastAutoClose()).toEqual([5000, 5000, false]);
  });
});
