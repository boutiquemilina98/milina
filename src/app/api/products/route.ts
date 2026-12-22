import { NextRequest } from "next/server";
import { getCachedProducts } from "@/lib/cache";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const featured = searchParams.get("featured");
    const rawLimit = searchParams.get("limit");
    const rawPage = searchParams.get("page");
    const parsedLimit = rawLimit ? parseInt(rawLimit, 10) : 24;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 24;
    const parsedPage = rawPage ? parseInt(rawPage, 10) : 1;
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const all = await getCachedProducts({
      category,
      search,
      featured: featured === "true" ? true : featured === "false" ? false : undefined,
      limit: page === 1 ? limit : page * limit,
    });
    const start = (page - 1) * limit;
    const products = all.slice(start, start + limit);

    return Response.json(
      { products, page, limit, hasMore: all.length > start + limit },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  } catch (err) {
    return Response.json({ products: [], error: String(err) }, { status: 500 });
  }
}