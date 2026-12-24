import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { isHrOrAdminRole } from '../utils/role';

const CATEGORIES = ['General', 'HR Policy', 'Safety Alert', 'Holiday', 'Urgent'];

export default function NoticeScreen() {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // HR Publish Notice Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HR Policy');
  const [description, setDescription] = useState('');

  const fetchNotices = useCallback(async () => {
    try {
      const endpoint = isHrAdmin ? '/notices' : '/notices/published';
      const res = await api.get(endpoint);
      if (res.data?.success) {
        setNotices(res.data.data?.docs || res.data.data || []);
      }
    } catch (e) {
      console.warn('Fetch notices error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isHrAdmin]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotices();
  };

  const handlePublishNotice = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Required', 'Please enter notice title and message.');
      return;
    }

    try {
      setPublishing(true);
      const res = await api.post('/notices', {
        title: title.trim(),
        category,
        description: description.trim(),
        content: description.trim(),
        isPublished: true,
        targetAudience: 'ALL_EMPLOYEES',
      });
      if (res.data?.success) {
        setModalVisible(false);
        setTitle('');
        setDescription('');
        Alert.alert('Published', 'Notice published to all employees.');
        fetchNotices();
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to publish notice.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteNotice = (id, noticeTitle) => {
    Alert.alert('Delete Notice', `Delete "${noticeTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await api.delete(`/notices/${id}`);
            if (res.data?.success) {
              fetchNotices();
            }
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete notice.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.cyan} />}
    >
      <View style={styles.topInfo}>
        <Ionicons name="megaphone" size={20} color="#0284c7" />
        <Text style={styles.topInfoText}>
          Official Company Circulars & Announcements
        </Text>
      </View>

      {isHrAdmin && (
        <TouchableOpacity style={styles.publishBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
          <Text style={styles.publishBtnText}>Publish New Notice</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 30 }} />
      ) : notices.length > 0 ? (
        notices.map((n) => (
          <View key={n._id || n.id} style={styles.noticeCard}>
            <View style={styles.cardHeader}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{n.category || 'NOTICE'}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={styles.dateText}>
                  {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : 'Active'}
                </Text>
                {isHrAdmin && (
                  <TouchableOpacity onPress={() => handleDeleteNotice(n._id || n.id, n.title)}>
                    <Ionicons name="trash-outline" size={16} color="#ef4444" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
            <Text style={styles.title}>{n.title}</Text>
            <Text style={styles.contentBody}>{n.content || n.description}</Text>
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Ionicons name="notifications-off-outline" size={36} color={COLORS.slateMuted} />
          <Text style={styles.emptyText}>No published announcements at this moment.</Text>
        </View>
      )}

      {/* HR Publish Notice Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Publish Company Notice</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.catChip, category === c && styles.catChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.catChipText, category === c && styles.catChipTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Notice Title *</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Shift Timing Update"
            />

            <Text style={styles.label}>Announcement Message *</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Write full circular message..."
              multiline
            />

            <TouchableOpacity
              style={[styles.submitBtn, publishing && { opacity: 0.7 }]}
              onPress={handlePublishNotice}
              disabled={publishing}
            >
              {publishing ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>Publish to All Employees</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  topInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0f2fe',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  topInfoText: { fontSize: 12, color: '#0369a1', fontWeight: '600', flex: 1 },
  publishBtn: {
    flexDirection: 'row',
    backgroundColor: '#0a192f',
    padding: 13,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  publishBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  noticeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: '#0284c7', fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  dateText: { fontSize: 11, color: '#94a3b8' },
  title: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  contentBody: { fontSize: 13, color: '#475569', lineHeight: 19 },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { fontSize: 13, color: '#94a3b8', marginTop: 10 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: '#f1f5f9', marginRight: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  catChipActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  catChipTextActive: { color: '#ffffff' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 12 },
  submitBtn: { backgroundColor: '#0a192f', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 4, marginBottom: 10 },
  submitBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
