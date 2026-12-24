import { useState, type ChangeEvent, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { apiPost, apiPut, ApiError } from "../../lib/api";
import { Button } from "../ui";
import { errorText, toForm, toPayload, type Recipe, type RecipeForm } from "./recipe";

// Mirrors the allowed values in backend recipes/recipe.ex.
const METHODS = "roasting boiling frying baking grilling steaming sauteing braising slow_cooking pressure_cooking smoking air_frying raw no_cook".split(" ");
const COURSES = "breakfast lunch dinner main side snack dessert beverage brunch appetizer".split(" ");
const MEALS = "breakfast lunch dinner snack brunch dessert beverage".split(" ");
const LEVELS = ["beginner", "intermediate", "advanced"];
const TASTES = "sour sweet tangy spicy savory bitter umami mild".split(" ");
const DIETS = "vegetarian vegan gluten_free dairy_free low_fat low_carb keto high_protein low_sodium diabetic_friendly nut_free halal kosher paleo whole30".split(" ");
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm", "video/mpeg"];
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

const pretty = (v: string) => v.replace(/_/g, " ");
const labelClass = "block text-xs font-semibold text-muted";

type TextKey = {
  [K in keyof RecipeForm]: RecipeForm[K] extends string ? K : never;
}[keyof RecipeForm];

export function RecipeEditor({
  recipe,
  onSaved,
  onClose,
}: {
  recipe?: Recipe;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [id, setId] = useState(recipe?.id);
  const [initial, setInitial] = useState(() => (recipe ? toForm(recipe) : undefined));
  const [form, setForm] = useState(() => toForm(recipe));
  const [busy, setBusy] = useState<"save" | "upload" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const set = <K extends keyof RecipeForm>(key: K, value: RecipeForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const input = (key: TextKey, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={labelClass}>
      {label}
      <input {...props} className="field mt-1.5" value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  const select = (key: TextKey, label: string, options: string[], required = false) => (
    <label className={labelClass}>
      {label}
      <select required={required} className="field mt-1.5 capitalize" value={form[key]} onChange={(e) => set(key, e.target.value)}>
        <option value="">Not set</option>
        {[...new Set([...options, form[key]].filter(Boolean))].map((o) => (
          <option key={o} value={o}>{pretty(o)}</option>
        ))}
      </select>
    </label>
  );

  const checks = (key: "taste_tags" | "dietary_flags", legend: string, options: string[], max = Infinity) => (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {options.map((o) => {
          const on = form[key].includes(o);
          return (
            <label key={o} className="flex items-center gap-2 text-sm capitalize text-ink">
              <input
                type="checkbox"
                className="size-4 accent-caramel"
                checked={on}
                disabled={!on && form[key].length >= max}
                onChange={() => set(key, on ? form[key].filter((v) => v !== o) : [...form[key], o])}
              />
              {pretty(o)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.taste_tags.length) return setError("Pick at least one taste tag.");
    setBusy("save");
    setError("");
    setNotice("");
    try {
      const body = toPayload(form, initial);
      const { data } = id
        ? await apiPut<{ data: Recipe }>(`/admin/recipes/${id}`, body)
        : await apiPost<{ data: Recipe }>("/admin/recipes", body);
      setId(data.id);
      setInitial(form);
      setNotice(id ? "Changes saved." : "Draft created. You can now upload a video.");
      onSaved();
    } catch (err) {
      // Validation errors arrive as { errors: { field: [messages] } }, which ApiError does not keep.
      setError(
        err instanceof ApiError && err.status === 422
          ? "The server rejected this recipe. Check the title, cooking method, taste tags, ingredients and steps."
          : errorText(err),
      );
    } finally {
      setBusy(null);
    }
  };

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !id) return;
    setError("");
    setNotice("");
    if (!VIDEO_TYPES.includes(file.type)) return setError("Use an MP4, MOV, WebM or MPEG video.");
    if (file.size > MAX_VIDEO_BYTES) return setError("The video must be 500 MB or smaller.");
    setBusy("upload");
    try {
      const { data } = await apiPost<{
        data: { presigned_url: string; key: string; cdn_url_after_process: string };
      }>("/admin/videos/presigned-url", {
        filename: file.name,
        content_type: file.type,
        size_bytes: file.size,
      });
      const res = await fetch(data.presigned_url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error("upload failed");
      // Attach directly: /videos/processed is the transcoder's callback and needs a thumbnail we don't have.
      await apiPut(`/admin/recipes/${id}`, { video_url: data.cdn_url_after_process, video_key: data.key });
      const video_url = data.cdn_url_after_process;
      set("video_url", video_url);
      setInitial((i) => i && { ...i, video_url });
      setNotice("Video uploaded and attached.");
      onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const setIngredient = (i: number, patch: object) =>
    set("ingredients", form.ingredients.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  return (
    <form onSubmit={save} className="card space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-ink">{id ? "Edit recipe" : "New recipe"}</h2>
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy !== null}>Close</Button>
      </div>

      <div className="space-y-4">
        {input("title", "Title", { required: true, minLength: 3, maxLength: 255 })}
        <label className={labelClass}>
          Description
          <textarea className="field mt-1.5" rows={3} maxLength={2000} value={form.description} onChange={(e) => set("description", e.target.value)} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {select("primary_method", "Cooking method", METHODS, true)}
          {select("difficulty", "Difficulty", LEVELS)}
          {select("course", "Course", COURSES)}
          {select("meal", id ? "Meal (leave unset to keep current)" : "Meal", MEALS)}
          {input("prep_time_mins", "Prep time (minutes)", { type: "number", min: 0 })}
          {input("cook_time_mins", "Cook time (minutes)", { type: "number", min: 0 })}
          {input("serving_size", "Servings", { type: "number", min: 1, max: 100, required: true })}
          {input("calories", "Calories per serving", { type: "number", min: 0 })}
          {input("dish_categories", "Dish categories (comma separated)")}
          {input("allergens", "Allergens (comma separated)")}
        </div>
      </div>

      {checks("taste_tags", "Taste tags (1 to 4)", TASTES, 4)}
      {checks("dietary_flags", "Dietary", DIETS)}

      <fieldset className="space-y-3">
        <legend className={`${labelClass} mb-2`}>Ingredients</legend>
        {form.ingredients.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[6rem_6rem_1fr_auto]">
            <input required aria-label={`Ingredient ${i + 1} quantity`} placeholder="Qty" className="field" value={row.quantity ?? ""} onChange={(e) => setIngredient(i, { quantity: e.target.value })} />
            <input aria-label={`Ingredient ${i + 1} unit`} placeholder="Unit" className="field" value={row.unit ?? ""} onChange={(e) => setIngredient(i, { unit: e.target.value })} />
            <input required aria-label={`Ingredient ${i + 1} name`} placeholder="Ingredient" className="field order-last col-span-3 sm:order-none sm:col-span-1" value={row.name} onChange={(e) => setIngredient(i, { name: e.target.value })} />
            <Button variant="ghost" size="sm" aria-label={`Remove ingredient ${i + 1}`} disabled={form.ingredients.length === 1} onClick={() => set("ingredients", form.ingredients.filter((_, j) => j !== i))}>
              <X size={16} />
            </Button>
          </div>
        ))}
        <Button variant="ghost" size="sm" icon={<Plus size={14} />} onClick={() => set("ingredients", [...form.ingredients, { name: "", quantity: "", unit: "" }])}>
          Add ingredient
        </Button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className={`${labelClass} mb-2`}>Steps</legend>
        {form.steps.map((step, i) => (
          <div key={i} className="flex items-start gap-2">
            <textarea required rows={2} aria-label={`Step ${i + 1}`} placeholder={`Step ${i + 1}`} className="field" value={step.instruction} onChange={(e) => set("steps", form.steps.map((s, j) => (j === i ? { ...s, instruction: e.target.value } : s)))} />
            <Button variant="ghost" size="sm" aria-label={`Remove step ${i + 1}`} disabled={form.steps.length === 1} onClick={() => set("steps", form.steps.filter((_, j) => j !== i))}>
              <X size={16} />
            </Button>
          </div>
        ))}
        <Button variant="ghost" size="sm" icon={<Plus size={14} />} onClick={() => set("steps", [...form.steps, { order: form.steps.length + 1, instruction: "" }])}>
          Add step
        </Button>
      </fieldset>

      <div className="space-y-4">
        {input("video_url", "Video link (YouTube or hosted URL)")}
        {id ? (
          <label className={labelClass}>
            Or upload a video file (MP4, MOV, WebM, MPEG, up to 500 MB)
            <input type="file" accept={VIDEO_TYPES.join(",")} disabled={busy !== null} onChange={upload} className="mt-2 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-caramel/10 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-caramel" />
          </label>
        ) : (
          <p className="text-xs text-subtle">Save the draft first to upload a video file.</p>
        )}
        {input("thumbnail_url", "Thumbnail URL", { type: "url" })}
      </div>

      <div aria-live="polite" className="text-sm">
        {busy === "upload" && <p className="text-muted">Uploading video. Keep this page open.</p>}
        {error && <p className="text-red-600 dark:text-red-400">{error}</p>}
        {notice && <p className="text-green-700 dark:text-green-400">{notice}</p>}
      </div>

      <Button type="submit" variant="primary" disabled={busy !== null}>
        {busy === "save" ? "Saving…" : id ? "Save changes" : "Create draft"}
      </Button>
    </form>
  );
}
