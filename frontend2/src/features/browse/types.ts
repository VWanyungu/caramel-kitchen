export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface RecipeCard {
  id: string
  slug: string
  title: string
  thumbnail_url: string | null
  dish_category: string | null
  dish_categories?: string[]
  course: string | null
  meal?: string | null
  primary_method: string
  difficulty: Difficulty
  total_time_mins: number
  taste_tags: string[]
  dietary_flags: string[]
  calories: number | null
  avg_rating: number | string | null
  rating_count: number
  cuisine_origin: string[]
  cost?: number | string | null
  estimated_cost?: number | string | null
  is_special?: boolean
  is_premium?: boolean
  is_locked?: boolean
  allergy_alerts?: string[]
  // Additional optional fields for single recipe view details
  video_url?: string | null
  prep_time_mins?: number | null
  cook_time_mins?: number | null
  serving_size?: number | null
  macros?: {
    protein_g?: number
    carbs_g?: number
    fat_g?: number
    fibre_g?: number
  }
  ingredients?: Array<{
    name: string
    quantity?: number
    unit?: string
  }>
  steps?: Array<{
    order?: number
    instruction: string
    tips?: string[]
    images?: Array<{
      src: string
      alt?: string
    }>
  }>
}

export interface RecipeFilters {
  q: string
  category: string
  cuisine: string[]
  difficulty: Difficulty | ''
  dietary: string[]
  minTime: number | undefined
  maxTime: number | undefined
  courses: string[]
  meals: string[]
  cookingMethods: string[]
  cookingTimes: string[]
  tastes: string[]
  accessLevel?: 'free' | 'premium' | ''
}

export const EMPTY_FILTERS: RecipeFilters = {
  q: '',
  category: '',
  cuisine: [],
  difficulty: '',
  dietary: [],
  minTime: undefined,
  maxTime: undefined,
  courses: [],
  meals: [],
  cookingMethods: [],
  cookingTimes: [],
  tastes: [],
  accessLevel: '',
}

export function hasActiveFilters(filters: RecipeFilters): boolean {
  return (
    filters.category !== '' ||
    filters.cuisine.length > 0 ||
    filters.difficulty !== '' ||
    filters.dietary.length > 0 ||
    filters.minTime !== undefined ||
    filters.maxTime !== undefined ||
    filters.courses.length > 0 ||
    filters.meals.length > 0 ||
    filters.cookingMethods.length > 0 ||
    filters.cookingTimes.length > 0 ||
    filters.tastes.length > 0 ||
    Boolean(filters.accessLevel)
  )
}
