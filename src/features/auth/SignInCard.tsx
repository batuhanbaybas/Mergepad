import { GitBranch } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorKind, errorMessage } from "@/shared/errors/commandError";
import type { AuthService, Provider } from "./authService";
import { DeviceCodeSteps } from "./DeviceCodeSteps";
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
    <Card className="items-center gap-4 px-6 py-8 text-center">
      <span className="rounded-full bg-muted p-3">
        <GitBranch className="size-6" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {signIn.code ? (
        <DeviceCodeSteps
          title={title}
          code={signIn.code}
          service={service}
          onCancel={signIn.cancel}
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            See your repositories and follow their reviews.
          </p>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={signIn.starting}
            onClick={() => void signIn.start()}
          >
            {signIn.starting ? "Connecting…" : `Sign in with ${title}`}
          </Button>
        </>
      )}
      {signIn.error != null && (
        <div role="alert" className="text-sm">
          <p className="text-destructive">
            {unavailable
              ? `${title} sign-in is not available yet.`
              : errorMessage(signIn.error)}
          </p>
          {unavailable && (
            <p className="text-xs text-muted-foreground">
              {errorMessage(signIn.error)}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
