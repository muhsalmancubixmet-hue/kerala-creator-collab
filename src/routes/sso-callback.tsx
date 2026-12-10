import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest, setMarketplaceTokens } from "@/lib/api-client";

export const Route = createFileRoute("/sso-callback")({
  component: MarketplaceSSOCallbackPage,
});

function sanitizeNextPath(raw: string | undefined | null, fallback = "/"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  return fallback;
}

function MarketplaceSSOCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const code = params?.get("code") || "";
    const safeNext = sanitizeNextPath(params?.get("next"), "/");

    if (!code) {
      setError("Missing SSO login ticket code.");
      return;
    }

    let active = true;
    void apiRequest<{
      access: string;
      refresh: string;
      next_path?: string;
      user?: { display_name?: string };
    }>("/auth/sso/exchange/", {
      method: "POST",
      skipAuthRefresh: true,
      body: JSON.stringify({ code, target_portal: "marketplace" }),
    })
      .then((res) => {
        if (!active) return;
        setMarketplaceTokens(res.access, res.refresh);
        toast.success(`Signed in${res.user?.display_name ? ` as ${res.user.display_name}` : ""}`);
        const destination = sanitizeNextPath(res.next_path, safeNext);
        void navigate({ to: destination as never, replace: true });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "SSO login link expired or invalid.");
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        {error ? (
          <div className="space-y-4">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-6" />
            </span>
            <p className="text-sm font-semibold">{error}</p>
            <Button asChild className="w-full">
              <Link to="/">Back to Marketplace</Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="size-8 animate-spin text-brand" />
            <p className="text-sm font-semibold">Completing secure single sign-on...</p>
          </div>
        )}
      </div>
    </div>
  );
}
