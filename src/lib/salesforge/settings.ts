import { SALESFORGE_ROUTES } from "./forms";

/**
 * The one settings reader for Salesforge. This site has no admin area or settings store,
 * so every value comes from env vars (no settings page). Never log these values.
 */
export interface ListenerSettings { url?: string; secret?: string; token?: string }
export interface SalesforgeSettings {
  default: ListenerSettings;
  routes: Record<string, ListenerSettings>;
  defaultCountryCode?: string;
}

type Env = Record<string, string | undefined>;
const val = (env: Env, k: string) => (env[k] ?? "").trim() || undefined;

export function getSalesforgeSettings(env: Env = process.env, routes: string[] = SALESFORGE_ROUTES): SalesforgeSettings {
  const listener = (suffix: string): ListenerSettings => ({
    url: val(env, `SALESFORGE_INBOUND_URL${suffix}`),
    secret: val(env, `SALESFORGE_INBOUND_SECRET${suffix}`),
    token: val(env, `SALESFORGE_INBOUND_TOKEN${suffix}`),
  });
  return {
    default: listener(""),
    routes: Object.fromEntries(routes.map((r) => [r, listener(`_${r}`)])),
    defaultCountryCode: val(env, "SALESFORGE_DEFAULT_COUNTRY_CODE"),
  };
}
