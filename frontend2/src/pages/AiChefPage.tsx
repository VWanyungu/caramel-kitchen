import { ChefChat } from "../components/ai/ChefChat";
import { Button } from "../components/ui";
import { useAuth } from "../auth/useAuth";
import { usePremiumModal } from "../context/PremiumModalContext";

export function AiChefPage() {
  const { user } = useAuth();
  const { isPremium, openPremiumModal } = usePremiumModal();

  return (
    <main className="page max-w-3xl">
      <span className="eyebrow">Premium</span>
      <h1 className="page-title">AI chef</h1>
      <p className="mt-3 text-sm text-muted">
        Cooking help shaped by your taste, diet and goals.
      </p>

      {isPremium && user ? (
        <ChefChat key={user.id} userId={user.id} />
      ) : (
        <section className="card mt-8 flex flex-col items-start gap-4">
          <p className="text-sm text-muted">
            The AI chef is part of Caramel premium. Upgrade to start a conversation.
          </p>
          <Button
            variant="primary"
            onClick={() =>
              openPremiumModal({
                featureName: "AI chef",
                featureDescription: "Chat with the Caramel AI chef on a premium plan.",
              })
            }
          >
            Upgrade to premium
          </Button>
        </section>
      )}
    </main>
  );
}
