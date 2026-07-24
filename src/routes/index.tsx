import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Index,
});

function Index() {
  const { session, loading } = useAuth();
  if (loading) return <div className="min-h-screen" />;
  return <Navigate to={session ? "/dashboard" : "/auth"} replace />;
}
