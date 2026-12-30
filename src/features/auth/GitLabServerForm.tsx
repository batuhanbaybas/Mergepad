import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { Card } from "@/components/ui/atoms/card";
import { Input } from "@/components/ui/atoms/input";
import { errorKind, errorMessage } from "@/shared/errors/commandError";
import {
  serverKey,
  serverService,
  useGitLabServer,
  type GitLabServer,
  type ServerService,
} from "./gitlabServer";

interface Props {
  /** Called after the address changes, so its data can be dropped. */
  onChange: () => void;
  service?: ServerService;
}

/** Adds or removes the company's own GitLab. */
export function GitLabServerForm({ onChange, service = serverService }: Props) {
  const client = useQueryClient();
  const server = useGitLabServer(service);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [clientId, setClientId] = useState("");
  const save = useMutation({
    mutationFn: (next: GitLabServer | null) => service.save(next),
    onSuccess: async () => {
      setOpen(false);
      setUrl("");
      setClientId("");
      client.removeQueries({ queryKey: ["auth", "gitlabServer"] });
      client.removeQueries({ queryKey: ["account", "gitlabServer"] });
      onChange();
      await client.invalidateQueries({ queryKey: serverKey });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate({ url, clientId });
  }

  const failure = save.error && (
    <p role="alert" className="text-sm text-destructive">
      {errorKind(save.error) === "invalidConfig"
        ? "Check the address (https) and the Application ID, not the secret."
        : errorMessage(save.error)}
    </p>
  );

  if (server.data) {
    return (
      <Card className="gap-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Building2 className="size-4 text-muted-foreground" />
          <span className="min-w-0 flex-1 text-sm break-all">
            Company GitLab: {server.data.url}
          </span>
          {open ? (
            <span className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={save.isPending}
                onClick={() => save.mutate(null)}
              >
                Confirm removal
              </Button>
            </span>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(true)}
            >
              Remove
            </Button>
          )}
        </div>
        {open && (
          <p className="text-xs text-muted-foreground">
            This signs you out of it and clears its repositories and
            notifications from the app.
          </p>
        )}
        {failure}
      </Card>
    );
  }

  if (!open) {
    return (
      <Card className="gap-3 border-dashed border-blue-500/60 bg-blue-500/5 px-4 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-10 shrink-0 place-content-center rounded-lg bg-blue-600 text-white">
            <Building2 className="size-5" />
          </span>
          <div className="min-w-32 flex-1">
            <h2 className="text-sm font-semibold">Company GitLab</h2>
            <p className="text-xs text-muted-foreground">
              Connect your company's own GitLab server.
            </p>
          </div>
          <Button type="button" onClick={() => setOpen(true)}>
            <Plus />
            Add your company's GitLab
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="px-4 py-4">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <p className="text-sm text-muted-foreground">
          On your company's GitLab, add an application with “Confidential” off,
          “Device authorization grant” on and only the “api” scope, then enter
          it here.
        </p>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Server address
          <Input
            required
            placeholder="gitlab.company.com"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Application ID
          <Input
            required
            autoComplete="off"
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
          />
        </label>
        {failure}
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={save.isPending}>
            Save
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
