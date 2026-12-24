export interface Menu {
  id: string;
  name: string;
  courses: Record<string, string[]> | null;
  notes: string | null;
  event_date: string | null;
  guest_count: number | null;
}

export const COURSE_KEYS = ["pre_starter", "starter", "soup", "salad", "main", "dessert", "after_meal"];

export const courseLabel = (key: string) =>
  (key.charAt(0).toUpperCase() + key.slice(1)).replace("_", "-");
