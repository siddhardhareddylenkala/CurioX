import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password | CurioX" },
      { name: "description", content: "Reset or update your CurioX account password." },
    ],
  }),
  component: ResetPasswordForm,
});
