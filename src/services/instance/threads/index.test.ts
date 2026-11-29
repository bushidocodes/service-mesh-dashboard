import createTestStore from "json/createTestStore";
import { setThreadsError } from "store/states/instance";
import { fetchThreadsSuccess } from "store/states/threadsTable";
import { fetchInstanceThreads } from "./apis";
import { fetchAndStoreInstanceThreads } from "./index";

vi.mock("./apis", () => ({
  fetchInstanceThreads: vi.fn()
}));

vi.mock("../../notification", () => ({
  reportError: vi.fn(),
  default: vi.fn()
}));

function seedPreviousInstance(store: ReturnType<typeof createTestStore>) {
  store.dispatch(
    fetchThreadsSuccess({
      threads: {
        "1": { thread: "stale", state: "RUNNABLE" }
      }
    })
  );
  store.dispatch(setThreadsError({ message: "previous" }));
}

describe("fetchAndStoreInstanceThreads", () => {
  test("clears the previous instance before requesting the next one", async () => {
    const store = createTestStore();
    seedPreviousInstance(store);

    vi.mocked(fetchInstanceThreads).mockImplementation(() => {
      expect(store.getState().threadsTable).toEqual([]);
      expect(store.getState().instance.threadsError).toEqual({});
      return Promise.resolve({
        threads: {
          "7": { thread: "worker", state: "RUNNABLE" }
        }
      });
    });

    await store.dispatch(fetchAndStoreInstanceThreads("/threads/next"));

    expect(store.getState().threadsTable).toEqual([
      expect.objectContaining({ id: 7, name: "worker", state: "RUNNABLE" })
    ]);
  });

  test("keeps the table empty when the next fetch fails", async () => {
    const store = createTestStore();
    seedPreviousInstance(store);
    vi.mocked(fetchInstanceThreads).mockRejectedValue(
      "Request failed with status 500"
    );

    await store.dispatch(fetchAndStoreInstanceThreads("/threads/next"));

    expect(store.getState().threadsTable).toEqual([]);
    expect(store.getState().instance.threadsError).toBe(
      "Request failed with status 500"
    );
  });
});
