import { settingsApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";

export const defaultAppSettings = {
  businessName: "My business",
  contactEmail: "",
  phone: "",
  address: "",
  telegram: "",
  whatsapp: "",
  facebook: "",
  defaultLowStockThreshold: 5,
  maintenanceMode: false,
  maintenanceMessage: "",
};

export function useSettings(notify) {
  const settings = useResource(settingsApi.get);
  const { setData } = settings;

  async function save(input) {
    setData(await settingsApi.update(input));
    notify("Workspace settings saved");
  }

  return { ...settings, save };
}
