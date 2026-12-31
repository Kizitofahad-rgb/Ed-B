import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProfileOnboardingFlow } from "@/components/edbridge/ProfileOnboardingModal";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [{ title: "Set up your profile — Ed-Bridge" }],
  }),
  component: OnboardingScreen,
});

function OnboardingScreen() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] bg-background">
      <ProfileOnboardingFlow
        mode="page"
        onDismiss={() => navigate({ to: "/" })}
        onCompleted={() => navigate({ to: "/student" })}
      />
    </div>
  );
}
