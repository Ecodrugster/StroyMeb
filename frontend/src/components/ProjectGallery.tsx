"use client";

import { useState } from "react";
import type { PublicProjectImage } from "@/types";

export function ProjectGallery({
  images,
  fallbackTitle,
}: {
  images: PublicProjectImage[];
  fallbackTitle: string;
}) {
  const safeImages: PublicProjectImage[] =
    images.length > 0
      ? images
      : [
          {
            id: 0,
            image_url: "/images/kitchen.jpg",
            alt: fallbackTitle,
            is_cover: true,
            sort_order: 1,
          },
        ];

  const [activeIdx, setActiveIdx] = useState(0);
  const current = safeImages[activeIdx] ?? safeImages[0];

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-[#E7E2DA] bg-[#F3EFE9]">
        <img
          src={current?.image_url || "/images/kitchen.jpg"}
          alt={current?.alt || fallbackTitle}
          className="aspect-[16/10] w-full object-cover"
        />
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {safeImages.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                idx === activeIdx
                  ? "border-[#8C5A3C]"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <img
                src={img.image_url}
                alt={img.alt || fallbackTitle}
                className="aspect-[16/10] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
