import type { RecipeCard } from "../../features/browse/types";

export interface VideoCard {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  duration_mins?: number;
  duration_secs?: number | null;
  youtube_video_id?: string | null;
}

export interface CollectionItem {
  id: string;
  item_type: "recipe" | "video";
  position: number;
  notes?: string;
  recipe?: RecipeCard;
  video?: VideoCard;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  is_public: boolean;
  is_curated: boolean;
  is_premium: boolean;
  is_locked?: boolean;
  is_seasonal: boolean;
  season_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  save_count: number;
  is_saved?: boolean;
  total_items?: number;
  items?: CollectionItem[];
}
