import { useState } from "react";
import { ImageOff } from "lucide-react";

/** Reset image failure state when a card receives a different URL. */
export function Thumbnail(props: { src: string; alt: string; loading?: "eager" | "lazy" }) {
  return <ThumbnailImage key={props.src} {...props} />;
}

function ThumbnailImage({ src, alt, loading = "lazy" }: { src: string; alt: string; loading?: "eager" | "lazy" }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div role="img" aria-label={`Thumbnail unavailable: ${alt}`} className="absolute inset-0 flex items-center justify-center bg-surface-2 text-subtle"><ImageOff aria-hidden className="h-8 w-8" strokeWidth={1.25} /></div>;
  }
  return <img ref={image => { if (image?.complete && image.naturalWidth === 0) setFailed(true); }} src={src} alt={alt} loading={loading} width={1280} height={720} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />;
}