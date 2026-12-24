export interface Reply {
  text: string;
  recipeIds: string[];
  tip?: string;
}

/** History stores the raw model text, often JSON; mirrors parse_ai_response in ai_controller.ex. */
export function parseReply(raw: string): Reply {
  try {
    const json = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
      reply?: unknown;
      recipe_ids?: unknown;
      tip?: unknown;
    };
    if (typeof json?.reply === "string") {
      return {
        text: json.reply,
        recipeIds: Array.isArray(json.recipe_ids)
          ? json.recipe_ids.filter((id): id is string => typeof id === "string")
          : [],
        tip: typeof json.tip === "string" ? json.tip : undefined,
      };
    }
  } catch {
    // plain text reply
  }
  return { text: raw, recipeIds: [] };
}
