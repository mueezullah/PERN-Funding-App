import { useEffect, useRef, type FC } from "react";
import { refreshAccessToken, clearSession } from "./lib/authStore";

interface RefreshHandlerProps {
  setIsAuthenticated: (val: boolean) => void;
  setIsLoading: (val: boolean) => void;
}

/**
 * Runs ONCE on app load to restore the session via POST /auth/refresh.
 * Uses the shared navigator.locks-coordinated refresh helper so concurrent
 * calls and tabs never trigger refresh token reuse detection.
 */
const RefreshHandler: FC<RefreshHandlerProps> = ({
  setIsAuthenticated,
  setIsLoading,
}) => {
  const hasAttemptedRef = useRef(false);

  useEffect(() => {
    if (hasAttemptedRef.current) return;
    hasAttemptedRef.current = true;

    const restoreSession = async () => {
      try {
        await refreshAccessToken();
        setIsAuthenticated(true);
      } catch {
        clearSession();
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, [setIsAuthenticated, setIsLoading]);

  return null;
};

export default RefreshHandler;
