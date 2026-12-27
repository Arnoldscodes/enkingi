import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Ask even when offline: the service worker answers with saved data.
        networkMode: "always",
        refetchOnReconnect: true,
        retry: (failures) => (typeof navigator === "undefined" || navigator.onLine) && failures < 3,
      },
      // Fail straight away offline instead of silently sending the change later.
      mutations: { networkMode: "always" },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
