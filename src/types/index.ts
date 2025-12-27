// Flickr Photo types based on API response
export interface FlickrPhoto {
  id: string;
  owner: string;
  secret: string;
  server: string;
  farm: number;
  title: string;
  ispublic: number;
  isfriend: number;
  isfamily: number;
  url_s?: string; // Small URL from extras
  height_s?: number;
  width_s?: number;
}

export interface FlickrPhotosResponse {
  page: number;
  pages: number;
  perpage: number;
  total: string;
  photo: FlickrPhoto[];
}

export interface FlickrApiResponse {
  stat: string;
  code?: number;
  msg?: string;
  photos: FlickrPhotosResponse;
}

// Cache data structure
export interface CachedData {
  photos: FlickrPhoto[];
  timestamp: number;
}

// Placeholder photo from JSONPlaceholder API
export interface PlaceholderPhoto {
  albumId: number;
  id: number;
  title: string;
  url: string;
  thumbnailUrl: string;
}
