import { LazyLoader } from "components/LazyLoader";
import { Loading } from "components/Loading";
import { Suspense, useEffect } from "react";
import { loadDashboardsFromJSON } from "services/dashboards";
import { selectInstance } from "services/fabricMicroservices";
import { useAppDispatch, useAppSelector } from "store/hooks";

interface InstanceViewProps {
  instanceID: string;
  runtime: string;
  serviceName?: string;
  serviceVersion?: string;
  serviceSlug?: string;
}

const DefaultRouter = LazyLoader({
  loader: () => import("./scenes/DefaultInstanceView")
});

const GoRouter = LazyLoader({
  loader: () => import("./scenes/GoInstanceView")
});

const JVMRouter = LazyLoader({
  loader: () => import("./scenes/JVMInstanceView")
});

/**
 * InstanceView directs to the runtime-specific router and selects the instance
 * from the URL when it is not already selected.
 *
 * A refresh or pasted instance URL runs that selection before discovery has
 * reported a runtime, so selectInstance cannot load dashboard JSON. Load it
 * once `runtime` is known, even if the selected ids already match the URL.
 * @export
 * @param {Object} props - see propTypes
 * @returns JSX.Element
 */
function InstanceView({ instanceID, runtime, serviceSlug }: InstanceViewProps) {
  const dispatch = useAppDispatch();
  const selectedInstanceID = useAppSelector(
    (state) => state.fabric.selectedInstanceID
  );
  const selectedServiceSlug = useAppSelector(
    (state) => state.fabric.selectedServiceSlug
  );

  useEffect(() => {
    if (
      serviceSlug &&
      instanceID &&
      (serviceSlug !== selectedServiceSlug || instanceID !== selectedInstanceID)
    ) {
      dispatch(selectInstance({ instanceID, serviceSlug }));
    }
    if (runtime) {
      dispatch(loadDashboardsFromJSON(runtime));
    }
  }, [
    dispatch,
    instanceID,
    runtime,
    serviceSlug,
    selectedInstanceID,
    selectedServiceSlug
  ]);

  let RuntimeRouter;
  switch (runtime) {
    case "JVM":
      RuntimeRouter = JVMRouter;
      break;
    case "GO":
      RuntimeRouter = GoRouter;
      break;
    default:
      RuntimeRouter = DefaultRouter;
  }

  return (
    <Suspense fallback={<Loading />}>
      <RuntimeRouter />
    </Suspense>
  );
}

export default InstanceView;
