import { useQuery } from "@tanstack/react-query";
import { authService, type AuthService, type Provider } from "./authService";

export function useAuthStatus(
  provider: Provider,
  service: AuthService = authService,
) {
  return useQuery({
    queryKey: ["auth", provider],
    queryFn: () => service.isSignedIn(provider),
    // The desktop process drops a session it can no longer renew.
    refetchInterval: 10_000,
  });
}
