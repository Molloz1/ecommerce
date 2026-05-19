"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props {
  defaultValue?: string;
  placeholder?: string;
}

export function SemanticSearchBar({ defaultValue = "", placeholder = "Search anything…" }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isImageSearching, setIsImageSearching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── text search ────────────────────────────────────────────────────────────
  const handleTextSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    startTransition(() => {
      router.push(`/marketplace?q=${encodeURIComponent(query.trim())}&mode=semantic`);
    });
  };

  // ── image upload ───────────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  // ── reverse image search ───────────────────────────────────────────────────
  const handleImageSearch = async () => {
    if (!imageFile) return;
    setIsImageSearching(true);

    try {
      const form = new FormData();
      form.append("image", imageFile);

      const res = await fetch("/api/search/image", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Image search failed");
      }

      const results = (data.results as { id: string }[]) ?? [];
      if (results.length === 0) {
        router.push("/marketplace?mode=image");
        return;
      }

      const ids = results.map((r) => r.id).join(",");
      router.push(`/marketplace?imageResults=${ids}&mode=image`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Image search failed. Please try again.");
    } finally {
      setIsImageSearching(false);
    }
  };

  const isLoading = isPending || isImageSearching;

  return (
    <div className="w-full space-y-2">
      {/* Text search form */}
      <form onSubmit={handleTextSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="pl-9 pr-4"
            disabled={isLoading}
          />
        </div>

        <Button type="submit" disabled={!query.trim() || isLoading}>
          {isPending ? <Loader2 className="size-4 animate-spin" /> : "Search"}
        </Button>

        {/* Image upload trigger */}
        <Button
          type="button"
          variant="outline"
          title="Search by image"
          onClick={() => fileRef.current?.click()}
          disabled={isLoading}
        >
          <Camera className="size-4" />
        </Button>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </form>

      {/* Image preview + search trigger */}
      {preview && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Search image" className="size-12 rounded object-cover" />
          <span className="flex-1 text-sm text-muted-foreground">
            Searching by image…
          </span>
          <Button
            size="sm"
            onClick={handleImageSearch}
            disabled={isImageSearching}
          >
            {isImageSearching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Find similar"
            )}
          </Button>
          <Button size="icon" variant="ghost" onClick={clearImage} className="size-7">
            <X className="size-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}