import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/opportunities")({
  head: () => ({ meta: [{ title: "Scholarships & Partners · Ed-Bridge" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/scholarships" });
  },
});
