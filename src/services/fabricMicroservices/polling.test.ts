import createTestStore from "json/createTestStore";
import { toast } from "react-toastify";
import { setIsPollingFabric } from "store/states/fabric";
import {
  changeFabricMicroservicesPollingInterval,
  fetchFabricMicroservicesFailure
} from "./fabricMicroservices";

function clearFabricTimer() {
  if (window.refreshFabricIntervalID != null) {
    clearInterval(window.refreshFabricIntervalID);
    window.refreshFabricIntervalID = null;
  }
}

function toastAutoClose() {
  return vi.mocked(toast.error).mock.calls.map((call) => call[1]?.autoClose);
}

describe("changeFabricMicroservicesPollingInterval", () => {
  afterEach(() => {
    clearFabricTimer();
  });

  test("updates the interval without resuming when polling is paused", () => {
    const store = createTestStore();
    expect(store.getState().fabric.isPollingFabric).toBe(false);

    store.dispatch(changeFabricMicroservicesPollingInterval(30000));

    expect(store.getState().fabric.fabricPollingInterval).toBe(30000);
    expect(store.getState().fabric.isPollingFabric).toBe(false);
    expect(window.refreshFabricIntervalID).toBeFalsy();
  });

  test("keeps polling and applies the new interval when polling is active", () => {
    const store = createTestStore();
    store.dispatch(setIsPollingFabric(true));

    store.dispatch(changeFabricMicroservicesPollingInterval(15000));

    expect(store.getState().fabric.fabricPollingInterval).toBe(15000);
    expect(store.getState().fabric.isPollingFabric).toBe(true);
    expect(window.refreshFabricIntervalID).toBeTruthy();
  });
});

describe("fetchFabricMicroservicesFailure", () => {
  beforeEach(() => {
    vi.spyOn(toast, "error").mockImplementation(() => "toast");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearFabricTimer();
  });

  test("warns on the first two failures and disables polling on the third", () => {
    const store = createTestStore();
    store.dispatch(setIsPollingFabric(true));

    store.dispatch(fetchFabricMicroservicesFailure(new Error("attempt 1")));
    expect(store.getState().fabric.servicesPollingFailures).toBe(1);
    expect(store.getState().fabric.isPollingFabric).toBe(true);

    store.dispatch(fetchFabricMicroservicesFailure(new Error("attempt 2")));
    expect(store.getState().fabric.servicesPollingFailures).toBe(2);
    expect(store.getState().fabric.isPollingFabric).toBe(true);

    store.dispatch(fetchFabricMicroservicesFailure(new Error("attempt 3")));
    expect(store.getState().fabric.servicesPollingFailures).toBe(0);
    expect(store.getState().fabric.isPollingFabric).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(3);
    // Warning toasts auto-close. The "after three attempts" toast stays up.
    expect(toastAutoClose()).toEqual([5000, 5000, false]);
  });
});
