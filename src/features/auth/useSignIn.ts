import { useEffect, useState } from "react";
import type { AuthService, DeviceCode, Provider } from "./authService";

/** Runs one device-flow sign-in; polling stops when the component unmounts. */
export function useSignIn(
  provider: Provider,
  service: AuthService,
  onSignedIn: () => void,
) {
  const [code, setCode] = useState<DeviceCode | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [starting, setStarting] = useState(false);
  const [interval, setInterval] = useState(5);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const next = await service.start(provider);
      setInterval(next.interval);
      setCode(next);
    } catch (reason) {
      setError(reason);
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    if (!code) return;
    let active = true;
    let timer = 0;
    let wait = interval;

    async function poll() {
      try {
        const result = await service.poll(provider);
        if (!active) return;
        if (result === "authorized") {
          setCode(null);
          onSignedIn();
          return;
        }
        if (result === "slowDown") wait += 5;
        timer = window.setTimeout(poll, wait * 1000);
      } catch (reason) {
        if (!active) return;
        setCode(null);
        setError(reason);
      }
    }

    timer = window.setTimeout(poll, wait * 1000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [code, interval, provider, service, onSignedIn]);

  return { code, error, starting, start, cancel: () => setCode(null) };
}
