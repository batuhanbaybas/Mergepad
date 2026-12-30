import type { Provider } from "./authService";

/** The provider's own logo, used only to say which account this is. */
function Logo({ provider }: { provider: Provider }) {
  if (provider === "github") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-6">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.780-.2-3.640-.89-3.640-3.950 0-.87.31-1.590.82-2.150-.08-.2-.36-1.020.08-2.120 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.040 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.150 0 3.070-1.870 3.750-3.650 3.950.29.25.54.73.54 1.480 0 1.070-.01 1.930-.01 2.200 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.420-3.580-8-8-8z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="size-7">
      <path
        fill="#e24329"
        d="M1.39 9 4.05 1.7c.2-.6 1.05-.6 1.25 0L7.7 9h8.6l2.4-7.300c.2-.6 1.050-.6 1.250 0L22.61 9 12 22.2Z"
      />
      <path fill="#fc6d26" d="M12 22.2 7.7 9H1.390ZM12 22.2 16.3 9h6.310Z" />
      <path
        fill="#fca326"
        d="M1.39 9 .08 13c-.12.37.01.78.33 1.01L12 22.2ZM22.61 9l1.310 4c.12.37-.01.78-.33 1.01L12 22.2Z"
      />
    </svg>
  );
}

/** Tells the two providers apart at a glance. */
export function ProviderMark({ provider }: { provider: Provider }) {
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-content-center rounded-lg ${
        provider === "github" ? "bg-white text-[#24292f]" : "border bg-muted"
      }`}
    >
      <Logo provider={provider} />
    </span>
  );
}
