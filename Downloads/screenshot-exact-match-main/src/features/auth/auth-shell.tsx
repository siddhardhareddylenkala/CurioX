import { Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-top">
          <Link to="/" className="brand auth-brand">
            <span className="brand-mark">
              <Sparkles size={21} />
            </span>
            <span>
              Curio<span className="brand-x">X</span>
            </span>
          </Link>
          <Link to="/" className="auth-back-link">
            <ArrowLeft size={14} />
            <span>Preview workspace</span>
          </Link>
        </div>

        <div className="auth-card">
          <div className="auth-header">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
        </div>

        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </div>
  );
}
