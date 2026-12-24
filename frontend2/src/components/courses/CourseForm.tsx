import { useState } from "react";
import { X } from "lucide-react";
import { apiGet, apiPost, apiPut } from "../../lib/api";
import { Button } from "../ui";
import { RecipeName } from "./RecipeName";
import { COURSE_KEYS, courseLabel, type Menu } from "./shared";

interface Props {
  menu?: Menu;
  onSaved: () => void;
  onCancel: () => void;
}

const labelClass = "mb-1.5 block text-xs font-semibold text-muted";

export function CourseForm({ menu, onSaved, onCancel }: Props) {
  const [courses, setCourses] = useState<Record<string, string[]>>(menu?.courses ?? {});
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [target, setTarget] = useState("main");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; title: string }[]>();
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const keys = [...new Set([...COURSE_KEYS, ...Object.keys(courses)])];
  const filled = keys.filter((key) => courses[key]?.length);

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await apiGet<{ data: { id: string; title: string }[] }>("/recipes/search", {
        q: query.trim(),
        limit: 8,
      });
      setResults(res.data);
    } catch {
      setResults(undefined);
      setSearchError("Recipe search is unavailable right now.");
    } finally {
      setSearching(false);
    }
  };

  const add = (id: string, title: string) => {
    setTitles((t) => ({ ...t, [id]: title }));
    setCourses((c) => (c[target]?.includes(id) ? c : { ...c, [target]: [...(c[target] ?? []), id] }));
  };

  const remove = (key: string, id: string) =>
    setCourses((c) => ({ ...c, [key]: c[key].filter((x) => x !== id) }));

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)), courses };
    setSaving(true);
    setError("");
    try {
      if (menu) await apiPut(`/courses/${menu.id}`, body);
      else await apiPost("/courses", body);
      onSaved();
    } catch {
      setError("We couldn’t confirm the save. Check your courses list before trying again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mt-10 space-y-6">
      <h2 className="font-display text-2xl font-bold">{menu ? "Edit course meal" : "New course meal"}</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="sm:col-span-3">
          <span className={labelClass}>Name</span>
          <input name="name" required maxLength={150} autoFocus defaultValue={menu?.name} className="field" />
        </label>
        <label>
          <span className={labelClass}>Event date</span>
          <input name="event_date" type="date" defaultValue={menu?.event_date ?? ""} className="field" />
        </label>
        <label>
          <span className={labelClass}>Guests</span>
          <input name="guest_count" type="number" min={1} defaultValue={menu?.guest_count ?? 4} required className="field" />
        </label>
        <label className="sm:col-span-3">
          <span className={labelClass}>Notes</span>
          <textarea name="notes" rows={3} defaultValue={menu?.notes ?? ""} className="field" />
        </label>
      </div>

      <fieldset className="space-y-4">
        <legend className="font-display text-lg font-bold">Recipes</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
          <label>
            <span className={labelClass}>Add to course</span>
            <select value={target} onChange={(e) => setTarget(e.target.value)} className="field">
              {keys.map((key) => (
                <option key={key} value={key}>{courseLabel(key)}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Search recipes</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                search();
              }}
              className="field"
            />
          </label>
          <Button onClick={search} disabled={searching || !query.trim()}>
            {searching ? "Searching…" : "Search"}
          </Button>
        </div>

        {searchError && <p role="alert" className="text-sm text-red-600">{searchError}</p>}
        {results?.length === 0 && <p role="status" className="text-sm text-muted">No recipes found.</p>}
        {!!results?.length && (
          <ul className="space-y-1">
            {results.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-2">
                <span className="min-w-0 truncate text-sm">{r.title}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => add(r.id, r.title)}
                  disabled={courses[target]?.includes(r.id)}
                  aria-label={`Add ${r.title} to ${courseLabel(target)}`}
                >
                  {courses[target]?.includes(r.id) ? "Added" : "Add"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {filled.map((key) => (
          <div key={key}>
            <h3 className="eyebrow">{courseLabel(key)}</h3>
            <ul className="mt-2 space-y-1">
              {courses[key].map((id) => (
                <li key={id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate"><RecipeName id={id} title={titles[id]} /></span>
                  <Button variant="ghost" size="sm" onClick={() => remove(key, id)} aria-label={`Remove recipe from ${courseLabel(key)}`}>
                    <X size={14} />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </fieldset>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Saving…" : "Save course meal"}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
      </div>
    </form>
  );
}
