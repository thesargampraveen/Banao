import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlickrPhoto } from '../types';
import { FlickrService } from '../services/flickrService';

const { width } = Dimensions.get('window');
const NUM_COLUMNS = 2;
const IMAGE_SIZE = (width - 40) / NUM_COLUMNS;

interface HomeScreenProps {
  onMenuPress: () => void;
}

/**
 * HomeScreen Component
 * Displays Flickr photos in a grid layout with offline support
 *
 * Features:
 * - Loads cached data instantly (Instagram-like behavior)
 * - Fetches fresh data in background
 * - Pull-to-refresh
 * - Online/offline status indicator
 * - Auto-caching of images via Image component
 */
export const HomeScreen: React.FC<HomeScreenProps> = ({ onMenuPress }) => {
  const [photos, setPhotos] = useState<FlickrPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  // Load photos with smart caching strategy
  const loadPhotos = useCallback(async (useCache = true) => {
    if (useCache && photos.length === 0) {
      setLoading(true);
    }

    try {
      // Get cached data immediately + fresh data promise
      const { cachedPhotos, freshPhotosPromise } =
        await FlickrService.getPhotosWithCache();

      // Display cached photos instantly (Instagram-like instant load)
      if (cachedPhotos.length > 0 && photos.length === 0) {
        setPhotos(cachedPhotos);
        setLoading(false);
        console.log('[Home] Displaying cached photos:', cachedPhotos.length);
      }

      // Wait for fresh data
      const freshPhotos = await freshPhotosPromise;

      // Check network status
      const online = await FlickrService.isOnline();
      setIsOnline(online);

      // Only update if fresh data is different from cached
      if (freshPhotos.length > 0) {
        const changed = FlickrService.photosChanged(cachedPhotos, freshPhotos);
        if (changed) {
          setPhotos(freshPhotos);
          console.log('[Home] Updated with fresh photos:', freshPhotos.length);
        } else {
          console.log('[Home] Data unchanged, keeping current view');
        }
      } else if (cachedPhotos.length === 0) {
        // No cached data and fetch failed
        console.log('[Home] No data available');
      }

      setLoading(false);
      setRefreshing(false);
    } catch (error) {
      console.error('[Home] Error loading photos:', error);
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadPhotos();
  }, []);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadPhotos(false); // Bypass cache, force fresh fetch
  }, []);

  // Render single photo item
  const renderPhoto = useCallback(({ item }: { item: FlickrPhoto }) => {
    const imageUrl = item.url_s;

    return (
      <View style={styles.photoContainer}>
        <Image
          source={{
            uri: imageUrl,
            cache: 'force-cache', // Cache images aggressively
          }}
          style={styles.photo}
          resizeMode="cover"
          // This Image component automatically caches the image
          // Cached images persist offline
        />
        <Text style={styles.photoTitle} numberOfLines={2}>
          {item.title || 'Untitled'}
        </Text>
      </View>
    );
  }, []);

  // Render header with menu button
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={onMenuPress} style={styles.menuButton}>
        <View style={styles.menuIcon}>
          <View style={styles.menuLine} />
          <View style={styles.menuLine} />
          <View style={styles.menuLine} />
        </View>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>Recent Photos</Text>
      <View style={styles.statusSpacer} />
    </View>
  );

  // Render list header with status
  const ListHeader = () => (
    <View style={styles.statusContainer}>
      {isOnline !== null && (
        <Text
          style={[
            styles.statusText,
            isOnline ? styles.onlineText : styles.offlineText,
          ]}
        >
          {isOnline ? 'Online' : 'Offline - Viewing Cached Content'}
        </Text>
      )}
    </View>
  );

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <ActivityIndicator size="large" color="#0063e5" />
      <Text style={styles.emptyText}>Loading photos...</Text>
      <Text style={styles.emptySubtext}>
        {isOnline === false
          ? 'Waiting for connection'
          : 'Fetching from Flickr'}
      </Text>
    </View>
  );

  if (loading && photos.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {renderHeader()}
        {renderEmptyState()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {renderHeader()}
      <FlatList
        data={photos}
        renderItem={renderPhoto}
        keyExtractor={(item) => item.id}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No photos available</Text>
            <Text style={styles.emptySubtext}>
              Pull to refresh or check your connection
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#0063e5']}
            tintColor="#0063e5"
          />
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  menuButton: {
    padding: 8,
  },
  menuIcon: {
    width: 24,
    height: 18,
    justifyContent: 'space-between',
  },
  menuLine: {
    height: 2,
    backgroundColor: '#333',
    borderRadius: 1,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    color: '#333',
  },
  statusSpacer: {
    width: 40,
  },
  statusContainer: {
    padding: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  onlineText: {
    color: '#4caf50',
  },
  offlineText: {
    color: '#ff9800',
  },
  listContent: {
    padding: 10,
  },
  photoContainer: {
    flex: 1,
    margin: 5,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  photo: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  },
  photoTitle: {
    padding: 8,
    fontSize: 12,
    color: '#666',
    backgroundColor: '#ffffff',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
});
