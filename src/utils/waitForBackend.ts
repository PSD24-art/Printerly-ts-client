import { fetchFn } from "./fetchFn";

const HEALTH_ENDPOINT = "/health";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let readinessPromise: Promise<boolean> | null = null;

export const waitForBackend = (): Promise<boolean> => {
  if (readinessPromise) return readinessPromise;

  readinessPromise = (async () => {
    const maxAttempts = 20;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetchFn(HEALTH_ENDPOINT, {
          method: "GET",
        });

        if (response) return true;
      } catch {
        // Backend is still starting.
      }

      if (attempt < maxAttempts) {
        await sleep(3000);
      }
    }

    return false;
  })();

  return readinessPromise;
};
