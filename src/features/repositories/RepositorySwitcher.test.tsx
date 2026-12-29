// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/atoms/sidebar";
import { RepositorySwitcher } from "./RepositorySwitcher";
import type { Repository } from "./types";

const repository = (id: string, fullName: string): Repository => ({
  provider: "github",
  host: "github.com",
  id,
  fullName,
  url: `https://x.test/${fullName}`,
  isPrivate: false,
  description: null,
});

const current = repository("1", "acme/api");
const other = repository("2", "globex/api");

function open() {
  window.matchMedia ??= vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const actions = { onOpen: vi.fn(), onRemove: vi.fn(), onBrowse: vi.fn() };
  render(
    <SidebarProvider>
      <RepositorySwitcher
        current={current}
        recent={[current, other]}
        {...actions}
      />
    </SidebarProvider>,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: /Switch/ }), {
    key: "Enter",
  });
  return actions;
}

afterEach(cleanup);

describe("RepositorySwitcher", () => {
  it("tells same-named repositories apart and switches", () => {
    const { onOpen } = open();
    fireEvent.click(screen.getByRole("menuitem", { name: /^Aapiglobex|globex · GitHub/ }));
    expect(onOpen).toHaveBeenCalledWith(other);
  });

  it("removes one without opening it", () => {
    const { onOpen, onRemove } = open();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Remove globex/api from the list" }),
    );
    expect(onRemove).toHaveBeenCalledWith(other);
    expect(onOpen).not.toHaveBeenCalled();
  });
});
