// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AlertSettingsCard } from "./AlertSettingsCard";

const settings = {
  enabled: true,
  quiet: true,
  quietFrom: 1320,
  quietTo: 480,
  utcOffset: 0,
};

function show() {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  const service = {
    load: vi.fn().mockResolvedValue(settings),
    save: vi.fn().mockResolvedValue(undefined),
    test: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlertSettingsCard service={service} />
    </QueryClientProvider>,
  );
  return service;
}

afterEach(cleanup);

describe("AlertSettingsCard", () => {
  it("saves a changed quiet hour as minutes", async () => {
    const service = show();
    fireEvent.change(await screen.findByDisplayValue("22:00"), {
      target: { value: "23:30" },
    });
    await vi.waitFor(() =>
      expect(service.save).toHaveBeenCalledWith(
        expect.objectContaining({ quietFrom: 1410 }),
      ),
    );
  });

  it("sends a test", async () => {
    const service = show();
    fireEvent.click(screen.getByRole("button", { name: "Send test" }));
    expect(await screen.findByRole("status")).toBeTruthy();
    expect(service.test).toHaveBeenCalled();
  });
});
