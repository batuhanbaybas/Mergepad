import { KeyRound, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorKind, errorMessage } from "@/shared/errors/commandError";

interface Props {
  title: string;
  error: unknown;
  onRetry: () => void;
}

export function ConnectionState({ title, error, onRetry }: Props) {
  const needsSetup = errorKind(error) === "notConfigured";
  const Icon = needsSetup ? KeyRound : TriangleAlert;

  return (
    <Card role="alert" className="items-center gap-3 px-6 py-10 text-center">
      <span className="rounded-full bg-muted p-3">
        <Icon className="size-5 text-muted-foreground" />
      </span>
      <h2 className="font-semibold">
        {needsSetup ? `Connect ${title}` : `Could not load ${title}`}
      </h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {errorMessage(error)}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </Card>
  );
}
