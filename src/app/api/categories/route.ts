import { getCachedCategories } from "@/lib/cache";

export async function GET() {
  try {
    const categories = await getCachedCategories();
    return Response.json(
      { categories },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (err) {
    return Response.json({ categories: [], error: String(err) }, { status: 500 });
  }
}