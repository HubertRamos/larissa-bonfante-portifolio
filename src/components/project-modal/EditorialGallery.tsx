import { Maximize2 } from "lucide-react";
import type { NormalizedMediaItem } from "./mediaHelpers";

export type EditorialGalleryVariant = "final" | "palette" | "materials" | "sketches";

interface EditorialGalleryProps {
  items: NormalizedMediaItem[];
  variant: EditorialGalleryVariant;
  sectionLabel: string;
  grayscale?: boolean;
  onSelectImage: (items: NormalizedMediaItem[], index: number, label: string) => void;
}

interface GalleryFigureProps {
  item: NormalizedMediaItem;
  index: number;
  items: NormalizedMediaItem[];
  sectionLabel: string;
  variant: EditorialGalleryVariant;
  grayscale: boolean;
  className?: string;
  onSelectImage: (items: NormalizedMediaItem[], index: number, label: string) => void;
}

function GalleryFigure({
  item,
  index,
  items,
  sectionLabel,
  variant,
  grayscale,
  className = "",
  onSelectImage,
}: GalleryFigureProps) {
  const isSketch = variant === "sketches";
  const isMaterial = variant === "materials";

  return (
    <figure className={`group flex flex-col gap-3.5 ${className}`}>
      <button
        type="button"
        onClick={() => onSelectImage(items, index, sectionLabel)}
        aria-label={`Ampliar ${item.alt}`}
        className={`relative block w-full overflow-hidden rounded-xl border border-white/10 text-left transition-[border-color,transform] duration-300 ease-out hover:border-white/28 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4 ${
          isSketch ? "bg-[#0B0B0B]" : "bg-[#0A0A0A]"
        } cursor-zoom-in`}
      >
        <img
          src={item.src}
          alt={item.alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`block h-auto w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.015] ${
            grayscale ? "grayscale contrast-[1.05]" : ""
          }`}
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#050505]/75 text-[#FAFAFA] opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
        </span>
      </button>

      {isMaterial ? (
        <figcaption className="flex flex-col gap-2.5 border-t border-white/10 pt-3.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium tracking-[0.18em] text-[#737373] uppercase">
              Material
            </span>
            <span
              className={`font-display text-xl leading-snug tracking-[-0.01em] md:text-2xl ${
                item.materialName
                  ? "text-[#FAFAFA]"
                  : "italic text-[#666666]"
              }`}
            >
              {item.materialName || "Nome do material"}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-medium tracking-[0.18em] text-[#737373] uppercase">
              Composição
            </span>
            <span
              className={`text-xs leading-[1.6] md:text-sm ${
                item.composition ? "text-[#C4C4C4]" : "italic text-[#666666]"
              }`}
            >
              {item.composition || "Ex: poliéster, elastano"}
            </span>
          </div>

          {(item.details || item.caption) && (
            <p className="text-xs leading-[1.6] text-[#8A8A8A]">
              {item.details || item.caption}
            </p>
          )}
        </figcaption>
      ) : (
        item.caption && (
          <figcaption className="px-0.5 text-xs leading-[1.6] text-[#8A8A8A]">
            {item.caption}
          </figcaption>
        )
      )}
    </figure>
  );
}

/**
 * Dynamic aspect-ratio-preserving editorial gallery.
 * Adapts layout automatically for 1, 2, 3, 4, or 5+ images without cropping,
 * empty placeholders, tiny thumbnails, or duplicated items.
 */
export function EditorialGallery({
  items,
  variant,
  sectionLabel,
  grayscale = false,
  onSelectImage,
}: EditorialGalleryProps) {
  const count = items.length;
  if (count === 0) return null;

  // 1 image: generous featured presentation respecting natural proportions
  if (count === 1) {
    const maxWidthClass =
      variant === "final"
        ? "max-w-5xl"
        : variant === "palette"
          ? "max-w-4xl"
          : "max-w-4xl";

    return (
      <div className={`mx-auto w-full ${maxWidthClass}`}>
        <GalleryFigure
          item={items[0]}
          index={0}
          items={items}
          sectionLabel={sectionLabel}
          variant={variant}
          grayscale={grayscale}
          onSelectImage={onSelectImage}
        />
      </div>
    );
  }

  // 2 images: balanced side-by-side editorial pair (stacked vertically on mobile)
  if (count === 2) {
    return (
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-8">
        {items.map((item, index) => (
          <GalleryFigure
            key={item.id}
            item={item}
            index={index}
            items={items}
            sectionLabel={sectionLabel}
            variant={variant}
            grayscale={grayscale}
            onSelectImage={onSelectImage}
          />
        ))}
      </div>
    );
  }

  // 3 images: balanced 3-up spread for lookbook final photos, or 1 lead + 2 below for sheets/materials
  if (count === 3) {
    if (variant === "final") {
      return (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-3 md:gap-7">
          {items.map((item, index) => (
            <GalleryFigure
              key={item.id}
              item={item}
              index={index}
              items={items}
              sectionLabel={sectionLabel}
              variant={variant}
              grayscale={grayscale}
              onSelectImage={onSelectImage}
            />
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-6 md:gap-8">
        <div className="mx-auto w-full max-w-5xl">
          <GalleryFigure
            item={items[0]}
            index={0}
            items={items}
            sectionLabel={sectionLabel}
            variant={variant}
            grayscale={grayscale}
            onSelectImage={onSelectImage}
          />
        </div>
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 md:gap-8">
          {items.slice(1).map((item, offset) => (
            <GalleryFigure
              key={item.id}
              item={item}
              index={offset + 1}
              items={items}
              sectionLabel={sectionLabel}
              variant={variant}
              grayscale={grayscale}
              onSelectImage={onSelectImage}
            />
          ))}
        </div>
      </div>
    );
  }

  // 4 images: balanced 2x2 editorial spread preserving every image's natural aspect ratio
  if (count === 4) {
    return (
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 md:gap-8">
        {items.map((item, index) => (
          <GalleryFigure
            key={item.id}
            item={item}
            index={index}
            items={items}
            sectionLabel={sectionLabel}
            variant={variant}
            grayscale={grayscale}
            onSelectImage={onSelectImage}
          />
        ))}
      </div>
    );
  }

  // 5+ images: adaptive multi-column editorial masonry (keeps legibility & natural proportions)
  const columnsClass =
    variant === "palette" || variant === "materials"
      ? count <= 6
        ? "columns-1 gap-6 md:columns-2 md:gap-8"
        : "columns-1 gap-6 sm:columns-2 lg:columns-3 lg:gap-7"
      : "columns-1 gap-6 sm:columns-2 lg:columns-3 lg:gap-7";

  return (
    <div className={columnsClass}>
      {items.map((item, index) => (
        <GalleryFigure
          key={item.id}
          item={item}
          index={index}
          items={items}
          sectionLabel={sectionLabel}
          variant={variant}
          grayscale={grayscale}
          className="mb-6 break-inside-avoid md:mb-8"
          onSelectImage={onSelectImage}
        />
      ))}
    </div>
  );
}
