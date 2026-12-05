import type { KeyValueStoragePort, SupportedLocale } from "@seorilabs/product-core";

export type Hydrate = (storage: KeyValueStoragePort) => Promise<void>;

export interface TankRuntime {
  ready: boolean;
  storage: KeyValueStoragePort;
  consent: { canRequestAds: boolean; isPrivacyOptionsRequired: boolean };
  openPrivacyOptions: () => Promise<unknown>;
}

export type DeviceLocale = () => SupportedLocale;
