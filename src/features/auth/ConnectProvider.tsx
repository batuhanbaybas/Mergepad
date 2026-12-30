import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authService, type AuthService, type Provider } from "./authService";
import { SignInCard } from "./SignInCard";

interface Props {
  provider: Provider;
  title: string;
  service?: AuthService;
  onSignedIn?: () => void;
}

/** Sign-in card that records the new session when approval arrives. */
export function ConnectProvider(props: Props) {
  const { provider, title, onSignedIn, service = authService } = props;
  const client = useQueryClient();
  const signedIn = useCallback(() => {
    onSignedIn?.();
    // Someone else may have signed in.
    client.removeQueries({ queryKey: ["account", provider] });
    client.setQueryData(["auth", provider], true);
  }, [client, provider, onSignedIn]);

  return (
    <SignInCard
      provider={provider}
      title={title}
      service={service}
      onSignedIn={signedIn}
    />
  );
}
