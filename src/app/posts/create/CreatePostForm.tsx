"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPostAction, getCloudinaryUploadParamsAction } from "@/lib/actions/posts";
import Editor from "@/components/Editor";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Loader2 } from "lucide-react";

interface Category {
  id: string;
  name: string;
}

interface CreatePostFormProps {
  categories: Category[];
}

export default function CreatePostForm({ categories }: CreatePostFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Handle category checkbox selection
  const handleCategoryToggle = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id]
    );
  };

  // Upload cover image directly to Cloudinary using signed signature
  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageUploading(true);
    setError(null);

    try {
      // 1. Fetch signed parameters from our Server Action
      const signParams = await getCloudinaryUploadParamsAction();

      // 2. Build FormData for Cloudinary
      const cloudinaryData = new FormData();
      cloudinaryData.append("file", file);
      cloudinaryData.append("api_key", signParams.apiKey);
      cloudinaryData.append("timestamp", signParams.timestamp.toString());
      cloudinaryData.append("signature", signParams.signature);
      cloudinaryData.append("folder", signParams.folder);

      // 3. Upload directly to Cloudinary api
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${signParams.cloudName}/image/upload`,
        {
          method: "POST",
          body: cloudinaryData,
        }
      );

      const data = await response.json();

      if (data.secure_url) {
        setCoverImage(data.secure_url);
      } else {
        setError("Image upload failed. Check Cloudinary settings.");
      }
    } catch (err: any) {
      console.error("Cloudinary upload error:", err);
      setError("Failed to upload image. (Are Cloudinary env variables set?)");
    } finally {
      setImageUploading(false);
    }
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError("Please specify a title.");
      return;
    }

    startTransition(async () => {
      const response = await createPostAction(title, content, coverImage, selectedCategories);
      if (response.error) {
        setError(response.error);
      } else {
        setSuccess("Draft post created successfully! Redirecting...");
        setTimeout(() => {
          router.push("/my-posts");
        }, 1500);
      }
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 text-sm">
          {success}
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="title" className="block text-sm font-semibold text-zinc-900">
          Post Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter a catchy title..."
          disabled={isPending}
          className="w-full px-5 py-4 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 text-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all shadow-none"
          required
        />
      </div>

      {/* Cover Image Upload */}
      {/* <div className="space-y-2">
        <label className="block text-sm font-semibold text-zinc-900">Cover Image</label>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-full sm:w-48 h-32 rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden flex items-center justify-center">
            {coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverImage} alt="Cover Preview" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-8 h-8 text-zinc-300" />
            )}
            {imageUploading && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-zinc-900 animate-spin" />
              </div>
            )}
          </div>
          <div className="w-full sm:w-auto">
            <input
              type="file"
              accept="image/*"
              id="cover-upload"
              onChange={handleImageChange}
              disabled={imageUploading || isPending}
              className="hidden"
            />
            <label
              htmlFor="cover-upload"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 cursor-pointer text-sm font-medium transition-colors select-none"
            >
              Choose Cover Image
            </label>
            <p className="mt-2 text-xs text-zinc-400">Supports JPG, PNG or WebP.</p>
          </div>
        </div>
      </div> */}

      {/* Category Choices */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-zinc-900">Categories</label>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => {
            const isSelected = selectedCategories.includes(category.id);
            return (
              <button
                type="button"
                key={category.id}
                onClick={() => handleCategoryToggle(category.id)}
                disabled={isPending}
                className={`px-4 py-1.5 rounded-full border text-xs font-medium transition-colors cursor-pointer ${isSelected
                  ? "bg-zinc-900 border-zinc-900 text-white"
                  : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 hover:bg-zinc-50"
                  }`}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editor component */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-zinc-900">Content</label>
        <Editor content={content} onChange={setContent} />
      </div>

      <div className="flex gap-4 pt-8 border-t border-zinc-200">
        <Button
          type="submit"
          disabled={isPending || imageUploading}
          className="px-8 py-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-sm shadow-none transition-transform"
        >
          {isPending ? "Saving..." : "Save Draft"}
        </Button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-8 py-3 rounded-full bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 transition-colors text-sm font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
