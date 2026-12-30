import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { runCommand } from "@/infrastructure/tauri/command";
import type { Provider } from "./authService";

const serverSchema = z.object({ url: z.string(), clientId: z.string() });
export type GitLabServer = z.infer<typeof serverSchema>;

export interface ServerService {
  load(): Promise<GitLabServer | null>;
  /** `null` removes it, with its session and notifications. */
  save(server: GitLabServer | null): Promise<void>;
}

export const serverService: ServerService = {
  async load() {
    const found = await runCommand("get_gitlab_server", {});
    return serverSchema.nullable().parse(found);
  },
  async save(server) {
    await runCommand("set_gitlab_server", { server });
  },
};

export const serverKey = ["gitlabServer"] as const;

export function useGitLabServer(service: ServerService = serverService) {
  return useQuery({ queryKey: serverKey, queryFn: () => service.load() });
}

export interface ProviderOption {
  id: Provider;
  title: string;
}

/** The accounts that can be connected; the company's appears once entered. */
export function useProviders(): ProviderOption[] {
  const server = useGitLabServer().data;
  const fixed: ProviderOption[] = [
    { id: "github", title: "GitHub" },
    { id: "gitlab", title: "GitLab" },
  ];
  return server
    ? [...fixed, { id: "gitlabServer", title: new URL(server.url).host }]
    : fixed;
}
