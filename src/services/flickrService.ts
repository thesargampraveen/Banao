import NetInfo from '@react-native-community/netinfo';
import { FlickrPhoto, FlickrApiResponse, PlaceholderPhoto } from '../types';
import { CacheService } from './cacheService';

const FLICKR_API_URL =
  'https://api.flickr.com/services/rest/?method=flickr.photos.getRecent&per_page=20&page=1&api_key=6f102c62f41998d151e5a1b48713cf13&format=json&nojsoncallback=1&extras=url_s';

const PLACEHOLDER_API_URL = 'https://jsonplaceholder.typicode.com/photos';

/**
 * Flickr Service for fetching photos with offline support
 * Implements Instagram-like feed behavior:
 * 1. Load from cache first (instant display)
 * 2. Fetch fresh data in background
 * 3. Only update UI if data actually changed
 */
export class FlickrService {
  /**
   * Fetch recent photos from Flickr API
   */
  static async fetchRecentPhotos(): Promise<FlickrPhoto[]> {
    try {
      const response = await fetch(FLICKR_API_URL);
      const data: FlickrApiResponse = await response.json();

      if (data.stat === 'ok') {
        console.log('[Flickr] Fetched', data.photos.photo.length, 'photos');
        return data.photos.photo;
      } else {
        console.error('[Flickr] API Error:', data.msg);
        return [];
      }
    } catch (error) {
      console.error('[Flickr] Fetch error:', error);
      throw error;
    }
  }

  /**
   * Fetch placeholder photos from JSONPlaceholder API (fallback)
   */
  static async fetchPlaceholderPhotos(): Promise<FlickrPhoto[]> {
    try {
      const response = await fetch(PLACEHOLDER_API_URL);
      const data: PlaceholderPhoto[] = await response.json();

      // Transform placeholder data to match FlickrPhoto format
      const transformed: FlickrPhoto[] = data.slice(0, 20).map((photo) => ({
        id: String(photo.id),
        owner: 'placeholder',
        secret: 'placeholder',
        server: 'placeholder',
        farm: 1,
        title: photo.title,
        ispublic: 1,
        isfriend: 0,
        isfamily: 0,
        url_s: photo.thumbnailUrl,
        height_s: 150,
        width_s: 150,
      }));

      console.log('[Flickr] Fetched', transformed.length, 'placeholder photos');
      return transformed;
    } catch (error) {
      console.error('[Flickr] Placeholder fetch error:', error);
      throw error;
    }
  }

  /**
   * Get photos with smart caching strategy:
   * 1. First load from cache (instant display)
   * 2. Check network connectivity
   * 3. Fetch fresh data if online
   * 4. Update cache with new data
   *
   * Returns an object with cached data (immediate) and a promise for fresh data
   */
  static async getPhotosWithCache(): Promise<{
    cachedPhotos: FlickrPhoto[];
    freshPhotosPromise: Promise<FlickrPhoto[]>;
  }> {
    // Load from cache first (instant display)
    const cachedData = await CacheService.loadPhotos();
    const cachedPhotos = cachedData?.photos || [];

    // Create promise for fresh data
    const freshPhotosPromise = this.fetchFreshData();

    return { cachedPhotos, freshPhotosPromise };
  }

  /**
   * Fetch fresh data from API with network check
   * Falls back to placeholder API if needed
   */
  private static async fetchFreshData(): Promise<FlickrPhoto[]> {
    const netInfo = await NetInfo.fetch();

    if (netInfo.isConnected && netInfo.isInternetReachable) {
      try {
        // Try Flickr API first
        const photos = await this.fetchRecentPhotos();
        if (photos.length > 0) {
          await CacheService.savePhotos(photos);
          return photos;
        }
      } catch (error) {
        console.log('[Flickr] Primary API failed, trying fallback...');
      }

      // Fallback to placeholder API
      try {
        const photos = await this.fetchPlaceholderPhotos();
        if (photos.length > 0) {
          await CacheService.savePhotos(photos);
          return photos;
        }
      } catch (fallbackError) {
        console.error('[Flickr] All APIs failed');
      }
    } else {
      console.log('[Flickr] Offline - using cached data');
    }

    // Return empty array if all failed (caller should use cached data)
    return [];
  }

  /**
   * Check if device is online
   */
  static async isOnline(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return !!(netInfo.isConnected && netInfo.isInternetReachable);
  }

  /**
   * Compare two photo arrays to check if data changed
   * Useful for preventing unnecessary re-renders
   */
  static photosChanged(oldPhotos: FlickrPhoto[], newPhotos: FlickrPhoto[]): boolean {
    if (oldPhotos.length !== newPhotos.length) return true;

    // Compare first photo ID as a quick check
    if (oldPhotos[0]?.id !== newPhotos[0]?.id) return true;

    return false;
  }
}
