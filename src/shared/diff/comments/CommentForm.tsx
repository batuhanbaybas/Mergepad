import { useState } from "react";
import { Button } from "@/components/ui/atoms/button";
import { errorKind, errorMessage } from "@/shared/errors/commandError";

interface Props {
  destination: string;
  text: string;
  onChange: (text: string) => void;
  onCancel: () => void;
  onSubmit: () => Promise<void>;
  submitLabel?: string;
  placeholder?: string;
}

export function CommentForm(props: Props) {
  const { destination, text, onChange, onCancel, onSubmit } = props;
  const submitLabel = props.submitLabel ?? `Post comment to ${destination}`;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const ready = text.trim() !== "" && !sending;

  async function submit() {
    if (!ready) return;
    setSending(true);
    setError(null);
    try {
      await onSubmit();
    } catch (failure) {
      setError(failure);
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        autoFocus
        aria-label="Comment"
        rows={3}
        className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-sans text-sm outline-none focus-visible:border-ring"
        placeholder={props.placeholder ?? "Leave a comment on this line…"}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            void submit();
          }
          // Escape never throws away what was typed.
          if (event.key === "Escape" && text.trim() === "") onCancel();
        }}
      />
      {error != null && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage(error)}
          {errorKind(error) === "network" &&
            ` Check ${destination} before sending again: it may have arrived.`}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-xs text-muted-foreground">
          ⌘↵ to send · Markdown supported
        </span>
        <Button type="button" variant="ghost" size="sm" disabled={sending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" size="sm" disabled={!ready} onClick={() => void submit()}>
          {sending ? "Posting…" : submitLabel}
        </Button>
      </div>
    </div>
  );
}
