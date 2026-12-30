import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/atoms/skeleton";
import { errorMessage } from "@/shared/errors/commandError";
import { authService, type AuthService, type Provider } from "./authService";
import { ConnectProvider } from "./ConnectProvider";
import { SignOutBar } from "./SignOutBar";
import { useAuthStatus } from "./useAuthStatus";

interface Props {
  provider: Provider;
  title: string;
  /** Called after the session changes, so cached account data can be dropped. */
  onSessionChange: () => void;
  onSignOut?: () => void;
  children: ReactNode;
  service?: AuthService;
}

export function AuthGate(props: Props) {
  const { provider, title, onSessionChange, children } = props;
  const service = props.service ?? authService;
  const client = useQueryClient();
  const queryKey = ["auth", provider];
  const status = useAuthStatus(provider, service);
  const account = useQuery({
    queryKey: ["account", provider],
    queryFn: () => service.account(provider),
    enabled: status.data === true,
  });
  const signOut = useMutation({
    mutationFn: () => service.signOut(provider),
    onSuccess: () => {
      props.onSignOut?.();
      onSessionChange();
      client.removeQueries({ queryKey: ["account", provider] });
      client.setQueryData(queryKey, false);
    },
  });

  if (status.isPending) return <Skeleton className="h-40 w-full" />;
  if (!status.data) {
    return (
      <>
        {status.error && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {errorMessage(status.error)}
          </p>
        )}
        <ConnectProvider
          provider={provider}
          title={title}
          service={service}
          onSignedIn={onSessionChange}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SignOutBar
        provider={provider}
        title={title}
        account={account.data}
        pending={signOut.isPending}
        error={signOut.error}
        onSignOut={() => signOut.mutate()}
      />
      {children}
    </div>
  );
}
