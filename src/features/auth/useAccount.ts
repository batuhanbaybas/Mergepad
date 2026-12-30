import { useQuery } from "@tanstack/react-query";
import { authService, type Provider } from "./authService";

/** Who is signed in to a provider; shares the sign-in card's cache. */
export function useAccount(provider: Provider | undefined) {
  return useQuery({
    queryKey: ["account", provider],
    queryFn: () => authService.account(provider!),
    enabled: provider !== undefined,
  }).data;
}
