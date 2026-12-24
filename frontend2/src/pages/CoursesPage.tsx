import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { apiDelete, apiGet } from "../lib/api";
import { Button } from "../components/ui";
import { CourseForm } from "../components/courses/CourseForm";
import { RecipeName } from "../components/courses/RecipeName";
import { COURSE_KEYS, courseLabel, type Menu } from "../components/courses/shared";

type Screen = { mode: "list" } | { mode: "view"; menu: Menu } | { mode: "form"; menu?: Menu };

const formatDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString(undefined, { dateStyle: "medium" });

const meta = (menu: Menu) =>
  [menu.event_date && formatDate(menu.event_date), `${menu.guest_count ?? 4} guests`]
    .filter(Boolean)
    .join(" · ");

export function CoursesPage() {
  const [screen, setScreen] = useState<Screen>({ mode: "list" });
  const [menus, setMenus] = useState<Menu[]>();
  const [loadError, setLoadError] = useState(false);
  const [version, setVersion] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiGet<{ data: Menu[] }>("/courses")
      .then(({ data }) => {
        if (cancelled) return;
        setMenus(data);
        setLoadError(false);
      })
      .catch(() => !cancelled && setLoadError(true));
    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = () => {
    setMenus(undefined);
    setLoadError(false);
    setVersion((v) => v + 1);
  };

  const showList = () => {
    setDeleteError("");
    setScreen({ mode: "list" });
  };

  const remove = async (menu: Menu) => {
    if (!window.confirm(`Delete “${menu.name}”? This can’t be undone.`)) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await apiDelete(`/courses/${menu.id}`);
      showList();
      reload();
    } catch {
      setDeleteError("Couldn’t delete this course meal. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="page">
      <span className="eyebrow">Course builder</span>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="page-title">Courses</h1>
        {screen.mode === "list" && (
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setScreen({ mode: "form" })}>
            New course meal
          </Button>
        )}
      </div>
      <p className="mt-3 max-w-xl text-sm text-muted">
        Plan a meal from pre-starter to after-meal, one recipe at a time.
      </p>

      {screen.mode === "form" && (
        <CourseForm
          menu={screen.menu}
          onCancel={showList}
          onSaved={() => {
            showList();
            reload();
          }}
        />
      )}

      {screen.mode === "view" && (
        <article className="card mt-10">
          <Button variant="ghost" size="sm" icon={<ArrowLeft size={14} />} onClick={showList}>
            All courses
          </Button>
          <h2 className="mt-4 break-words font-display text-3xl font-bold">{screen.menu.name}</h2>
          <p className="mt-1 text-sm text-muted">{meta(screen.menu)}</p>
          {screen.menu.notes && (
            <p className="mt-4 whitespace-pre-wrap break-words text-sm">{screen.menu.notes}</p>
          )}

          {(() => {
            const courses = screen.menu.courses ?? {};
            const keys = [...new Set([...COURSE_KEYS, ...Object.keys(courses)])].filter((k) => courses[k]?.length);
            if (!keys.length) return <p className="mt-6 text-sm text-muted">No recipes added yet.</p>;
            return keys.map((key) => (
              <section key={key} className="mt-6">
                <h3 className="eyebrow">{courseLabel(key)}</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {courses[key].map((id) => (
                    <li key={id}>
                      <Link to={`/recipes/${id}`} className="hover:text-caramel">
                        <RecipeName id={id} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ));
          })()}

          {deleteError && <p role="alert" className="mt-6 text-sm text-red-600">{deleteError}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setScreen({ mode: "form", menu: screen.menu })}>
              Edit
            </Button>
            <Button variant="ghost" disabled={deleting} onClick={() => remove(screen.menu)}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </article>
      )}

      {screen.mode === "list" &&
        (loadError ? (
          <div className="card mt-10" role="alert">
            <p className="text-sm text-red-600">Couldn’t load your course meals.</p>
            <Button className="mt-4" onClick={reload}>Try again</Button>
          </div>
        ) : !menus ? (
          <p role="status" className="mt-10 text-sm text-muted">Loading your course meals…</p>
        ) : !menus.length ? (
          <div className="card mt-10 text-center">
            <h2 className="font-display text-xl font-bold">No course meals yet</h2>
            <p className="mt-2 text-sm text-muted">Create your first to plan a dinner or event.</p>
          </div>
        ) : (
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {menus.map((menu) => (
              <li key={menu.id} className="reveal">
                <button
                  type="button"
                  onClick={() => setScreen({ mode: "view", menu })}
                  className="card h-full w-full cursor-pointer text-left transition-colors hover:border-caramel/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel"
                >
                  <span className="block break-words font-display text-xl font-bold">{menu.name}</span>
                  <span className="mt-2 block text-sm text-muted">{meta(menu)}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
    </main>
  );
}
