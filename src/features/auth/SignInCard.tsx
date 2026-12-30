import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorKind, errorMessage } from "@/shared/errors/commandError";
import type { AuthService, Provider } from "./authService";
import { DeviceCodeSteps } from "./DeviceCodeSteps";
import { ProviderMark } from "./ProviderMark";
import { SetupHint } from "./SetupHint";
import { useSignIn } from "./useSignIn";

interface Props {
  provider: Provider;
  title: string;
  service: AuthService;
  onSignedIn: () => void;
}

export function SignInCard({ provider, title, service, onSignedIn }: Props) {
  const signIn = useSignIn(provider, service, onSignedIn);
  const unavailable = errorKind(signIn.error) === "notConfigured";

  return (
    <Card className="gap-3 px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <ProviderMark provider={provider} />
        <div className="min-w-32 flex-1">
          <h2 className="truncate text-sm font-semibold" title={title}>
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">
            {signIn.code ? "Finish signing in below" : "Not connected"}
          </p>
        </div>
        {!signIn.code && (
          <Button
            type="button"
            disabled={signIn.starting}
            onClick={() => void signIn.start()}
          >
            {signIn.starting
              ? "Connecting…"
              : // A server's address is already the card's title.
                provider === "gitlabServer"
                ? "Sign in"
                : `Sign in with ${title}`}
          </Button>
        )}
      </div>
      {signIn.code && (
        <DeviceCodeSteps
          title={title}
          code={signIn.code}
          service={service}
          onCancel={signIn.cancel}
        />
      )}
      {unavailable && provider !== "gitlabServer" && (
        <div className="border-t pt-3">
          <SetupHint provider={provider} title={title} service={service} />
        </div>
      )}
      {signIn.error != null && !unavailable && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(signIn.error)}
        </p>
      )}
    </Card>
  );
}
