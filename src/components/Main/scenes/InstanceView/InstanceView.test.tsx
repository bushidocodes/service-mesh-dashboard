import { waitFor } from "@testing-library/react";
import createTestStore from "json/createTestStore";
import { setFabricMicroservices } from "store/states/fabric";
import type { Service } from "types";
import { renderWithIntl, withIntl } from "utils/i18nTesting";
import InstanceView from "./InstanceView";

// Selecting an instance also starts metrics polling. This test only cares
// about dashboard loading, so keep the interval and fetch from running.
vi.mock("services/instance/metrics", () => ({
  startPollingInstanceMetrics: () => () => undefined,
  stopPollingInstanceMetrics: () => () => undefined
}));

vi.mock("components/LazyLoader", () => ({
  LazyLoader: () =>
    function MockRuntimeRouter() {
      return null;
    }
}));

const instanceID = "inst-1";
const serviceSlug = "svc-v1";

describe("InstanceView dashboard loading", () => {
  test("loads JSON dashboards when runtime arrives after the instance was selected", async () => {
    const store = createTestStore();
    const { rerender } = renderWithIntl(
      <InstanceView
        instanceID={instanceID}
        runtime=""
        serviceSlug={serviceSlug}
      />,
      store
    );

    await waitFor(() => {
      expect(store.getState().fabric.selectedInstanceID).toBe(instanceID);
    });
    expect(store.getState().fabric.selectedServiceSlug).toBe(serviceSlug);
    // Discovery has not reported a runtime yet, so selectInstance cannot
    // choose a dashboard JSON file.
    expect(store.getState().dashboards).toEqual({});

    rerender(
      withIntl(
        <InstanceView
          instanceID={instanceID}
          runtime="JVM"
          serviceSlug={serviceSlug}
        />,
        store
      )
    );

    await waitFor(() => {
      expect(store.getState().dashboards).toHaveProperty("http");
    });
  });

  test("loads JSON dashboards when the runtime is already known", async () => {
    const store = createTestStore();
    const service: Service = {
      authorized: true,
      capability: "Test",
      documentation: "https://example.com",
      maximum: 1,
      metered: true,
      minimum: 1,
      name: "Svc",
      owner: "Test",
      runtime: "GO",
      threaded: false,
      version: "1"
    };
    store.dispatch(setFabricMicroservices({ [serviceSlug]: service }));

    renderWithIntl(
      <InstanceView
        instanceID={instanceID}
        runtime="GO"
        serviceSlug={serviceSlug}
      />,
      store
    );

    await waitFor(() => {
      expect(store.getState().dashboards).toHaveProperty("go");
    });
  });
});
