import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { TasteProfile, type TasteVector } from "../components/taste/TasteProfile";
import { Button } from "../components/ui";
import { ApiError, apiGet, apiPost } from "../lib/api";

// Mirrors User.taste_dimensions() in the backend, so the survey renders even if the API is down.
const TASTES = [
  { id: "sour", hint: "Lemon, vinegar, sourdough" },
  { id: "sweet", hint: "Caramel, honey, ripe fruit" },
  { id: "tangy", hint: "Tamarind, yoghurt, pickles" },
  { id: "spicy", hint: "Chilli, pepper, ginger" },
  { id: "savory", hint: "Roasts, stews, rich sauces" },
  { id: "bitter", hint: "Dark chocolate, coffee, greens" },
  { id: "umami", hint: "Mushrooms, aged cheese, soy" },
  { id: "mild", hint: "Plain rice, cream, gentle seasoning" },
];

// The API accepts whole scores from 1 to 5.
const SCORES = ["Not for me", "A little", "It's fine", "Like it", "Love it"];

const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : "Can't reach the kitchen right now. Please try again.";

export function TasteSurveyPage() {
  const [profile, setProfile] = useState<TasteVector | null>(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const question = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    let active = true;
    apiGet<{ data: TasteVector }>("/taste/vector")
      .then(({ data }) => {
        if (!active) return;
        setProfile(data);
        if (!data.survey_complete) return;
        // Prefill a retake, without overwriting anything picked while loading.
        const previous = Object.fromEntries(
          data.dimensions.map((dim, i) => [dim, Math.round(data.taste_vector[i] * 4) + 1]),
        );
        setAnswers((current) => ({ ...previous, ...current }));
      })
      .catch((err) => active && setLoadError(errorText(err)));
    return () => {
      active = false;
    };
  }, [attempt]);

  const taste = TASTES[step];
  const last = step === TASTES.length - 1;

  const goTo = (next: number) => {
    setStep(next);
    question.current?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!last) return goTo(step + 1);

    setSaving(true);
    setSaveError("");
    try {
      const { data } = await apiPost<{ data: TasteVector }>("/taste/survey", {
        responses: TASTES.map(({ id }) => ({ taste: id, score: answers[id] })),
      });
      setProfile(data);
      setLoadError("");
      setSaved(true);
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page font-sans">
      <header className="max-w-2xl">
        <span className="eyebrow">Get started</span>
        <h1 className="page-title">What do you love to eat?</h1>
        <p className="mt-3 text-sm text-muted md:text-base">
          Rate eight tastes and we'll tune your recipe feed to match.
        </p>
      </header>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        {saved ? (
          <section className="card" role="status">
            <h2 className="font-display text-2xl font-bold text-ink">Taste profile saved</h2>
            <p className="mt-2 text-sm text-muted">Your feed now reflects these answers.</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/browse"
                className="rounded-full bg-caramel px-6 py-2.5 text-xs font-semibold text-white hover:bg-caramel/90"
              >
                Browse recipes
              </Link>
              <Button
                variant="ghost"
                onClick={() => {
                  setSaved(false);
                  setStep(0);
                }}
              >
                Retake survey
              </Button>
            </div>
          </section>
        ) : (
          <form className="card" onSubmit={submit}>
            <p className="text-xs font-semibold text-subtle">
              Question {step + 1} of {TASTES.length}
            </p>
            <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full origin-left bg-caramel transition-transform duration-500 motion-reduce:transition-none"
                style={{ transform: `scaleX(${(step + 1) / TASTES.length})` }}
              />
            </div>

            <fieldset ref={question} tabIndex={-1} disabled={saving} className="mt-8 focus:outline-none">
              <legend className="font-display text-2xl font-bold text-ink">
                How much do you enjoy {taste.id} food?
                <span className="mt-1 block font-sans text-sm font-normal text-muted">
                  {taste.hint}
                </span>
              </legend>
              <div className="mt-6 grid gap-2 sm:grid-cols-5">
                {SCORES.map((label, i) => (
                  <label key={label} className="cursor-pointer">
                    <input
                      type="radio"
                      name={taste.id}
                      className="peer sr-only"
                      checked={answers[taste.id] === i + 1}
                      onChange={() => setAnswers({ ...answers, [taste.id]: i + 1 })}
                    />
                    <span className="flex h-full items-center justify-center rounded-2xl bg-surface px-2 py-3 text-center text-xs font-semibold text-ink transition-colors hover:bg-caramel/15 peer-checked:bg-caramel peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel motion-reduce:transition-none">
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {saveError && (
              <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
                {saveError}
              </p>
            )}

            <div className="mt-8 flex justify-between">
              <Button variant="ghost" disabled={step === 0 || saving} onClick={() => goTo(step - 1)}>
                Back
              </Button>
              <Button type="submit" variant="primary" disabled={!answers[taste.id] || saving}>
                {saving ? "Saving..." : last ? "Save my taste" : "Next"}
              </Button>
            </div>
          </form>
        )}

        <TasteProfile
          profile={profile}
          error={loadError}
          onRetry={() => {
            setLoadError("");
            setAttempt(attempt + 1);
          }}
        />
      </div>
    </main>
  );
}
