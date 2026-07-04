"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useDebounce } from "use-debounce";

interface SearchAndFilterProps {
  categories: { id: string; name: string; slug: string }[];
}

export function SearchAndFilter({ categories }: SearchAndFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const initialQ = searchParams.get("q") || "";
  const currentCategory = searchParams.get("category") || "";

  const [searchTerm, setSearchTerm] = useState(initialQ);
  const [debouncedSearch] = useDebounce(searchTerm, 500);

  useEffect(() => {
    const currentQ = searchParams.get("q") || "";
    // Break infinite render loop by only updating if the debounced search actually differs from URL
    if (debouncedSearch === currentQ) return;

    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearch) {
      params.set("q", debouncedSearch);
      params.set("page", "1"); // reset page on new search
    } else {
      params.delete("q");
    }
    router.replace(`/?${params.toString()}`);
  }, [debouncedSearch, router, searchParams]);

  const handleCategoryChange = (slug: string) => {
    const params = new URLSearchParams(searchParams);
    if (currentCategory === slug) {
      params.delete("category"); // toggle off
    } else {
      params.set("category", slug);
    }
    params.set("page", "1");
    router.replace(`/?${params.toString()}`);
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 mb-12 w-full justify-between items-start md:items-center">
      <div className="relative w-full md:max-w-md">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-zinc-400" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-2.5 rounded-full bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-zinc-900 transition-all text-sm"
          placeholder="Search articles..."
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleCategoryChange(cat.slug)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors border ${
              currentCategory === cat.slug
                ? "bg-zinc-900 border-zinc-900 text-white"
                : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
}

export function PaginationControls({ currentPage, totalPages }: PaginationControlsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  const handlePage = (page: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", page.toString());
    router.push(`/?${params.toString()}`);
  };

  return (
    <div className="flex items-center justify-center gap-4 mt-16 pb-10">
      <button
        onClick={() => handlePage(currentPage - 1)}
        disabled={currentPage <= 1}
        className="px-5 py-2 rounded-full border border-zinc-200 bg-white text-zinc-600 font-medium hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
      >
        Previous
      </button>
      <span className="text-zinc-500 font-medium text-sm">
        Page {currentPage} of {totalPages}
      </span>
      <button
        onClick={() => handlePage(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="px-5 py-2 rounded-full border border-zinc-200 bg-white text-zinc-600 font-medium hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
      >
        Next
      </button>
    </div>
  );
}
