import { openUrl } from "@tauri-apps/plugin-opener";
import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";

/** `gitlabServer` is a company's own GitLab, next to gitlab.com. */
export type Provider = "github" | "gitlab" | "gitlabServer";

const deviceCodeSchema = z.object({
  userCode: z.string(),
  verificationUri: z.url({ protocol: /^https?$/ }),
  expiresIn: z.number(),
  interval: z.number(),
});
export type DeviceCode = z.infer<typeof deviceCodeSchema>;

const pollSchema = z.enum(["pending", "slowDown", "authorized"]);

const accountSchema = z.object({
  username: z.string(),
  name: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});
export type Account = z.infer<typeof accountSchema>;

export interface AuthService {
  account(provider: Provider): Promise<Account>;
  isSignedIn(provider: Provider): Promise<boolean>;
  start(provider: Provider): Promise<DeviceCode>;
  poll(provider: Provider): Promise<z.infer<typeof pollSchema>>;
  signOut(provider: Provider): Promise<void>;
  open(url: string): Promise<void>;
  copy(text: string): Promise<void>;
}

export const authService: AuthService = {
  async account(provider) {
    return accountSchema.parse(
      await runCommand("get_account", { provider }),
    );
  },
  async isSignedIn(provider) {
    return z.boolean().parse(await runCommand("auth_status", { provider }));
  },
  async start(provider) {
    return deviceCodeSchema.parse(
      await runCommand("start_sign_in", { provider }),
    );
  },
  async poll(provider) {
    return pollSchema.parse(await runCommand("poll_sign_in", { provider }));
  },
  async signOut(provider) {
    await runCommand("sign_out", { provider });
  },
  open: openUrl,
  copy: (text) => navigator.clipboard.writeText(text),
};
