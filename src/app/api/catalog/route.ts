// src/app/api/catalog/route.ts
import { NextResponse } from "next/server";
import { fetchCategories, fetchProducts } from "@/lib/repositories/catalog";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get("channel");
    const room = searchParams.get("room");

    const [categories, products] = await Promise.all([
      fetchCategories(),
      fetchProducts(),
    ]);

    const filteredProducts = products.filter((p) => {
      if (channel && channel !== "all" && p.channel !== "both" && p.channel !== channel) {
        return false;
      }
      if (room && !p.roomTags.some((r) => r.toLowerCase() === room.toLowerCase())) {
        return false;
      }
      return true;
    });

    return NextResponse.json({
      categories,
      products: filteredProducts,
    });
  } catch (error) {
    console.error("GET /api/catalog failed:", error);
    return NextResponse.json(
      { error: "Failed to load catalog." },
      { status: 500 }
    );
  }
}
