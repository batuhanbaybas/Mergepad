import { useState } from "react";
import { Check, Copy, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import type { AuthService, DeviceCode } from "./authService";

interface Props {
  title: string;
  code: DeviceCode;
  service: AuthService;
  onCancel: () => void;
}

export function DeviceCodeSteps({ title, code, service, onCancel }: Props) {
  const [copied, setCopied] = useState<boolean | null>(null);

  async function copyAndOpen() {
    // Copy first: opening the browser takes focus away from the app.
    try {
      await service.copy(code.userCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    await service.open(code.verificationUri);
  }

  return (
    <div className="flex w-full flex-col gap-3 border-t pt-3">
      <output
        aria-label="Sign-in code"
        className="rounded-lg border border-dashed bg-muted py-3 text-center font-mono text-2xl tracking-widest select-all"
      >
        {code.userCode}
      </output>
      <Button type="button" onClick={() => void copyAndOpen()}>
        {copied ? <Check /> : <Copy />}
        Copy code and open {title}
      </Button>
      <ol className="list-inside list-decimal text-sm text-muted-foreground">
        <li>Press the button above.</li>
        <li>Paste the code on the {title} page.</li>
        <li>Approve access. This screen updates by itself.</li>
      </ol>
      {copied === false && (
        <p className="text-sm" aria-live="polite">
          Could not copy. Type the code on the page that opened.
        </p>
      )}
      <p className="text-xs break-all text-muted-foreground">
        {code.verificationUri}
      </p>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm" role="status">
          <LoaderCircle className="size-4 animate-spin" />
          {copied ? "Code copied. " : ""}Waiting for approval…
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
