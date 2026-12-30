// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthGate } from "./AuthGate";
import type { AuthService } from "./authService";

function fakeService(overrides: Partial<AuthService> = {}): AuthService {
  return {
    account: () =>
      Promise.resolve({ username: "kim", name: "Kim Lee", avatarUrl: null }),
    isSignedIn: () => Promise.resolve(false),
    start: () =>
      Promise.resolve({
        userCode: "ABCD-1234",
        verificationUri: "https://github.com/login/device",
        expiresIn: 900,
        interval: 0,
      }),
    poll: () => Promise.resolve("pending"),
    signOut: () => Promise.resolve(),
    open: () => Promise.resolve(),
    copy: () => Promise.resolve(),
    ...overrides,
  };
}

function show(service: AuthService, onSessionChange = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AuthGate
        provider="github"
        title="GitHub"
        service={service}
        onSessionChange={onSessionChange}
      >
        <p>private list</p>
      </AuthGate>
    </QueryClientProvider>,
  );
  return onSessionChange;
}

async function signIn() {
  const button = await screen.findByRole("button", {
    name: "Sign in with GitHub",
  });
  fireEvent.click(button);
}

afterEach(cleanup);

describe("AuthGate", () => {
  it("shows the content after approval", async () => {
    show(fakeService({ poll: () => Promise.resolve("authorized") }));
    await signIn();
    expect(await screen.findByText("private list")).toBeTruthy();
  });

  it("shows the code while waiting", async () => {
    show(fakeService());
    await signIn();
    expect(await screen.findByText("ABCD-1234")).toBeTruthy();
    expect(screen.queryByText("private list")).toBeNull();
  });

  it("copies the code, then opens the provider", async () => {
    const copy = vi.fn(() => Promise.resolve());
    const open = vi.fn(() => Promise.resolve());
    show(fakeService({ copy, open }));
    await signIn();
    fireEvent.click(
      await screen.findByRole("button", { name: "Copy code and open GitHub" }),
    );
    await screen.findByText(/Code copied/);
    expect(copy).toHaveBeenCalledWith("ABCD-1234");
    expect(open).toHaveBeenCalledWith("https://github.com/login/device");
  });

  it("explains a denied request", async () => {
    show(
      fakeService({
        poll: () => Promise.reject({ kind: "accessDenied" }),
      }),
    );
    await signIn();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "not granted",
    );
  });

  it("drops account data on sign out", async () => {
    const onChange = show(
      fakeService({ isSignedIn: () => Promise.resolve(true) }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Sign out" }),
    );
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm sign out" }));
    await screen.findByRole("button", { name: "Sign in with GitHub" });
    expect(onChange).toHaveBeenCalled();
  });

  it("explains the setup when there is no client ID", async () => {
    const open = vi.fn(() => Promise.resolve());
    show(
      fakeService({
        start: () =>
          Promise.reject({
            kind: "notConfigured",
            variable: "OAUTH_GITHUB_CLIENT_ID",
          }),
        open,
      }),
    );
    await signIn();
    fireEvent.click(
      await screen.findByRole("button", { name: "Open the GitHub page" }),
    );
    expect(open).toHaveBeenCalledWith(
      "https://github.com/settings/applications/new",
    );
  });

  it("says which account is connected", async () => {
    show(fakeService({ isSignedIn: () => Promise.resolve(true) }));
    expect(await screen.findByText("Kim Lee")).toBeTruthy();
    expect(screen.getByText("@kim")).toBeTruthy();
  });
});
