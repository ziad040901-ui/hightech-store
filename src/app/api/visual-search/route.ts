import { NextResponse } from "next/server";
import {
  VISUAL_SEARCH_ALLOWED_TYPES,
  VISUAL_SEARCH_MAX_FILE_SIZE,
  analyzeVisualSearchImage,
} from "@/lib/visual-search";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "FormData invalide." }, { status: 400 });
  }

  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json({ error: "Le champ image est requis." }, { status: 400 });
  }

  if (!VISUAL_SEARCH_ALLOWED_TYPES.includes(image.type)) {
    return NextResponse.json(
      { error: "Format image non supporte. Utilisez JPG, PNG ou WebP." },
      { status: 415 }
    );
  }

  if (image.size > VISUAL_SEARCH_MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Image trop lourde. Taille maximum: 4 Mo." },
      { status: 413 }
    );
  }

  try {
    const result = await analyzeVisualSearchImage(image);

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur pendant l'analyse visuelle.",
      },
      { status: 500 }
    );
  }
}
