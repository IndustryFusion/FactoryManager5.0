//
// Copyright (c) 2026 IndustryFusion Foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

//
// Single source of truth for Alerta alerts.
//
// The bell in the navbar used to own this state privately. The dashboard's
// "Today's Notifications" card now shows the same alerts, and having it fetch
// independently would mean two 30s pollers hitting /alerts — double
// the load, and two copies of the data that can drift out of sync, so the badge
// count and the dashboard list could disagree. One provider, one interval.
//
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode,
} from "react";
import axios from "axios";
import api from "@/utility/jwt";
import { useTranslation } from "next-i18next";
import { getAlerts } from "@/components/alert/alert-service";
import { Asset } from "@/types/asset-types";
import type { Alerts as Alert } from "@/components/alert/alert-details";
import { notifyError } from "@/utility/global-toast";
import { logHandledError } from "@/utility/log";
import { flatValue } from "@/utility/ngsi-links";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL;
const POLL_MS = 30_000;

// Canonical alert shape lives with the component that consumes it most heavily,
// so the bell, the dashboard card and the details dialog all agree on one type.
export type { Alerts as Alert } from "@/components/alert/alert-details";

interface AlertsContextValue {
  alerts: Alert[];
  assetData: any[];
  alertsCount: number;
  loading: boolean;
  error: unknown | null;
  refresh: () => Promise<void>;
}

const AlertsContext = createContext<AlertsContextValue | null>(null);

/** Whether an alert's resource is an asset (an NGSI-LD urn), not a platform service. */
export const isAssetId = (resource: unknown): resource is string =>
  typeof resource === "string" && /^urn:/i.test(resource);

const mapBackendDataToAssetState = (backendData: Asset) => {
  const modifiedObject: any = {};
  Object.keys(backendData).forEach((key) => {
    if (key.includes("/")) {
      const newKey = key.split("/").pop() || "";
      modifiedObject[newKey] =
        flatValue(backendData[key]);
    } else {
      modifiedObject[key] = backendData[key];
    }
  });
  return modifiedObject;
};

export const AlertsProvider = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation(["toast"]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [assetData, setAssetData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown | null>(null);
  // Avoids a "toast storm": when the backend is down every poll would otherwise
  // raise the same notification every 30 seconds.
  const reportedRef = useRef(false);
  // Read through a ref so that refresh, and with it the polling effect, stays
  // the same across renders. On a page without the "toast" translations
  // react-i18next returns a new t on every render; with t as a dependency each
  // render restarted the poll and refreshed at once, which set state and
  // rendered again: /alerts was requested in a tight loop.
  const tRef = useRef(t);
  tRef.current = t;

  const fetchAssetData = useCallback(async (assetId: string) => {
    try {
      const response = await api.get(API_URL + `/asset/get-asset-by-id/${assetId}`, {
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        withCredentials: true,
      });
      return mapBackendDataToAssetState(response.data);
    } catch (err) {
      logHandledError("Error fetching asset data", err);
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const alertResponse = await getAlerts();
      const nextAlerts: Alert[] = alertResponse?.alerts ?? [];
      setAlerts(nextAlerts);
      // Only machine alerts name an asset (an urn: id). Platform alerts, which
      // the PDT's own services raise, name a service ("mqtt-bridge") that is no
      // asset, so it is not looked up. Each asset is looked up once per poll.
      const assetIds = Array.from(new Set(nextAlerts.map((a) => a.resource).filter(isAssetId)));
      const found = await Promise.all(assetIds.map((id) => fetchAssetData(id)));
      setAssetData(found.filter((asset) => asset !== null));
      setError(null);
      reportedRef.current = false;
    } catch (err) {
      setError(err);
      logHandledError("Error loading alerts", err);
      if (!reportedRef.current) {
        reportedRef.current = true;
        notifyError(tRef.current("toast:error"), err, tRef.current("toast:load_alert_data_failed"));
      }
    } finally {
      setLoading(false);
    }
  }, [fetchAssetData]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, POLL_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  const value = useMemo<AlertsContextValue>(
    () => ({
      alerts, assetData,
      alertsCount: alerts.length,
      loading, error, refresh,
    }),
    [alerts, assetData, loading, error, refresh],
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
};

export const useAlerts = (): AlertsContextValue => {
  const ctx = useContext(AlertsContext);
  if (!ctx) throw new Error("useAlerts must be used within an AlertsProvider");
  return ctx;
};

/** Alerts whose lastReceiveTime falls on the current calendar day, newest first. */
export const useTodaysAlerts = (): Alert[] => {
  const { alerts } = useAlerts();
  return useMemo(() => {
    const now = new Date();
    return alerts
      .filter((a) => {
        const d = new Date(a.lastReceiveTime);
        return (
          !isNaN(d.getTime()) &&
          d.getDate() === now.getDate() &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .sort(
        (a, b) =>
          new Date(b.lastReceiveTime).getTime() - new Date(a.lastReceiveTime).getTime(),
      );
  }, [alerts]);
};
