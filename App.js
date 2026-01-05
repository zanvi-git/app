import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Alert
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Upload, Image as ImageIcon, Video, Trash2, CheckCircle2, ChevronRight, HardDrive, RefreshCw } from 'lucide-react-native';
import { theme } from './theme/colors';
import { uploadFile } from './utils/upload';
import axios from 'axios';

const { width } = Dimensions.get('window');

// Production server URL on Render
const DEFAULT_SERVER_URL = 'https://bkupbkup.onrender.com';
const API_KEY = 'test-api-key-12345';

export default function App() {
  const [uploading, setUploading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [recentUploads, setRecentUploads] = useState([]);
  const [stats, setStats] = useState({
    photos: { count: 0, size: '0 B' },
    videos: { count: 0, size: '0 B' },
    general: { count: 0, size: '0 B' }
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setRefreshing(true);
    try {
      const response = await axios.get(`${DEFAULT_SERVER_URL}/files`, {
        headers: { 'X-API-Key': API_KEY }
      });

      const files = response.data.files || [];

      // Calculate real stats
      const newStats = {
        photos: { count: 0, totalBytes: 0 },
        videos: { count: 0, totalBytes: 0 },
        general: { count: 0, totalBytes: 0 }
      };

      files.forEach(file => {
        const cat = file.category || 'general';
        if (!newStats[cat]) newStats[cat] = { count: 0, totalBytes: 0 };
        newStats[cat].count += 1;
        newStats[cat].totalBytes += file.size || 0;
      });

      // Format sizes
      const formattedStats = {};
      Object.keys(newStats).forEach(key => {
        formattedStats[key] = {
          count: newStats[key].count,
          size: formatBytes(newStats[key].totalBytes)
        };
      });

      setStats(formattedStats);

      // Update recent uploads (last 5)
      const sorted = files.sort((a, b) => new Date(b.modified) - new Date(a.modified));
      setRecentUploads(sorted.slice(0, 5).map(f => ({
        id: f.filename,
        name: f.filename,
        category: f.category,
        time: new Date(f.modified).toLocaleTimeString(),
        size: f.size_human
      })));

    } catch (error) {
      console.error('Fetch stats failed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const pickMedia = async (type) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: false,
      quality: 1,
    });

    if (!result.canceled) {
      handleUpload(result.assets[0].uri, type === 'image' ? 'photos' : 'videos');
    }
  };

  const handleUpload = async (uri, category) => {
    setUploading(true);
    setProgress(0);
    try {
      await uploadFile(uri, category, DEFAULT_SERVER_URL, API_KEY, (p) => setProgress(p));
      await fetchStats(); // Refresh stats after upload
      Alert.alert('Success', 'File uploaded successfully!');
    } catch (error) {
      Alert.alert('Upload Failed', error.message || 'Check your connection to bkupbkup.onrender.com');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>BACKUP</Text>
          <Text style={styles.subGreeting}>MINIMAL CLOUD STORAGE</Text>
        </View>
        <TouchableOpacity style={styles.profileButton} onPress={fetchStats}>
          {refreshing ? <ActivityIndicator color={theme.colors.primary} size="small" /> : <RefreshCw color={theme.colors.primary} size={20} />}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Progress Card if uploading */}
        {uploading && (
          <View style={styles.uploadProgressCard}>
            <View style={styles.uploadInfo}>
              <Upload color={theme.colors.primary} size={20} />
              <Text style={styles.uploadingText}>UPLOADING...</Text>
              <Text style={styles.percentageText}>{Math.round(progress)}%</Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>ACTIONS</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => pickMedia('image')}
            disabled={uploading}
          >
            <View style={styles.iconContainer}>
              <ImageIcon color={theme.colors.primary} size={28} />
            </View>
            <Text style={styles.actionLabel}>PHOTO</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => pickMedia('video')}
            disabled={uploading}
          >
            <View style={styles.iconContainer}>
              <Video color={theme.colors.primary} size={28} />
            </View>
            <Text style={styles.actionLabel}>VIDEO</Text>
          </TouchableOpacity>
        </View>

        {/* Categories / Real Stats */}
        <Text style={styles.sectionTitle}>STORAGE</Text>
        <View style={styles.statsContainer}>
          {Object.keys(stats).map(cat => (
            <View key={cat} style={styles.statRow}>
              <View style={styles.statInfo}>
                <View style={styles.dot} />
                <Text style={styles.statName}>{cat.toUpperCase()}</Text>
              </View>
              <View style={styles.statValues}>
                <Text style={styles.statCount}>{stats[cat].count} FILES</Text>
                <Text style={styles.statValue}>{stats[cat].size}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Recent Activity */}
        <Text style={styles.sectionTitle}>RECENT</Text>
        {recentUploads.length === 0 ? (
          <View style={styles.emptyActivity}>
            <Text style={styles.emptyText}>NO RECENT ACTIVITY</Text>
          </View>
        ) : (
          recentUploads.map((item) => (
            <View key={item.id} style={styles.activityCard}>
              <View style={styles.activityIcon}>
                <CheckCircle2 color={theme.colors.primary} size={20} />
              </View>
              <View style={styles.activityMain}>
                <Text style={styles.activityName} numberOfLines={1}>{item.name.toUpperCase()}</Text>
                <Text style={styles.activityTime}>{item.category.toUpperCase()} • {item.time}</Text>
              </View>
              <Text style={styles.activitySize}>{item.size}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.colors.text,
    letterSpacing: 2,
  },
  subGreeting: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2,
    letterSpacing: 1,
  },
  profileButton: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.textSecondary,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    letterSpacing: 2,
  },
  uploadProgressCard: {
    margin: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  uploadInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  uploadingText: {
    color: theme.colors.text,
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontWeight: '900',
    fontSize: 12,
  },
  percentageText: {
    color: theme.colors.primary,
    fontWeight: '900',
  },
  progressBarBg: {
    height: 2,
    backgroundColor: '#333',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  actionsGrid: {
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: (width - (theme.spacing.lg * 3)) / 2,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  actionLabel: {
    color: theme.colors.text,
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 1,
  },
  statsContainer: {
    marginHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  statInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    backgroundColor: theme.colors.primary,
    marginRight: theme.spacing.sm,
  },
  statName: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  statValues: {
    alignItems: 'flex-end',
  },
  statCount: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  statValue: {
    color: theme.colors.text,
    fontWeight: '900',
    fontSize: 14,
    marginTop: 2,
  },
  emptyActivity: {
    marginHorizontal: theme.spacing.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  activityCard: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  activityIcon: {
    marginRight: theme.spacing.md,
  },
  activityMain: {
    flex: 1,
  },
  activityName: {
    color: theme.colors.text,
    fontWeight: '900',
    fontSize: 12,
  },
  activityTime: {
    color: theme.colors.textSecondary,
    fontSize: 9,
    marginTop: 2,
    fontWeight: '700',
  },
  activitySize: {
    color: theme.colors.text,
    fontSize: 11,
    fontWeight: '900',
  }
});
