import { useEffect, type RefObject } from 'react';
import { galleryPageSize } from './engine/discoveryGallery';
import type { TourDestination } from './engine/tourCatalog';
import type { DiscoveryScene } from './engine/tourScene';

// One page of rendered frames, about 6 MiB. Reopening a flyby or changing
// filters can reuse them without another GPU readback.
const frames = new Map<string, ImageData>();

export function useFlybyPreviews(
  scene: DiscoveryScene | undefined,
  grid: RefObject<HTMLDivElement | null>,
  page: readonly TourDestination[],
) {
  useEffect(() => {
    const root = grid.current;
    if (!scene || !root) return;
    const tiles = root.querySelectorAll<HTMLCanvasElement>('canvas[data-flyby]:not([data-ready])');
    if (!tiles.length) return;
    const stops = new Map(page.map((stop) => [stop.id, stop]));
    const preview = scene.createPreviewScene();
    const visible = new Set<HTMLCanvasElement>();
    let raf = 0;
    let loading: TourDestination | undefined;
    let deadline = 0;

    // One visible tile per frame. Retry while a surface map loads, but
    // don't let a missing texture block the rest of the gallery.
    const draw = () => {
      raf = 0;
      const tile = visible.values().next().value;
      if (!tile) return;
      const stop = stops.get(tile.dataset.flyby!)!;
      try {
        let image = frames.get(stop.id);
        if (!image) {
          if (loading !== stop) {
            loading = stop;
            deadline = performance.now() + 10000;
            preview.show(stop);
          }
          // Match the atlas's wide crop around the flyby camera's optical axis.
          image = preview.capture(Math.round(tile.height * 2.6), tile.height, 0, 'Steady');
          if (!image && performance.now() < deadline) {
            raf = requestAnimationFrame(draw);
            return;
          }
          if (image) {
            frames.set(stop.id, image);
            if (frames.size > galleryPageSize) frames.delete(frames.keys().next().value!);
          }
        }
        if (image) {
          const center = stop.kind === 'moon' || stop.planet?.circumbinary ? 0.56 : 0.66;
          const x = Math.round(center * image.width - tile.width / 2);
          const ctx = tile.getContext('2d');
          if (ctx) {
            ctx.putImageData(image, -x, 0);
            tile.dataset.ready = 'true';
          }
        }
      } catch {
        // Titles and controls still work when a preview is unavailable.
      }
      visible.delete(tile);
      observer.unobserve(tile);
      if (visible.size) raf = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const tile = entry.target as HTMLCanvasElement;
        if (entry.isIntersecting) visible.add(tile);
        else visible.delete(tile);
      }
      if (!raf && visible.size) raf = requestAnimationFrame(draw);
    }, { root });
    tiles.forEach((tile) => observer.observe(tile));
    return () => {
      observer.disconnect();
      observer.takeRecords();
      cancelAnimationFrame(raf);
      preview.dispose();
    };
  }, [scene, grid, page]);
}
