"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";
import { Camera, ImageUp, Loader2, Search, X } from "lucide-react";
import { trackAnalyticsEvent } from "@/lib/analytics-client";

type VisualSearchProduct = {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  description: string;
  category: string;
};

type VisualSearchResult = {
  product: VisualSearchProduct;
  score: number;
  reasons: string[];
  matchedTags: string[];
};

type VisualSearchResponse = {
  metadata?: {
    fileName: string;
    mimeType: string;
    size: number;
    width: number | null;
    height: number | null;
    aspectRatio: number | null;
    keywords: string[];
    colors: string[];
    categories: string[];
  };
  results?: VisualSearchResult[];
  error?: string;
};

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function formatFileSize(size: number) {
  return `${(size / 1024 / 1024).toFixed(2)} Mo`;
}

export default function VisualSearch() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [results, setResults] = useState<VisualSearchResult[]>([]);
  const [metadata, setMetadata] = useState<VisualSearchResponse["metadata"]>(undefined);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function resetPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    setResults([]);
    setMetadata(undefined);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function analyzeFile(file: File) {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Format image non supporte. Utilisez JPG, PNG ou WebP.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image trop lourde. Taille maximum: 4 Mo.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setIsLoading(true);
    setResults([]);
    setMetadata(undefined);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch("/api/visual-search", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json().catch(() => ({}))) as VisualSearchResponse;

      if (!response.ok || !data.results) {
        throw new Error(data.error || "Analyse visuelle indisponible.");
      }

      setResults(data.results);
      setMetadata(data.metadata);
      trackAnalyticsEvent("visual_search", {
        file_type: file.type,
        file_size: file.size,
        result_count: data.results.length,
        top_product_id: data.results[0]?.product.id ?? null,
        top_score: data.results[0]?.score ?? null,
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Analyse visuelle indisponible."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void analyzeFile(file);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void analyzeFile(file);
    }
  }

  return (
    <section className="mt-8 rounded-[2.2rem] border border-cyan-300/15 bg-[#06111f]/92 p-6 shadow-[0_24px_70px_rgba(2,6,23,0.32)] md:p-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="lux-kicker">Visual search</p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            Recherche visuelle produit
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
            Uploadez une image. Le moteur local analyse nom, format, dimensions, couleurs et tags
            pour proposer des produits similaires du catalogue.
          </p>
        </div>
        <div className="rounded-[1.3rem] border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-slate-400">
          JPG, PNG, WebP - max {formatFileSize(MAX_FILE_SIZE)}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative flex min-h-72 flex-col items-center justify-center rounded-[1.8rem] border border-dashed p-6 text-center transition ${
            isDragging
              ? "border-cyan-300 bg-cyan-300/10"
              : "border-white/15 bg-white/[0.04]"
          }`}
        >
          {previewUrl ? (
            <>
              <div className="relative h-56 w-full overflow-hidden rounded-[1.4rem] border border-white/10 bg-white">
                <Image src={previewUrl} alt="Preview recherche visuelle" fill className="object-contain" />
              </div>
              <button
                type="button"
                onClick={resetPreview}
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/80 text-white"
                aria-label="Supprimer l'image"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-100">
                <ImageUp size={26} aria-hidden="true" />
              </div>
              <p className="text-lg font-semibold text-white">Glissez une image ici</p>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
                Exemple demonstrable : renommez une image en
                {" "}
                <span className="text-slate-200">black-headphones.jpg</span>
                {" "}ou{" "}
                <span className="text-slate-200">blue-watch.png</span>.
              </p>
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            <Camera size={18} aria-hidden="true" />
            Choisir une image
          </button>

          {selectedFile ? (
            <p className="mt-3 text-xs text-slate-500">
              {selectedFile.name} - {formatFileSize(selectedFile.size)}
            </p>
          ) : null}
        </div>

        <div className="rounded-[1.8rem] border border-white/10 bg-[#030915]/80 p-5">
          {isLoading ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-slate-300">
              <Loader2 className="mb-3 animate-spin text-cyan-200" size={28} aria-hidden="true" />
              Analyse locale de l'image...
            </div>
          ) : error ? (
            <div className="rounded-[1.4rem] border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-100">
              {error}
            </div>
          ) : results.length > 0 ? (
            <div>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">Produits similaires</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {metadata?.width && metadata.height
                      ? `${metadata.width}x${metadata.height}px`
                      : "Dimensions non detectees"}
                  </p>
                </div>
                <Search className="text-cyan-200" size={20} aria-hidden="true" />
              </div>

              <div className="space-y-3">
                {results.map((result) => (
                  <Link
                    key={result.product.id}
                    href={`/products/${result.product.id}`}
                    onClick={() =>
                      trackAnalyticsEvent("visual_search_result_click", {
                        product_id: result.product.id,
                        product_name: result.product.name,
                        score: result.score,
                      })
                    }
                    className="grid gap-4 rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-3 transition hover:border-cyan-300/30 hover:bg-white/[0.07] sm:grid-cols-[5.5rem_1fr]"
                  >
                    <div className="relative h-24 overflow-hidden rounded-[1rem] bg-white">
                      <Image
                        src={result.product.imageUrl}
                        alt={result.product.name}
                        fill
                        className="object-cover"
                        sizes="96px"
                      />
                    </div>
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.22em] text-cyan-200">
                            {result.product.category}
                          </p>
                          <p className="mt-1 font-semibold text-white">{result.product.name}</p>
                        </div>
                        <span className="rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-100">
                          {Math.round(result.score * 100)}%
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-400">
                        {result.reasons.join(", ")}
                      </p>
                      {result.matchedTags.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {result.matchedTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-white/10 px-2 py-1 text-[11px] text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center text-center text-slate-400">
              <Search className="mb-3 text-slate-500" size={28} aria-hidden="true" />
              <p className="text-sm">Les resultats apparaitront ici apres upload.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
