import { DeveloperView } from "@/components/DeveloperView";

export default async function DeveloperPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return <DeveloperView username={decodeURIComponent(username)} />;
}
