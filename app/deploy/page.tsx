import { DeployView } from "@/components/DeployView";

export const metadata = {
  title: "Deploy your project — SuperHyperStore",
  description:
    "Sign in with GitHub to deploy your repositories as installable Android WebView APKs or install existing release APKs.",
};

export default function DeployPage() {
  return <DeployView />;
}
