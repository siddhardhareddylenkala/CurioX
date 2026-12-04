import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  Compass,
  HelpCircle,
  LogIn,
  LogOut,
  Menu,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ModuleDialog } from "@/components/shared/module-dialog";
import { EmptyState } from "@/components/shared/states";
import { learningModules, searchModules, type LearningModule } from "@/config/modules";
import { getInitials } from "@/lib/auth-redirect";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { authService } from "@/services/auth";
import type { AuthSession } from "@/types/auth";

export function WorkspaceShell({
  children,
  session = null,
}: {
  children: ReactNode;
  session?: AuthSession | null;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<"search" | "notifications" | "profile" | "help" | null>(
    null,
  );
  const [query, setQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<LearningModule | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle(
      "light",
      session?.profile.themePreference === "light",
    );
  }, [session?.profile.themePreference]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        void router.invalidate();
      } else if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void router.invalidate();
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient, router]);

  const overviewActive = pathname === "/" || pathname === "/app/dashboard";
  const profileActive = pathname === "/app/profile" || pathname === "/app/onboarding";

  const displayName = session?.profile.displayName || session?.profile.fullName || "Guest explorer";
  const subtitle = session
    ? session.user.email || session.academicProfile.gradeOrYear || "Signed in"
    : "Foundation preview";
  const initials = session ? getInitials(displayName, session.user.email) : "CX";

  function openModule(module: LearningModule) {
    setSelectedModule(module);
    setMenuOpen(false);
    setDialog(null);
  }

  async function handleSignOut() {
    setDialog(null);
    setMenuOpen(false);
    await authService.signOut();
    queryClient.clear();
    await router.invalidate();
    await navigate({ to: "/login" });
  }

  return (
    <div className="workspace-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {menuOpen && (
        <Button
          variant="ghost"
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`} aria-label="Main navigation">
        <div className="brand-row">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark">
              <Sparkles size={23} />
            </span>
            <span>
              Curio<span className="brand-x">X</span>
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="mobile-close"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </Button>
        </div>
        <div className="workspace-switch">
          <span className="workspace-avatar">C</span>
          <div>
            <strong>Learning workspace</strong>
            <span>{session ? "Personal account" : "Personal space"}</span>
          </div>
          <span className="workspace-status" />
        </div>
        <nav>
          <Button
            asChild
            variant="navigation"
            className="nav-item"
            data-active={overviewActive ? "true" : undefined}
          >
            <Link to="/app/dashboard" onClick={() => setMenuOpen(false)}>
              <Compass size={18} />
              Overview
              {overviewActive && <span className="active-marker" />}
            </Link>
          </Button>
          {session && (
            <Button
              asChild
              variant="navigation"
              className="nav-item"
              data-active={profileActive ? "true" : undefined}
            >
              <Link to="/app/profile" onClick={() => setMenuOpen(false)}>
                <User size={18} />
                Profile & Preferences
                {profileActive && <span className="active-marker" />}
              </Link>
            </Button>
          )}
          {["Learn", "Explore", "Connect"].map((category) => (
            <div className="nav-group" key={category}>
              <p className="nav-label">{category}</p>
              {learningModules
                .filter((module) => module.category === category)
                .map((module) => (
                  <Button
                    variant="navigation"
                    className="nav-item"
                    key={module.id}
                    onClick={() => openModule(module)}
                  >
                    <module.icon size={17} />
                    <span>{module.shortName}</span>
                    {module.id === "learn" && <span className="ai-tag">AI</span>}
                  </Button>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="curiosity-note">
            <span className="note-spark">
              <Sparkles size={17} />
            </span>
            <strong>Stay curious.</strong>
            <p>
              Great ideas begin with
              <br />
              even better questions.
            </p>
          </div>
          <Button variant="navigation" className="nav-item" onClick={() => setDialog("help")}>
            <HelpCircle size={18} />
            Help & information
            <ArrowIcon />
          </Button>
          <Button variant="ghost" className="profile-button" onClick={() => setDialog("profile")}>
            <span className="profile-avatar">{initials}</span>
            <span>
              <strong>{displayName}</strong>
              <small>{subtitle}</small>
            </span>
            <ChevronDown size={15} />
          </Button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </Button>
            <Link to="/" className="mobile-brand">
              Curio<span className="brand-x">X</span>
            </Link>
            <span className="topbar-title">Your learning workspace</span>
          </div>
          <div className="topbar-actions">
            <Button
              variant="ghost"
              className="search-button"
              onClick={() => setDialog("search")}
              aria-label="Search learning spaces"
            >
              <Search size={17} />
              <span>Search anything...</span>
              <span className="search-hint">Search</span>
            </Button>
            <span className="topbar-divider" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDialog("notifications")}
              aria-label="Notifications"
            >
              <Bell size={19} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="topbar-avatar"
              onClick={() => setDialog("profile")}
              aria-label={session ? "Account profile" : "Guest profile"}
            >
              {initials}
            </Button>
          </div>
        </header>
        {children}
      </div>
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "search"
                ? "Find your learning space"
                : dialog === "notifications"
                  ? "Notifications"
                  : dialog === "profile"
                    ? session
                      ? displayName
                      : "Your explorer profile"
                    : "About this workspace"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "search"
                ? "Explore the planned CurioX learning ecosystem."
                : dialog === "notifications"
                  ? "Updates from your learning journey."
                  : dialog === "profile"
                    ? session
                      ? (session.user.email ?? "Signed-in CurioX account")
                      : "You’re exploring CurioX without a connected account."
                    : "CurioX · Phase 2 — Authentication & Profiles"}
            </DialogDescription>
          </DialogHeader>
          {dialog === "search" && (
            <>
              <Input
                autoFocus
                aria-label="Search modules"
                placeholder="Search learning spaces..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="search-results">
                {searchModules(query).map((module) => (
                  <Button
                    variant="ghost"
                    className="search-result"
                    key={module.id}
                    onClick={() => openModule(module)}
                  >
                    <module.icon size={18} />
                    <span>{module.name}</span>
                    <small>Phase {module.phase}</small>
                  </Button>
                ))}
                {searchModules(query).length === 0 && (
                  <EmptyState
                    title="No learning spaces found"
                    description="Try a different subject or learning activity."
                  />
                )}
              </div>
            </>
          )}
          {dialog === "notifications" && (
            <EmptyState
              title="All quiet for now"
              description="Notifications will appear here once learning activity and community alerts are connected."
            />
          )}
          {dialog === "profile" &&
            (session ? (
              <div className="account-dialog-body">
                <div className="availability-note">
                  Signed in as <strong>{displayName}</strong> ·{" "}
                  {session.academicProfile.gradeOrYear || "Academic profile ready"}
                </div>
                <div className="account-dialog-actions">
                  <Button asChild onClick={() => setDialog(null)}>
                    <Link to="/app/profile">
                      <User size={15} />
                      <span>Manage profile & preferences</span>
                    </Link>
                  </Button>
                  <Button variant="outline" onClick={handleSignOut}>
                    <LogOut size={15} />
                    <span>Sign out</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="account-dialog-body">
                <div className="availability-note">
                  Sign in or create an account to save your academic preferences and enter your
                  personal workspace.
                </div>
                <div className="account-dialog-actions">
                  <Button asChild onClick={() => setDialog(null)}>
                    <Link to="/login">
                      <LogIn size={15} />
                      <span>Sign in</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" onClick={() => setDialog(null)}>
                    <Link to="/signup">
                      <span>Create account</span>
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          {dialog === "help" && (
            <div className="help-copy">
              <p>
                Authentication and academic profiles are active. Learning studios, courses, AI,
                video generation, and community modules remain planned for upcoming phases.
              </p>
              <p className="text-muted-foreground">
                Understand. Visualize. Practise. Apply. Improve.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ModuleDialog module={selectedModule} onClose={() => setSelectedModule(null)} />
    </div>
  );
}

function ArrowIcon() {
  return <span className="ml-auto text-xs">↗</span>;
}
