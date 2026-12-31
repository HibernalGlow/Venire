import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloDownloadColorScheme } from "./ptilo_download_models";

export function useDownloadScheme(): () => PtiloDownloadColorScheme {
  const theme = useVenireExpressiveTheme();
  return () => {
    const c = theme().colors;
    return { ...c, errorContainer: c.error, onErrorContainer: c.onError };
  };
}
