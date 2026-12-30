import {
  ConnectProvider,
  GitLabServerForm,
  useProviders,
} from "@/features/auth";

/** First run: no account yet, so offer both side by side. */
export function ConnectScreen() {
  const providers = useProviders();
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-8 px-4 py-8">
      <header className="flex flex-col gap-2 text-center">
        <p className="text-xs font-medium text-muted-foreground">Step 1 of 2</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome to Mergepad
        </h1>
        <p className="text-muted-foreground">
          Connect an account to get started. You can add the other one later.
        </p>
      </header>
      <div className="flex flex-col gap-3">
        {providers.map(({ id, title }) => (
          <ConnectProvider key={id} provider={id} title={title} />
        ))}
      </div>
      <GitLabServerForm onChange={() => {}} />
      <p className="text-center text-xs text-muted-foreground">
        You sign in on the provider's own page. Mergepad never sees your
        password.
      </p>
    </main>
  );
}
