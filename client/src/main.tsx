import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from "@shared/const";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot, hydrateRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { getLoginUrl } from "./const";
import "./index.css";
import "./publications.css";
import "./brand-overrides.css";
import "./company-cubes.css";
import "./vow-durability.css";
import "./curlicue.css";
import "./qcs-gate.css";
import "./site-vnext.css";
import "./precision-system.css";
import "./homepage-enterprise.css";
import "./homepage-enterprise-review-fixes.css";

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;
  if (!isUnauthorized) return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});

const app = (
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);

const root = document.getElementById("root")!;
const path = window.location.pathname.replace(/\/+$/, "") || "/";
// A static host may return the homepage document for another URL.
if (root.dataset.prerenderedPath === path) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}

import "./editorial-update.css";
import "./consultation-preview.css";

import "./evidence-home.css";
import "./unified-surface.css";

import "./section-hierarchy.css";
import "./worldlab-cohesion.css";

import "./pages/worldlab-home.css";
import "./customer-ready.css";
