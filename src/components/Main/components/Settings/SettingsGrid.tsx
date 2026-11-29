import Button from "components/Button";
import ConfirmationModal from "components/ConfirmationModal";
import ErrorBoundary from "components/ErrorBoundary";
import LayoutSection from "components/LayoutSection";
import Readout from "components/Main/components/Readout";
import { Fragment, useCallback, useState } from "react";
import { useIntl } from "react-intl";
import {
  changeFabricMicroservicesPollingInterval,
  startPollingFabricMicroservices,
  stopPollingFabricMicroservices
} from "services/fabricMicroservices";
import {
  changeInstanceMetricsPollingInterval,
  startPollingInstanceMetrics,
  stopPollingInstanceMetrics
} from "services/instance/metrics";
import { useAppDispatch, useAppSelector } from "store/hooks";
import { clearMetrics } from "store/states/instance";
import PollingSettings from "./components/PollingSettings";

/**
 * Settings Page containing controls for things like polling rate, local storage, etc.
 */
function SettingsGrid() {
  const intl = useIntl();
  const dispatch = useAppDispatch();
  const [isClearCacheModalOpen, setIsClearCacheModalOpen] = useState(false);

  const fabricServer = useAppSelector((state) => state.settings.fabricServer);
  const fabricPollingInterval = useAppSelector(
    (state) => state.fabric.fabricPollingInterval
  );
  const isPollingFabric = useAppSelector(
    (state) => state.fabric.isPollingFabric
  );
  const selectedInstanceID = useAppSelector(
    (state) => state.fabric.selectedInstanceID
  );
  const instanceMetricsPollingInterval = useAppSelector(
    (state) => state.instance.instanceMetricsPollingInterval
  );
  const isPollingInstanceMetrics = useAppSelector(
    (state) => state.instance.isPollingInstanceMetrics
  );
  const metricsSampleCount = useAppSelector(
    (state) => state.instance.metrics.timestamps?.length ?? 0
  );

  const clearCacheClickAction = () => {
    setIsClearCacheModalOpen(true);
  };

  // PollingSettings debounces this and cancels the pending update whenever the
  // function identity changes. An inline arrow is a new function every render,
  // and this grid re-renders on each metrics sample, so the slider change was
  // dropped before Redux stored it.
  const changeFabricPollingInterval = useCallback(
    (interval: number) => {
      dispatch(changeFabricMicroservicesPollingInterval(interval));
    },
    [dispatch]
  );
  const changeInstancePollingInterval = useCallback(
    (interval: number) => {
      dispatch(changeInstanceMetricsPollingInterval(interval));
    },
    [dispatch]
  );

  const button = (
    <Button
      clickAction={clearCacheClickAction}
      glyph="Close"
      label={intl.formatMessage({
        id: "settingsGrid.clearCache",
        defaultMessage: "Clear Cache",
        description: "Metrics cache readout button label"
      })}
      tabIndex={0}
    />
  );

  return (
    <Fragment>
      <ConfirmationModal
        isOpen={isClearCacheModalOpen}
        onCancel={() => setIsClearCacheModalOpen(false)}
        onConfirm={() => {
          dispatch(clearMetrics());
          setIsClearCacheModalOpen(false);
        }}
        question={intl.formatMessage({
          id: "settingsGrid.modal.question",
          defaultMessage:
            "Are you sure that you want to clear the cached metrics data?",
          description: "Modal prompt"
        })}
        secondary={intl.formatMessage({
          id: "settingsGrid.modal.secondary",
          defaultMessage: "This action cannot be undone.",
          description: "Modal prompt warning"
        })}
      />
      <ErrorBoundary>
        {fabricServer && (
          <PollingSettings
            changePollingInterval={changeFabricPollingInterval}
            stopPolling={() => dispatch(stopPollingFabricMicroservices())}
            startPolling={() => dispatch(startPollingFabricMicroservices())}
            interval={fabricPollingInterval}
            isPolling={isPollingFabric}
            glyph="Fabric"
            title={intl.formatMessage({
              id: "settingsGrid.fabricPolling",
              defaultMessage: "Fabric Polling",
              description: "Polling settings section title"
            })}
          />
        )}
        <PollingSettings
          changePollingInterval={changeInstancePollingInterval}
          stopPolling={() => dispatch(stopPollingInstanceMetrics())}
          startPolling={() => dispatch(startPollingInstanceMetrics())}
          interval={instanceMetricsPollingInterval}
          isPolling={isPollingInstanceMetrics}
          isDisabled={!selectedInstanceID}
          glyph="ServiceInstance"
          title={
            fabricServer
              ? intl.formatMessage({
                  id: "settingsGrid.instancePolling",
                  defaultMessage: "Instance Polling",
                  description: "Polling settings section title"
                })
              : intl.formatMessage({
                  id: "settingsGrid.polling",
                  defaultMessage: "Polling",
                  description: "Polling settings section title"
                })
          }
          tooltipContent={intl.formatMessage({
            id: "settingsGrid.tooltip",
            defaultMessage: "Select an instance to turn on polling",
            description: "Polling settings section title"
          })}
        />
        <LayoutSection
          icon={"Tape"}
          title={intl.formatMessage({
            id: "settingsGrid.metricsCache",
            defaultMessage: "Metrics Cache",
            description: "Metrics cache readout title"
          })}
          flex
        >
          <Readout
            cacheCard={true}
            readoutItems={[
              {
                title: intl.formatMessage({
                  id: "settingsGrid.samples",
                  defaultMessage: "Samples",
                  description: "Metrics cache sample-count readout text"
                }),
                value: `${metricsSampleCount}`,
                children: button
              }
            ]}
          />
        </LayoutSection>
      </ErrorBoundary>
    </Fragment>
  );
}

export default SettingsGrid;
