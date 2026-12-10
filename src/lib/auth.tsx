import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Building2, Eye, EyeOff, Loader2, Lock, Mail, Sparkles, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AUTH_CHANGED_EVENT,
  ApiError,
  apiRequest,
  clearMarketplaceTokens,
  getMarketplaceToken,
  setMarketplaceTokens,
} from "@/lib/api-client";
import { getBusinessHubUrl, getCreatorHubUrl } from "@/lib/env";
import type { PublicSocialPost } from "@/services/social-feed-api";
import type { Creator } from "@/types/marketplace";

const CREATOR_HUB = getCreatorHubUrl();
const BUSINESS_HUB = getBusinessHubUrl();

export type PortalAccountKind = "creator" | "business";

export interface MarketplaceAuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "CREATOR" | "BUSINESS" | "STAFF" | "SUPER_ADMIN";
  is_staff: boolean;
  profile_id: string | null;
  handle: string;
  display_name: string;
  company_name: string;
  avatar_url: string;
}

interface LoginModalOptions {
  initialPortal?: PortalAccountKind;
  reason?: string;
  onAuthenticated?: (user: MarketplaceAuthUser) => void | Promise<void>;
}

interface MarketplaceAuthContextValue {
  user: MarketplaceAuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  savedCreators: Creator[];
  savedCreatorSlugs: Set<string>;
  savedPosts: PublicSocialPost[];
  savedPostIds: Set<string>;
  openLoginModal: (options?: LoginModalOptions) => void;
  requireAuth: (
    reason: string,
    action: (user: MarketplaceAuthUser) => void | Promise<void>,
    preferredPortal?: PortalAccountKind,
  ) => void;
  logout: () => void;
  refreshBookmarks: () => Promise<void>;
  toggleSaveCreator: (creator: Creator) => Promise<boolean | null>;
  toggleSavePost: (
    post: PublicSocialPost,
  ) => Promise<{ is_saved: boolean; saves_count: number } | null>;
  openTargetPortalWithSSO: (
    targetPortal: "creator" | "business",
    nextPath?: string,
  ) => Promise<void>;
}

const MarketplaceAuthContext = createContext<MarketplaceAuthContextValue | null>(null);

export function useMarketplaceAuth(): MarketplaceAuthContextValue {
  const ctx = useContext(MarketplaceAuthContext);
  if (!ctx) {
    throw new Error("useMarketplaceAuth must be used inside MarketplaceAuthProvider");
  }
  return ctx;
}

