import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import type { AuthService, Provider } from "./authService";

// The company server is entered in the app, so it has nothing to set up here.
const guides = {
  github: {
    url: "https://github.com/settings/applications/new",
    variable: "OAUTH_GITHUB_CLIENT_ID",
    create: "Create an OAuth App and check “Enable Device Flow”.",
  },
  gitlab: {
    url: "https://gitlab.com/-/user_settings/applications",
    variable: "OAUTH_GITLAB_CLIENT_ID",
    create:
      "Add an application: “Confidential” off, “Device authorization grant” on, only the “api” scope.",
  },
};

interface Props {
  provider: Exclude<Provider, "gitlabServer">;
  title: string;
  service: AuthService;
}

/** What to do when this build has no client ID for the provider. */
export function SetupHint({ provider, title, service }: Props) {
  const guide = guides[provider];
  return (
    <div role="alert" className="flex flex-col items-start gap-2 text-sm">
      <p className="font-medium">{title} sign-in needs a one-time setup.</p>
      <ol className="list-inside list-decimal text-muted-foreground">
        <li>{guide.create}</li>
        <li>
          Put its client ID in <code>.env</code> as{" "}
          <code className="break-all">{guide.variable}</code>.
        </li>
        <li>Restart the app and sign in.</li>
      </ol>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void service.open(guide.url)}
      >
        <ExternalLink />
        Open the {title} page
      </Button>
    </div>
  );
}
