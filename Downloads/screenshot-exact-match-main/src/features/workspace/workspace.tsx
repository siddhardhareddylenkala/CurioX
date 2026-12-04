import { ArrowUpRight, ChevronRight, Compass, Layers3, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/states";
import { ModuleDialog } from "@/components/shared/module-dialog";
import { featuredModules, journey, type LearningModule } from "@/config/modules";
import type { AuthSession } from "@/types/auth";
import { ConceptArt } from "./concept-art";

export function Workspace({ session = null }: { session?: AuthSession | null }) {
  const [selectedModule, setSelectedModule] = useState<LearningModule | null>(null);
  const displayName = session?.profile.displayName || session?.profile.fullName;
  return (
    <main id="main-content" className="workspace-content">
      <div className="page-heading">
        <div className="breadcrumb">
          <Compass size={14} />
          Workspace
          <ChevronRight size={12} />
          <span>Overview</span>
        </div>
        <span className="preview-label">
          <span className="status-dot" />
          {session
            ? `${displayName}${session.user.email ? ` · ${session.user.email}` : ""}`
            : "Foundation preview"}
        </span>
      </div>
      <section className="welcome-section" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <div className="eyebrow">
            <span className="small-spark">
              <Sparkles size={14} />
            </span>
            A SPACE FOR YOUR CURIOSITY
          </div>
          <h1 id="welcome-title">
            Your next chapter.
            <br />
            <span>A world of possibilities.</span>
          </h1>
          <p>
            Understand a little deeper. See things differently.
            <br className="desktop-break" /> Make every discovery your own.
          </p>
          <div className="welcome-footnote">
            <Layers3 size={15} />
            <span>One workspace. An interconnected learning journey.</span>
          </div>
        </div>
        <ConceptArt />
      </section>
      <section aria-labelledby="explore-title" className="explore-section">
        <div className="section-heading">
          <div>
            <h2 id="explore-title">Where curiosity takes you</h2>
            <p>Different ways to learn. One bigger picture.</p>
          </div>
          <span className="subtle-label">THE LEARNING ECOSYSTEM</span>
        </div>
        <div className="module-grid">
          {featuredModules.map((module, index) => (
            <Button
              key={module.id}
              variant="outline"
              className="module-card"
              onClick={() => setSelectedModule(module)}
            >
              <div className="module-card-top">
                <span className={`module-icon tone-${module.tone}`}>
                  <module.icon size={22} />
                </span>
                <ArrowUpRight size={17} className="text-muted-foreground" />
              </div>
              <span className="module-number">0{index + 1}</span>
              <h3>{module.name === "Problem-Solving Studio" ? "Problem Solving" : module.name}</h3>
              <p>{module.description}</p>
              <span className="module-status">
                Planned <span>·</span> Phase {module.phase}
              </span>
            </Button>
          ))}
        </div>
      </section>
      <section className="journey-section" aria-labelledby="journey-title">
        <div className="section-heading">
          <div>
            <h2 id="journey-title">Learning is a journey, not a shortcut.</h2>
            <p>From the first “why?” to the moment it all makes sense.</p>
          </div>
          <span className="journey-label">THE CURIOX WAY</span>
        </div>
        <ol className="journey-track">
          {journey.map((step, index) => (
            <li key={step.label}>
              <div className="journey-step">
                <span className={`journey-icon journey-icon-${index}`}>
                  <step.icon size={20} />
                </span>
                {index < journey.length - 1 && <span className="journey-line" />}
              </div>
              <h3>{step.label}</h3>
              <p>{step.caption}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="recent-section" aria-labelledby="recent-title">
        <div className="section-heading">
          <div>
            <h2 id="recent-title">Your recent discoveries</h2>
            <p>A home for the things you’re learning.</p>
          </div>
          <span className="subtle-label">
            {session ? (session.user.email ?? displayName) : "NO ACCOUNT CONNECTED"}
          </span>
        </div>
        <EmptyState
          title="A fresh start, full of potential"
          description={
            session
              ? "Your learning sessions will appear here once learning studios are connected in upcoming phases."
              : "Your learning sessions will appear here when accounts and learning tools are connected."
          }
        />
      </section>
      <footer className="workspace-footer">
        <span>
          CurioX <span className="footer-dot">·</span> Understand. Visualize. Practise. Apply.
          Improve.
        </span>
        <span>Built for curious minds.</span>
      </footer>
      <ModuleDialog module={selectedModule} onClose={() => setSelectedModule(null)} />
    </main>
  );
}
