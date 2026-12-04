import type { LearningModule } from "@/config/modules";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ModuleDialog({
  module,
  onClose,
}: {
  module: LearningModule | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={module !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        {module && (
          <>
            <span className={`module-icon tone-${module.tone}`}>
              <module.icon size={24} />
            </span>
            <DialogHeader>
              <DialogTitle>{module.name}</DialogTitle>
              <DialogDescription>{module.description}</DialogDescription>
            </DialogHeader>
            <div className="availability-note">
              <span className="status-dot" />
              Planned for Phase {module.phase}
            </div>
            <p className="text-sm text-muted-foreground">
              This learning experience is not available yet. You’re viewing the Phase 0 workspace
              foundation; no AI, video generation, or student data is connected.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
