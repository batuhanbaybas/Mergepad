// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewPanel } from "./ReviewPanel";

afterEach(cleanup);

describe("ReviewPanel", () => {
  it("publishes an approval only after confirming", () => {
    const submit = vi.fn(() => Promise.resolve());
    render(
      <ReviewPanel provider="github" onSubmit={submit} onClose={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Confirm "Approve"/ }));
    expect(submit).toHaveBeenCalledWith("approve", "");
  });

  it("needs text to request changes, which GitLab does not offer", () => {
    const view = render(
      <ReviewPanel provider="github" onSubmit={vi.fn()} onClose={vi.fn()} />,
    );
    const request = screen.getByRole<HTMLButtonElement>("button", {
      name: "Request changes",
    });
    expect(request.disabled).toBe(true);
    view.rerender(
      <ReviewPanel provider="gitlab" onSubmit={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: "Request changes" })).toBeNull();
  });
});
