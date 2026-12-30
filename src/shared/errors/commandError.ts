import { z } from "zod";

const commandErrorSchema = z.object({
  kind: z.enum([
    "notConfigured",
    "invalidConfig",
    "notSignedIn",
    "accessDenied",
    "codeExpired",
    "storage",
    "unauthorized",
    "forbidden",
    "rateLimited",
    "network",
    "unavailable",
    "invalidResponse",
    "rejected",
    "appRefused",
    "protectedBranch",
    "branchMoved",
    "notFound",
    "desktopRequired",
  ]),
  variable: z.string().optional(),
  retryAfterSecs: z.number().nullable().optional(),
});

export function errorKind(error: unknown) {
  return commandErrorSchema.safeParse(error).data?.kind;
}

export function errorMessage(error: unknown): string {
  const parsed = commandErrorSchema.safeParse(error);
  if (!parsed.success) return "Something went wrong.";

  const { kind, variable, retryAfterSecs } = parsed.data;
  switch (kind) {
    case "notConfigured":
      return `Sign-in is not set up. Add ${variable} to .env and restart the app.`;
    case "invalidConfig":
      return `${variable} is invalid. Check .env and restart the app.`;
    case "notSignedIn":
      return "You are not signed in.";
    case "accessDenied":
      return "Access was not granted.";
    case "codeExpired":
      return "The code expired. Start again.";
    case "storage":
      return "Could not access the system keychain or the app's local data.";
    case "unauthorized":
      return "Your session was rejected. Sign out and sign in again.";
    case "forbidden":
      return "Your account does not have permission to do this.";
    case "rateLimited":
      return retryAfterSecs
        ? `Rate limit reached. Try again in ${retryAfterSecs} seconds.`
        : "Rate limit reached. Try again later.";
    case "network":
      return "Could not reach the server. Check your connection.";
    case "unavailable":
      return "The server is having problems. Try again later.";
    case "invalidResponse":
      return "The server sent an unexpected response.";
    case "rejected":
      return "The provider did not accept this. Reload the page and try again.";
    case "appRefused":
      return "Sign-in was refused. Check the Application ID, that “Confidential” is off and that device authorization is on.";
    case "protectedBranch":
      return "This branch is protected and cannot be deleted.";
    case "branchMoved":
      return "The branch has new commits. Refresh the list and check again.";
    case "notFound":
      return "Not found. It may have been removed.";
    case "desktopRequired":
      return "This is available only in the desktop app.";
  }
}
