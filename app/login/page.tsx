import { Suspense } from "react";
import { LoginView } from "@/components/LoginView";

export const metadata = {
  title: "Sign in with GitHub — SuperHyperStore",
  description:
    "Sign in with GitHub using device flow or a personal access token to deploy your own projects as Android apps.",
};

function LoginFallback() {
  return (
    <div
      className="shs-panel-flat p-8 text-sm text-center"
      style={{ color: "var(--fg-muted)" }}
    >
      Loading GitHub sign-in...
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginView />
    </Suspense>
  );
}
