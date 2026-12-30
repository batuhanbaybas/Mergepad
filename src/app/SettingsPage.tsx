import {
  useCanGoBack,
  useNavigate,
  useRouter,
  useSearch,
} from "@tanstack/react-router";
import { ArrowLeft, Bell, Palette, UserRound } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";
import { useProviders } from "@/features/auth";
import {
  AlertSettingsCard,
  NotificationSettings,
} from "@/features/notifications";
import {
  listRepositories,
  useRepositorySelection,
} from "@/features/repositories";
import { AccountsSection } from "./AccountsSection";
import { AppearanceSection } from "./AppearanceSection";
import { useEscape } from "./useEscape";

const sections = [
  {
    id: "accounts",
    title: "Accounts",
    description: "Connect the accounts you open and watch repositories from.",
    icon: UserRound,
  },
  {
    id: "notifications",
    title: "Notifications",
    description:
      "Choose which repositories notify you, and about what. Turning one on starts from now; older activity is not fetched.",
    icon: Bell,
  },
  {
    id: "appearance",
    title: "Appearance",
    description: "Theme, and how lists and code changes open.",
    icon: Palette,
  },
] as const;

export function SettingsPage() {
  const { recent, selected } = useRepositorySelection();
  const providers = useProviders();
  const navigate = useNavigate();
  const { section = "accounts" } = useSearch({ from: "/settings" });
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const current = sections.find((s) => s.id === section) ?? sections[0];

  function leave() {
    // Signing out may have left no repository to return to.
    if (selected && canGoBack) router.history.back();
    else void navigate({ to: selected ? "/pull-requests" : "/" });
  }

  /** A provider that is not signed in simply offers nothing. */
  async function loadAll() {
    const results = await Promise.allSettled(
      providers.map(({ id }) => listRepositories(id)),
    );
    return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  }

  useEscape(leave);

  return (
    <div className="flex min-h-full flex-col">
      {/* A plain arrow at the window's edge reads the same on every system. */}
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 bg-background/80 px-3 backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Back"
          title="Back (Esc)"
          onClick={leave}
        >
          <ArrowLeft />
        </Button>
        <h1 className="text-base font-semibold">Settings</h1>
      </header>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-4 md:flex-row md:items-start">
        <nav
          aria-label="Settings sections"
          className="flex gap-1 md:sticky md:top-16 md:w-48 md:shrink-0 md:flex-col"
        >
          {sections.map(({ id, title, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              variant={section === id ? "secondary" : "ghost"}
              aria-current={section === id ? "page" : undefined}
              className="h-10 flex-1 justify-start gap-3 md:flex-none"
              onClick={() =>
                // Replaced, so that "Back" leaves settings in one step.
                void navigate({
                  to: "/settings",
                  search: { section: id },
                  replace: true,
                })
              }
            >
              <Icon />
              {title}
            </Button>
          ))}
        </nav>
        <main className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="border-b pb-3">
            <h2 className="text-lg font-semibold">{current.title}</h2>
            <p className="text-sm text-muted-foreground">
              {current.description}
            </p>
          </div>
          {section === "accounts" && <AccountsSection />}
          {section === "notifications" && (
            <>
              <AlertSettingsCard />
              <NotificationSettings recent={recent} loadAll={loadAll} />
            </>
          )}
          {section === "appearance" && <AppearanceSection />}
        </main>
      </div>
    </div>
  );
}
