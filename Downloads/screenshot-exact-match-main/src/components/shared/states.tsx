import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">
        <Inbox size={21} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function LoadingState({ label = "Loading your workspace" }: { label?: string }) {
  return (
    <div role="status" className="state-row">
      <LoaderCircle className="loading-spinner" size={20} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="state-row">
      <AlertCircle size={20} />
      <span>{message}</span>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