export function MarketplaceAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MarketplaceAuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedCreators, setSavedCreators] = useState<Creator[]>([]);
  const [savedPosts, setSavedPosts] = useState<PublicSocialPost[]>([]);

  // Login modal & intent replay state
  const [loginOpen, setLoginOpen] = useState(false);
  const [portalChoice, setPortalChoice] = useState<PortalAccountKind>("business");
  const [loginReason, setLoginReason] = useState<string>("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const [suggestedSwitchPortal, setSuggestedSwitchPortal] = useState<PortalAccountKind | null>(
    null,
  );
  const pendingCallbackRef = useRef<((u: MarketplaceAuthUser) => void | Promise<void>) | undefined>(
    undefined,
  );

  const loadSavedItems = useCallback(async () => {
    if (!getMarketplaceToken()) {
      setSavedCreators([]);
      setSavedPosts([]);
      return;
    }
    try {
      const [creatorsRes, postsRes] = await Promise.allSettled([
        apiRequest<{ results: Creator[] }>("/auth/saved-creators/", { timeoutMs: 6000 }),
        apiRequest<{ results: PublicSocialPost[] }>("/posts/saved/", { timeoutMs: 6000 }),
      ]);
      if (creatorsRes.status === "fulfilled") {
        setSavedCreators(creatorsRes.value.results || []);
      }
      if (postsRes.status === "fulfilled") {
        setSavedPosts(postsRes.value.results || []);
      }
    } catch {
      // Leave existing bookmarks intact on transient fetch issue
    }
  }, []);

  const hydrateSession = useCallback(async () => {
    const token = getMarketplaceToken();
    if (!token) {
      setUser(null);
      setSavedCreators([]);
      setSavedPosts([]);
      setLoading(false);
      return;
    }
    try {
      const profile = await apiRequest<MarketplaceAuthUser>("/auth/me/", { timeoutMs: 6000 });
      setUser(profile);
      await loadSavedItems();
    } catch {
      clearMarketplaceTokens();
      setUser(null);
      setSavedCreators([]);
      setSavedPosts([]);
    } finally {
      setLoading(false);
    }
  }, [loadSavedItems]);

  useEffect(() => {
    void hydrateSession();
    let lastSync = Date.now();
    const syncThrottled = () => {
      const now = Date.now();
      if (now - lastSync < 3000) return;
      lastSync = now;
      void hydrateSession();
    };
    const onChanged = () => {
      lastSync = Date.now();
      void hydrateSession();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        syncThrottled();
      }
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onChanged);
    window.addEventListener("focus", syncThrottled);
    window.addEventListener("storage", onChanged);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, onChanged);
      window.removeEventListener("focus", syncThrottled);
      window.removeEventListener("storage", onChanged);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hydrateSession]);

  const openLoginModal = useCallback((options?: LoginModalOptions) => {
    setPortalChoice(options?.initialPortal ?? "business");
    setLoginReason(options?.reason || "");
    setAuthError("");
    setSuggestedSwitchPortal(null);
    pendingCallbackRef.current = options?.onAuthenticated;
    setLoginOpen(true);
  }, []);

  const requireAuth = useCallback(
    (
      reason: string,
      action: (u: MarketplaceAuthUser) => void | Promise<void>,
      preferredPortal?: PortalAccountKind,
    ) => {
      if (user) {
        void action(user);
        return;
      }
      openLoginModal({
        initialPortal: preferredPortal ?? "business",
        reason,
        onAuthenticated: action,
      });
    },
    [user, openLoginModal],
  );

  const logout = useCallback(() => {
    clearMarketplaceTokens();
    setUser(null);
    setSavedCreators([]);
    setSavedPosts([]);
    toast.success("Signed out cleanly.");
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSuggestedSwitchPortal(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setAuthError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const loginRes = await apiRequest<{
        access: string;
        refresh: string;
      }>("/auth/token/", {
        method: "POST",
        skipAuthRefresh: true,
        body: JSON.stringify({
          email: cleanEmail,
          password,
          portal: portalChoice,
        }),
      });

      setMarketplaceTokens(loginRes.access, loginRes.refresh);
      const profile = await apiRequest<MarketplaceAuthUser>("/auth/me/", { timeoutMs: 6000 });
      setUser(profile);
      await loadSavedItems();

      setLoginOpen(false);
      setPassword("");
      toast.success(`Signed in as ${profile.display_name || profile.email}`);

      const cb = pendingCallbackRef.current;
      pendingCallbackRef.current = undefined;
      if (cb) {
        await cb(profile);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Invalid credentials. Please verify your email and password.";
      setAuthError(msg);
      if (msg.toLowerCase().includes("restricted to creator accounts")) {
        setSuggestedSwitchPortal("creator");
      } else if (msg.toLowerCase().includes("restricted to business accounts")) {
        setSuggestedSwitchPortal("business");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSaveCreator = useCallback(
    async (creator: Creator): Promise<boolean | null> => {
      if (!user) {
        openLoginModal({
          initialPortal: "business",
          reason: `Sign in to save ${creator.name} to your shortlist.`,
          onAuthenticated: async () => {
            try {
              const res = await apiRequest<{ is_saved: boolean }>("/auth/saved-creators/toggle/", {
                method: "POST",
                body: JSON.stringify({ creator_slug: creator.slug }),
              });
              await loadSavedItems();
              toast.success(
                res.is_saved
                  ? `Saved ${creator.name} to your account`
                  : `Removed ${creator.name} from saved`,
              );
            } catch {
              toast.error("Could not update saved creator right now.");
            }
          },
        });
        return null;
      }

      try {
        const res = await apiRequest<{ is_saved: boolean }>("/auth/saved-creators/toggle/", {
          method: "POST",
          body: JSON.stringify({ creator_slug: creator.slug }),
        });
        await loadSavedItems();
        toast.success(
          res.is_saved
            ? `Saved ${creator.name} to your account`
            : `Removed ${creator.name} from saved`,
        );
        return res.is_saved;
      } catch (err: unknown) {
        const msg = err instanceof ApiError ? err.message : "Could not update saved creator.";
        toast.error(msg);
        return null;
      }
    },
    [user, openLoginModal, loadSavedItems],
  );

  const toggleSavePost = useCallback(
    async (post: PublicSocialPost): Promise<{ is_saved: boolean; saves_count: number } | null> => {
      if (!user) {
        openLoginModal({
          initialPortal: "business",
          reason: "Sign in to bookmark reels and showcase posts.",
          onAuthenticated: async () => {
            try {
              const res = await apiRequest<{
                is_saved: boolean;
                saves_count: number;
              }>(`/posts/${post.id}/toggle-save/`, { method: "POST" });
              await loadSavedItems();
              toast.success(
                res.is_saved ? "Saved post to your account" : "Removed post from saved",
              );
            } catch {
              toast.error("Could not update saved post right now.");
            }
          },
        });
        return null;
      }

      try {
        const res = await apiRequest<{
          is_saved: boolean;
          saves_count: number;
        }>(`/posts/${post.id}/toggle-save/`, { method: "POST" });
        await loadSavedItems();
        toast.success(res.is_saved ? "Saved post to your account" : "Removed post from saved");
        return res;
      } catch (err: unknown) {
        const msg = err instanceof ApiError ? err.message : "Could not update saved post.";
        toast.error(msg);
        return null;
      }
    },
    [user, openLoginModal, loadSavedItems],
  );

  const openTargetPortalWithSSO = useCallback(
    async (targetPortal: "creator" | "business", nextPath = "/") => {
      if (!user) {
        openLoginModal({
          initialPortal: targetPortal,
          reason: `Sign in with your ${targetPortal === "business" ? "Business" : "Creator"} account to open ${targetPortal === "business" ? "Business Suite" : "Creator Hub"} automatically.`,
          onAuthenticated: async (signedInUser) => {
            const matches =
              signedInUser.role.toLowerCase() === targetPortal ||
              signedInUser.role === "SUPER_ADMIN";
            if (!matches) {
              toast.error(
                `Your account is registered as ${signedInUser.role}. Only ${targetPortal.toUpperCase()} accounts can open that workspace.`,
              );
              return;
            }
            try {
              const res = await apiRequest<{ redirect_url: string }>("/auth/sso/ticket/", {
                method: "POST",
                body: JSON.stringify({ target_portal: targetPortal, next_path: nextPath }),
              });
              window.location.href = res.redirect_url;
            } catch {
              const fallbackBase = targetPortal === "business" ? BUSINESS_HUB : CREATOR_HUB;
              if (fallbackBase) {
                window.location.href = `${fallbackBase}${nextPath}`;
              } else {
                toast.error("Portal URL is not configured.");
              }
            }
          },
        });
        return;
      }

      const matches = user.role.toLowerCase() === targetPortal || user.role === "SUPER_ADMIN";
      if (!matches) {
        toast.error(
          `Signed in as ${user.role}. Please sign in with a ${targetPortal.toUpperCase()} account to enter that workspace.`,
        );
        return;
      }

      try {
        const res = await apiRequest<{ redirect_url: string }>("/auth/sso/ticket/", {
          method: "POST",
          body: JSON.stringify({ target_portal: targetPortal, next_path: nextPath }),
        });
        window.location.href = res.redirect_url;
      } catch (err: unknown) {
        const msg = err instanceof ApiError ? err.message : "Could not start SSO session.";
        toast.error(msg);
      }
    },
    [user, openLoginModal],
  );

  const savedCreatorSlugs = new Set(
    savedCreators.map((c) => (c.handle || c.slug || "").replace(/^@/, "").toLowerCase()),
  );
  const savedPostIds = new Set(savedPosts.map((p) => p.id));

  const targetHubBase = portalChoice === "business" ? BUSINESS_HUB : CREATOR_HUB;

  return (
    <MarketplaceAuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        savedCreators,
        savedCreatorSlugs,
        savedPosts,
        savedPostIds,
        openLoginModal,
        requireAuth,
        logout,
        refreshBookmarks: loadSavedItems,
        toggleSaveCreator,
        toggleSavePost,
        openTargetPortalWithSSO,
      }}
    >
      {children}

      {/* Unified Role-Choosing Sign-In Dialog */}
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">
              Sign in to Influencers<span className="text-brand">.</span>com
            </DialogTitle>
            <DialogDescription>
              {loginReason ||
                "Choose whether you are signing in for a Business Brand or a Creator account."}
            </DialogDescription>
          </DialogHeader>

          {/* Account Type Chooser Cards */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              aria-pressed={portalChoice === "business"}
              onClick={() => {
                setPortalChoice("business");
                setAuthError("");
                setSuggestedSwitchPortal(null);
              }}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                portalChoice === "business"
                  ? "border-brand bg-brand-soft/60 ring-1 ring-brand"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <Building2
                className={`size-4 ${portalChoice === "business" ? "text-brand" : "text-muted-foreground"}`}
              />
              <span className="text-xs font-extrabold">For Business</span>
              <span className="text-[11px] leading-tight text-muted-foreground">
                Hire, save & run campaigns
              </span>
            </button>

            <button
              type="button"
              aria-pressed={portalChoice === "creator"}
              onClick={() => {
                setPortalChoice("creator");
                setAuthError("");
                setSuggestedSwitchPortal(null);
              }}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                portalChoice === "creator"
                  ? "border-brand bg-brand-soft/60 ring-1 ring-brand"
                  : "border-border bg-card hover:border-foreground/30"
              }`}
            >
              <Sparkles
                className={`size-4 ${portalChoice === "creator" ? "text-brand" : "text-muted-foreground"}`}
              />
              <span className="text-xs font-extrabold">For Creator</span>
              <span className="text-[11px] leading-tight text-muted-foreground">
                Portfolio, reels & invites
              </span>
            </button>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3.5 pt-1">
            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <p className="font-medium">{authError}</p>
                {suggestedSwitchPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      setPortalChoice(suggestedSwitchPortal);
                      setAuthError("");
                      setSuggestedSwitchPortal(null);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 font-bold text-brand underline"
                  >
                    <UserCheck className="size-3.5" /> Switch to{" "}
                    {suggestedSwitchPortal === "creator" ? "Creator" : "Business"} Sign-In
                  </button>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="mp-login-email" className="text-xs font-bold">
                {portalChoice === "business" ? "Business Email" : "Creator Email"}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="mp-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    portalChoice === "business" ? "brand@company.com" : "you@example.com"
                  }
                  className="field pl-9"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="mp-login-pass" className="text-xs font-bold">
                  Password
                </label>
                <a
                  href={`${targetHubBase}/forgot-password`}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="mp-login-pass"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="field pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full font-bold">
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Signing in...
                </>
              ) : (
                `Sign in as ${portalChoice === "business" ? "Business" : "Creator"}`
              )}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Don&apos;t have a {portalChoice === "business" ? "Business" : "Creator"} account?{" "}
              <a
                href={`${targetHubBase}/signup`}
                className="font-bold text-foreground underline hover:text-brand"
              >
                Create account
              </a>
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </MarketplaceAuthContext.Provider>
  );
}
