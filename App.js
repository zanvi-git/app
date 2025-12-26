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
import { Upload, Image as ImageIcon, Video, Trash2, CheckCircle2, ChevronRight, HardDrive } from 'lucide-react-native';
import { theme } from './theme/colors';
import { uploadFile } from './utils/upload';

const { width } = Dimensions.get('window');

// For local development with Expo Go, use your machine's IP address
// const SERVER_URL = 'http://192.168.x.x:5000'; 
const DEFAULT_SERVER_URL = 'http://localhost:5000';
const API_KEY = 'test-api-key-12345';

export default function App() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [recentUploads, setRecentUploads] = useState([]);
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER_URL);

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
      const response = await uploadFile(uri, category, serverUrl, API_KEY, (p) => setProgress(p));

      const newUpload = {
        id: Date.now().toString(),
        name: uri.split('/').pop(),
        category,
        time: new Date().toLocaleTimeString(),
        size: response.metadata.size_human,
      };

      setRecentUploads([newUpload, ...recentUploads]);
      Alert.alert('Success', 'File uploaded successfully!');
    } catch (error) {
      Alert.alert('Upload Failed', error.message || 'Check your server connection and API key.');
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
          <Text style={styles.greeting}>Cloud Backup</Text>
          <Text style={styles.subGreeting}>Secure your memories</Text>
        </View>
        <TouchableOpacity style={styles.profileButton}>
          <HardDrive color={theme.colors.primary} size={24} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Progress Card if uploading */}
        {uploading && (
          <View style={styles.uploadProgressCard}>
            <View style={styles.uploadInfo}>
              <Upload color={theme.colors.primary} size={20} />
              <Text style={styles.uploadingText}>Uploading File...</Text>
              <Text style={styles.percentageText}>{Math.round(progress)}%</Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, { borderLeftColor: theme.colors.primary }]}
            onPress={() => pickMedia('image')}
            disabled={uploading}
          >
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(56, 189, 248, 0.1)' }]}>
              <ImageIcon color={theme.colors.primary} size={28} />
            </View>
            <Text style={styles.actionLabel}>Upload Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { borderLeftColor: theme.colors.secondary }]}
            onPress={() => pickMedia('video')}
            disabled={uploading}
          >
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(129, 140, 248, 0.1)' }]}>
              <Video color={theme.colors.secondary} size={28} />
            </View>
            <Text style={styles.actionLabel}>Upload Video</Text>
          </TouchableOpacity>
        </View>

        {/* Categories / Stats */}
        <Text style={styles.sectionTitle}>Storage Breakdown</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <View style={styles.statInfo}>
              <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
              <Text style={styles.statName}>Photos</Text>
            </View>
            <Text style={styles.statValue}>1.2 GB</Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statInfo}>
              <View style={[styles.dot, { backgroundColor: theme.colors.secondary }]} />
              <Text style={styles.statName}>Videos</Text>
            </View>
            <Text style={styles.statValue}>4.5 GB</Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statInfo}>
              <View style={[styles.dot, { backgroundColor: theme.colors.accent }]} />
              <Text style={styles.statName}>Other</Text>
            </View>
            <Text style={styles.statValue}>0.3 GB</Text>
          </View>
        </View>

        {/* Recent Activity */}
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {recentUploads.length === 0 ? (
          <View style={styles.emptyActivity}>
            <Text style={styles.emptyText}>No recent uploads yet</Text>
          </View>
        ) : (
          recentUploads.map((item) => (
            <View key={item.id} style={styles.activityCard}>
              <View style={styles.activityIcon}>
                <CheckCircle2 color={theme.colors.success} size={20} />
              </View>
              <View style={styles.activityMain}>
                <Text style={styles.activityName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.activityTime}>{item.category} • {item.time}</Text>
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
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  subGreeting: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  uploadProgressCard: {
    margin: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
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
    fontWeight: '500',
  },
  percentageText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 3,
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
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderLeftWidth: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  actionLabel: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  statsContainer: {
    marginHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  statInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.sm,
  },
  statName: {
    color: theme.colors.textSecondary,
    fontSize: 15,
  },
  statValue: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  emptyActivity: {
    marginHorizontal: theme.spacing.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  activityCard: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityIcon: {
    marginRight: theme.spacing.md,
  },
  activityMain: {
    flex: 1,
  },
  activityName: {
    color: theme.colors.text,
    fontWeight: '500',
    fontSize: 15,
  },
  activityTime: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  activitySize: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  }
});
