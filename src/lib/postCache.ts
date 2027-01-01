// In-memory cache of posts already fetched for the lists (homepage,
// category pages, search). The post route's loader reads from here first,
// so opening a post the user already sees does not wait on a network fetch
// and the view-transition slide starts immediately.
const cache = new Map<string, any>();

export function cachePosts(posts: any[] | null | undefined) {
  if (!posts) return;
  for (const p of posts) {
    if (p?.id) cache.set(String(p.id), p);
    // Pre-decode the cover so opening the post does not pay the image
    // decode cost while the slide animation is running.
    if (p?.cover_image_url) {
      const img = new Image();
      img.src = p.cover_image_url;
    }
  }
}

export function cachePost(post: any | null | undefined) {
  if (post?.id) cache.set(String(post.id), post);
}

export function getCachedPost(id: string | null | undefined): any | null {
  if (!id) return null;
  return cache.get(String(id)) ?? null;
}

export function removeCachedPost(id: string | null | undefined) {
  if (id) cache.delete(String(id));
}
