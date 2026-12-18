import { installContentBridgeAndTrackers } from "./content-tracker";

if (typeof window !== "undefined" && typeof document !== "undefined") {
  installContentBridgeAndTrackers(window);
}
