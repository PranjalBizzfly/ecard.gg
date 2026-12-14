import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False in the prerendered HTML and during hydration, true afterwards. Gate anything that reads the clock or browser. */
export const useIsClient = () => useSyncExternalStore(noop, () => true, () => false);
