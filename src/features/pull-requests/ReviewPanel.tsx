import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { errorKind, errorMessage } from "@/shared/errors/commandError";
import type { Verdict } from "./reviewService";

const labels: Record<Verdict, string> = {
  comment: "Comment",
  requestChanges: "Request changes",
  approve: "Approve",
};

interface Props {
  provider: "github" | "gitlab" | "gitlabServer";
  onSubmit: (verdict: Verdict, body: string) => Promise<void>;
  onClose: () => void;
}

/** A verdict is published only after it is chosen and then confirmed. */
export function ReviewPanel({ provider, onSubmit, onClose }: Props) {
  const [body, setBody] = useState("");
  const [chosen, setChosen] = useState<Verdict | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const destination = provider === "github" ? "GitHub" : "GitLab";
  // GitLab's API offers no "request changes".
  const verdicts: Verdict[] =
    provider === "github"
      ? ["comment", "requestChanges", "approve"]
      : ["comment", "approve"];

  async function confirm(verdict: Verdict) {
    setSending(true);
    setError(null);
    try {
      await onSubmit(verdict, body.trim());
      onClose();
    } catch (failure) {
      setError(failure);
      setSending(false);
      setChosen(null);
    }
  }

  return (
    <Card className="gap-2 p-3">
      <textarea
        autoFocus
        aria-label="Review summary"
        rows={3}
        className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring"
        placeholder="Summary of your review (optional when approving)"
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      {error != null && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage(error)}
          {errorKind(error) === "rejected" &&
            " You cannot approve or request changes on your own pull request."}
          {errorKind(error) === "network" &&
            ` Check ${destination} before sending again.`}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" disabled={sending} onClick={chosen ? () => setChosen(null) : onClose}>
          {chosen ? "Back" : "Cancel"}
        </Button>
        {chosen ? (
          <Button type="button" size="sm" disabled={sending} onClick={() => void confirm(chosen)}>
            {sending
              ? "Sending…"
              : `Confirm "${labels[chosen]}" on ${destination}`}
          </Button>
        ) : (
          verdicts.map((verdict) => (
            <Button
              key={verdict}
              type="button"
              size="sm"
              variant={verdict === "approve" ? "default" : "outline"}
              disabled={verdict !== "approve" && body.trim() === ""}
              onClick={() => setChosen(verdict)}
            >
              {labels[verdict]}
            </Button>
          ))
        )}
      </div>
    </Card>
  );
}
