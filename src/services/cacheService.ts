import AsyncStorage from '@react-native-async-storage/async-storage';
import { CachedData, FlickrPhoto } from '../types';

const CACHE_KEY = '@flickr_photos_cache';
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Cache Service for managing offline storage of photo data
 * Similar to Instagram's feed caching behavior:
 * - Loads from cache first for instant display
 * - Updates with fresh data when available
 * - Persists data for offline viewing
 */
export class CacheService {
  /**
   * Save photos to AsyncStorage with timestamp
   */
  static async savePhotos(photos: FlickrPhoto[]): Promise<void> {
    try {
      const cacheData: CachedData = {
        photos,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      console.log('[Cache] Photos saved successfully');
    } catch (error) {
      console.error('[Cache] Error saving photos:', error);
    }
  }

  /**
   * Load cached photos from AsyncStorage
   * Returns null if no cache exists
   */
  static async loadPhotos(): Promise<CachedData | null> {
    try {
      const cachedData = await AsyncStorage.getItem(CACHE_KEY);
      if (cachedData) {
        const parsed: CachedData = JSON.parse(cachedData);
        console.log('[Cache] Loaded cached photos from:', new Date(parsed.timestamp));
        return parsed;
      }
      return null;
    } catch (error) {
      console.error('[Cache] Error loading photos:', error);
      return null;
    }
  }

  /**
   * Check if cache is still valid (not expired)
   */
  static isCacheValid(cacheData: CachedData): boolean {
    const age = Date.now() - cacheData.timestamp;
    return age < CACHE_EXPIRY_MS;
  }

  /**
   * Clear all cached data
   */
  static async clearCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CACHE_KEY);
      console.log('[Cache] Cache cleared');
    } catch (error) {
      console.error('[Cache] Error clearing cache:', error);
    }
  }

  /**
   * Get cache size info (useful for debugging)
   */
  static async getCacheInfo(): Promise<{ exists: boolean; age: number | null }> {
    try {
      const cachedData = await AsyncStorage.getItem(CACHE_KEY);
      if (cachedData) {
        const parsed: CachedData = JSON.parse(cachedData);
        return {
          exists: true,
          age: Date.now() - parsed.timestamp,
        };
      }
      return { exists: true, age: null };
    } catch (error) {
      return { exists: false, age: null };
    }
  }
}
