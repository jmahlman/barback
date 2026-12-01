import "server-only";
import { db } from "@/lib/db";

/**
 * The pages a signed-in person can read offline: the Bar page, Inventory, the
 * recipe book and every recipe in it. Handed to the service worker so it can
 * save them all ahead of time. See src/app/sw.js/route.ts.
 */
export async function offlinePages(userId: string): Promise<string[]> {
  const recipes = await db.recipe.findMany({ where: { userId }, select: { id: true } });
  return ["/", "/inventory", "/recipes", ...recipes.map((r) => `/recipes/${r.id}`)];
}
