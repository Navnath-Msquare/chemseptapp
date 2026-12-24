import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { isHrOrAdminRole } from '../utils/role';

const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Paid Leave', 'Unpaid Leave', 'Half Day'];
const HALF_DAY_SESSIONS = ['First Half', 'Second Half'];
const SHORT_LEAVE_SLOTS = [
  { id: 'MORNING', label: '09:00 AM - 11:00 AM', sub: 'Morning (2 hrs)', fromTime: '09:00', toTime: '11:00', durationHours: 2 },
  { id: 'EVENING', label: '04:00 PM - 06:00 PM', sub: 'Evening (2 hrs)', fromTime: '16:00', toTime: '18:00', durationHours: 2 },
];

const formatShortSlot = (item) => {
  if (item.slotLabel) return item.slotLabel;
  const match = SHORT_LEAVE_SLOTS.find((s) => s.fromTime === item.fromTime && s.toTime === item.toTime);
  return match ? match.label : `${item.fromTime || ''} - ${item.toTime || ''}`;
};

export default function LeaveScreen() {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);

  const [tabMode, setTabMode] = useState('LEAVES'); // 'LEAVES' | 'SHORT'
  const [leaves, setLeaves] = useState([]);
  const [shortLeaves, setShortLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Leave form states
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [halfDaySession, setHalfDaySession] = useState('First Half');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');

  // Short Leave form states (Preset: 9-11 AM and 4-6 PM)
  const [shortDate, setShortDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState(SHORT_LEAVE_SLOTS[0]);

  const fetchAll = useCallback(async () => {
    try {
      const [leavesRes, shortRes] = await Promise.all([
        api.get('/leaves'),
        api.get('/short-leaves').catch(() => null),
      ]);
      if (leavesRes.data?.success) {
        setLeaves(leavesRes.data.data?.docs || leavesRes.data.data || []);
      }
      if (shortRes?.data?.success) {
        setShortLeaves(shortRes.data.data?.docs || shortRes.data.data || []);
      }
    } catch (e) {
      console.warn('Leaves fetch error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAll();
  };

  const handleApply = async () => {
    if (!reason.trim()) {
      Alert.alert('Error', 'Please provide a clear reason for your request.');
      return;
    }

    try {
      setSubmitting(true);
      if (tabMode === 'LEAVES') {
        const isHalf = leaveType === 'Half Day';
        const s = new Date(startDate);
        const e = new Date(isHalf ? startDate : endDate);
        const diffDays = isHalf ? 0.5 : (Math.max(1, Math.round((e - s) / 86400000) + 1) || 1);
        const res = await api.post('/leaves', {
          leaveType,
          isHalfDay: isHalf,
          halfDaySession: isHalf ? halfDaySession : '',
          startDate,
          endDate: isHalf ? startDate : endDate,
          totalDays: diffDays,
          reason: reason.trim(),
        });
        if (res.data?.success) {
          Alert.alert('Success', 'Leave application submitted for review.');
          setModalVisible(false);
          setReason('');
          fetchAll();
        }
      } else {
        const res = await api.post('/short-leaves', {
          date: shortDate,
          fromTime: selectedSlot.fromTime,
          toTime: selectedSlot.toTime,
          slotLabel: selectedSlot.label,
          durationHours: selectedSlot.durationHours,
          reason: reason.trim(),
        });
        if (res.data?.success) {
          Alert.alert('Success', 'Short leave / gate pass requested.');
          setModalVisible(false);
          setReason('');
          fetchAll();
        }
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveReject = async (kind, id, status) => {
    try {
      setProcessingId(id);
      const endpoint = kind === 'LEAVES' ? `/leaves/${id}/status` : `/short-leaves/${id}/status`;
      const res = await api.patch(endpoint, {
        status,
        adminComment: `${status} via Mobile HR Portal`,
      });
      if (res.data?.success) {
        Alert.alert('Updated', `Request marked as ${status}.`);
        fetchAll();
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Unable to update status.');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusColor = (status) => {
    const s = (status || '').toUpperCase();
    if (s === 'APPROVED') return { bg: '#dcfce7', text: '#15803d' };
    if (s === 'REJECTED') return { bg: '#fee2e2', text: '#b91c1c' };
    return { bg: '#fef3c7', text: '#b45309' };
  };

  const pendingLeavesCount = leaves.filter((l) => (l.status || '').toUpperCase() === 'PENDING').length;
  const pendingShortCount = shortLeaves.filter((l) => (l.status || '').toUpperCase() === 'PENDING').length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.cyan} />}
    >
      {/* Leave Balance Row */}
      <View style={styles.balanceGrid}>
        <View style={[styles.balanceCard, { borderTopColor: '#3b82f6' }]}>
          <Text style={styles.balanceCount}>10</Text>
          <Text style={styles.balanceType}>Paid Leave</Text>
        </View>
        <View style={[styles.balanceCard, { borderTopColor: '#10b981' }]}>
          <Text style={styles.balanceCount}>05</Text>
          <Text style={styles.balanceType}>Sick Leave</Text>
        </View>
        <View style={[styles.balanceCard, { borderTopColor: '#f59e0b' }]}>
          <Text style={styles.balanceCount}>03</Text>
          <Text style={styles.balanceType}>Casual Leave</Text>
        </View>
      </View>

      {/* Leaves / Short Leaves Switcher */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, tabMode === 'LEAVES' && styles.segmentBtnActive]}
          onPress={() => setTabMode('LEAVES')}
        >
          <Text style={[styles.segmentText, tabMode === 'LEAVES' && styles.segmentTextActive]}>
            Full Leaves {pendingLeavesCount > 0 ? `(${pendingLeavesCount})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, tabMode === 'SHORT' && styles.segmentBtnActive]}
          onPress={() => setTabMode('SHORT')}
        >
          <Text style={[styles.segmentText, tabMode === 'SHORT' && styles.segmentTextActive]}>
            Short Leaves {pendingShortCount > 0 ? `(${pendingShortCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Apply Button */}
      <TouchableOpacity style={styles.applyBtn} onPress={() => setModalVisible(true)}>
        <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
        <Text style={styles.applyBtnText}>
          {tabMode === 'LEAVES' ? 'Apply for Leave' : 'Request Short Leave / Gate Pass'}
        </Text>
      </TouchableOpacity>

      {/* List */}
      <Text style={styles.sectionHeader}>
        {isHrAdmin
          ? tabMode === 'LEAVES'
            ? 'All Employee Leave Requests'
            : 'All Employee Short Leaves'
          : tabMode === 'LEAVES'
            ? 'My Leave Applications'
            : 'My Short Leave Requests'}
      </Text>

      {loading ? (
        <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 20 }} />
      ) : (tabMode === 'LEAVES' ? leaves : shortLeaves).length > 0 ? (
        (tabMode === 'LEAVES' ? leaves : shortLeaves).map((item, index) => {
          const colors = getStatusColor(item.status);
          const isPending = (item.status || '').toUpperCase() === 'PENDING';
          const empName = item.employeeId?.displayName;
          const empCode = item.employeeId?.employeeCode;

          return (
            <View key={item._id || index} style={styles.leaveCard}>
              <View style={styles.leaveCardHeader}>
                <View style={{ flex: 1 }}>
                  {empName && (
                    <Text style={styles.empBadgeText}>
                      {empName} {empCode ? `(${empCode})` : ''}
                    </Text>
                  )}
                  <Text style={styles.leaveTypeTitle}>
                    {tabMode === 'LEAVES'
                      ? `${item.leaveType || 'Leave'}${
                          (item.leaveType === 'Half Day' || item.isHalfDay) && item.halfDaySession
                            ? ` • ${item.halfDaySession}`
                            : ''
                        } (${item.totalDays ?? 1}d)`
                      : `Gate Pass • ${formatShortSlot(item)}`}
                  </Text>
                  <Text style={styles.leaveDateRange}>
                    {tabMode === 'LEAVES'
                      ? `${item.startDate ? new Date(item.startDate).toLocaleDateString() : ''} to ${
                          item.endDate ? new Date(item.endDate).toLocaleDateString() : ''
                        }`
                      : item.date
                        ? new Date(item.date).toLocaleDateString()
                        : ''}
                  </Text>
                </View>
                <View style={[styles.statusTag, { backgroundColor: colors.bg }]}>
                  <Text style={[styles.statusTagText, { color: colors.text }]}>
                    {item.status || 'Pending'}
                  </Text>
                </View>
              </View>
              <Text style={styles.reasonText}>{item.reason}</Text>

              {isHrAdmin && isPending && (
                <View style={styles.hrApprovalRow}>
                  <TouchableOpacity
                    style={[styles.approveBtn, processingId === item._id && { opacity: 0.6 }]}
                    onPress={() => handleApproveReject(tabMode, item._id, 'Approved')}
                    disabled={processingId === item._id}
                  >
                    <Ionicons name="checkmark-circle" size={15} color="#ffffff" />
                    <Text style={styles.approveBtnText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.rejectBtn, processingId === item._id && { opacity: 0.6 }]}
                    onPress={() => handleApproveReject(tabMode, item._id, 'Rejected')}
                    disabled={processingId === item._id}
                  >
                    <Ionicons name="close-circle" size={15} color="#b91c1c" />
                    <Text style={styles.rejectBtnText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      ) : (
        <View style={styles.emptyWrap}>
          <Ionicons name="document-text-outline" size={32} color={COLORS.slateMuted} />
          <Text style={styles.emptyText}>No leave records found.</Text>
        </View>
      )}

      {/* Apply Leave / Short Leave Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {tabMode === 'LEAVES' ? 'Submit Leave Request' : 'Request Short Leave'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {tabMode === 'LEAVES' ? (
              <>
                <Text style={styles.label}>Leave Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {LEAVE_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[styles.typeChip, leaveType === type && styles.typeChipActive]}
                      onPress={() => {
                        setLeaveType(type);
                        if (type === 'Half Day') {
                          setEndDate(startDate);
                        }
                      }}
                    >
                      <Text style={[styles.typeChipText, leaveType === type && styles.typeChipTextActive]}>
                        {type === 'Half Day' ? 'Half Day (0.5d)' : type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {leaveType === 'Half Day' && (
                  <>
                    <Text style={styles.label}>Half Day Session</Text>
                    <View style={styles.slotRow}>
                      {HALF_DAY_SESSIONS.map((session) => {
                        const active = halfDaySession === session;
                        return (
                          <TouchableOpacity
                            key={session}
                            style={[styles.slotCard, active && styles.slotCardActive]}
                            onPress={() => setHalfDaySession(session)}
                          >
                            <Text style={[styles.slotTitle, active && styles.slotTitleActive]}>{session}</Text>
                            <Text style={[styles.slotSub, active && styles.slotSubActive]}>
                              {session === 'First Half' ? '09:00 AM - 01:30 PM' : '01:30 PM - 06:00 PM'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                )}

                <Text style={styles.label}>
                  {leaveType === 'Half Day' ? 'Leave Date (YYYY-MM-DD)' : 'Start Date (YYYY-MM-DD)'}
                </Text>
                <TextInput
                  style={styles.modalInput}
                  value={startDate}
                  onChangeText={(val) => {
                    setStartDate(val);
                    if (leaveType === 'Half Day') setEndDate(val);
                  }}
                  placeholder="2026-12-24"
                />

                {leaveType !== 'Half Day' && (
                  <>
                    <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={endDate}
                      onChangeText={setEndDate}
                      placeholder="2026-12-25"
                    />
                  </>
                )}
              </>
            ) : (
              <>
                <Text style={styles.label}>Pass Date (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={shortDate}
                  onChangeText={setShortDate}
                />
                <Text style={styles.label}>Select Time Slot (2 Hours)</Text>
                <View style={styles.slotRow}>
                  {SHORT_LEAVE_SLOTS.map((slot) => {
                    const active = selectedSlot.id === slot.id;
                    return (
                      <TouchableOpacity
                        key={slot.id}
                        style={[styles.slotCard, active && styles.slotCardActive]}
                        onPress={() => setSelectedSlot(slot)}
                      >
                        <Text style={[styles.slotTitle, active && styles.slotTitleActive]}>{slot.label}</Text>
                        <Text style={[styles.slotSub, active && styles.slotSubActive]}>{slot.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={styles.label}>Reason</Text>
            <TextInput
              style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Medical appointment or family work"
              multiline
            />

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleApply}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Application</Text>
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
  balanceGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 14 },
  balanceCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderTopWidth: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  balanceCount: { fontSize: 20, fontWeight: '900', color: '#0f172a' },
  balanceType: { fontSize: 11, color: '#64748b', fontWeight: '600', marginTop: 2 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#0a192f' },
  segmentText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  segmentTextActive: { color: '#ffffff' },
  applyBtn: {
    flexDirection: 'row',
    backgroundColor: '#0a192f',
    padding: 14,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  applyBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  sectionHeader: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  leaveCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  leaveCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6, gap: 8 },
  empBadgeText: { fontSize: 12, fontWeight: '800', color: '#0284c7', marginBottom: 2 },
  leaveTypeTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  leaveDateRange: { fontSize: 11, color: '#64748b', marginTop: 2 },
  statusTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusTagText: { fontSize: 11, fontWeight: '700' },
  reasonText: { fontSize: 12, color: '#334155', lineHeight: 17 },
  hrApprovalRow: { flexDirection: 'row', gap: 10, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#10b981',
    paddingVertical: 9,
    borderRadius: 10,
  },
  approveBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fee2e2',
    paddingVertical: 9,
    borderRadius: 10,
  },
  rejectBtnText: { color: '#b91c1c', fontSize: 12, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', padding: 30 },
  emptyText: { color: '#94a3b8', fontSize: 13, marginTop: 8 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0', marginRight: 8 },
  typeChipActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  typeChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  typeChipTextActive: { color: '#ffffff' },
  slotRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  slotCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 10,
  },
  slotCardActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  slotTitle: { fontSize: 11, fontWeight: '800', color: '#0f172a' },
  slotTitleActive: { color: '#ffffff' },
  slotSub: { fontSize: 10, color: '#64748b', marginTop: 2 },
  slotSubActive: { color: '#38bdf8' },
  modalInput: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 12 },
  submitBtn: { backgroundColor: '#0a192f', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 6, marginBottom: 10 },
  submitBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
