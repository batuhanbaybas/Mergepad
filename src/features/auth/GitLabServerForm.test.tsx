// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GitLabServerForm } from "./GitLabServerForm";
import type { GitLabServer } from "./gitlabServer";

function show(saved: GitLabServer | null) {
  const service = {
    load: vi.fn().mockResolvedValue(saved),
    save: vi.fn().mockResolvedValue(undefined),
  };
  const onChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GitLabServerForm onChange={onChange} service={service} />
    </QueryClientProvider>,
  );
  return { service, onChange };
}

afterEach(cleanup);

describe("GitLabServerForm", () => {
  it("saves the address and application ID", async () => {
    const { service, onChange } = show(null);
    fireEvent.click(
      await screen.findByRole("button", { name: /Add your company/ }),
    );
    fireEvent.change(screen.getByLabelText("Server address"), {
      target: { value: "git.acme.com" },
    });
    fireEvent.change(screen.getByLabelText("Application ID"), {
      target: { value: "abc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(service.save).toHaveBeenCalledWith({
      url: "git.acme.com",
      clientId: "abc",
    });
  });

  it("removes only after confirming", async () => {
    const { service } = show({ url: "https://git.acme.com", clientId: "abc" });
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    expect(service.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm removal" }));
    await vi.waitFor(() => expect(service.save).toHaveBeenCalledWith(null));
  });
});
