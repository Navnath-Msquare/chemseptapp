import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import api from '../services/api';
import { isHrOrAdminRole } from '../utils/role';

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);
  const [refreshing, setRefreshing] = useState(false);
  const [punchStatus, setPunchStatus] = useState(null);
  const [hrData, setHrData] = useState(null);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      // 1. Fetch punch status
      try {
        const attRes = await api.get('/attendance/my-status');
        if (attRes.data?.success) {
          setPunchStatus(attRes.data.data);
        }
      } catch (e) {
        console.warn('Punch status fetch err', e.message);
      }

      // 2. If HR / Manager / Owner, fetch HR Console KPIs
      if (isHrAdmin) {
        try {
          const hrRes = await api.get('/hr/dashboard');
          if (hrRes.data?.success) {
            setHrData(hrRes.data.data);
          }
        } catch (e) {
          console.warn('HR dashboard fetch err', e.message);
        }
      }

      // 3. Fetch notices
      try {
        const noticeRes = await api.get('/notices/published');
        if (noticeRes.data?.success) {
          setNotices(noticeRes.data.data?.slice(0, 3) || []);
        }
      } catch (e) {
        console.warn('Notices fetch err', e.message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isHrAdmin]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const punchToday = punchStatus?.myPunchToday;
  const hasPunchedIn = Boolean(punchToday?.checkInTime);
  const hasPunchedOut = Boolean(punchToday?.checkOutTime);
  const isCheckedIn = hasPunchedIn && !hasPunchedOut;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.cyan} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.userBadgeRow}>
            <View style={styles.headerBrandBadge}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.headerBrandImg}
                resizeMode="contain"
              />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.greetingText}>Welcome back,</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || 'ChemSepT Member'}
              </Text>
            </View>
          </View>
          <View style={styles.roleChip}>
            <Text style={styles.roleChipText}>{user?.roleSlug || user?.role || 'STAFF'}</Text>
          </View>
        </View>

        {/* Quick Shift Status */}
        <View style={styles.shiftCard}>
          <View style={styles.shiftStatusLeft}>
            <View
              style={[
                styles.punchIndicator,
                { backgroundColor: isCheckedIn ? COLORS.emerald : COLORS.amber },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.shiftStatusTitle} numberOfLines={1}>
                {hasPunchedOut
                  ? 'Shift Completed Today'
                  : isCheckedIn
                    ? 'Currently Clocked IN'
                    : 'Not Clocked In Yet'}
              </Text>
              <Text style={styles.shiftStatusSub} numberOfLines={1}>
                General Shift (09:00 AM - 06:00 PM)
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.punchQuickBtn,
              { backgroundColor: isCheckedIn ? '#ef4444' : COLORS.emerald },
            ]}
            onPress={() => navigation.navigate('Attendance')}
          >
            <Ionicons
              name={isCheckedIn ? 'stop-circle-outline' : 'play-circle-outline'}
              size={18}
              color="#fff"
            />
            <Text style={styles.punchQuickBtnText}>
              {isCheckedIn ? 'Punch Out' : 'Punch In'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Metrics Grid */}
      <Text style={styles.sectionTitle}>Overview & Metrics</Text>
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { borderLeftColor: '#3b82f6' }]}>
          <View style={styles.metricIconWrap}>
            <Ionicons name="time-outline" size={20} color="#3b82f6" />
          </View>
          <Text style={styles.metricValue}>
            {punchToday?.totalWorkingHours || '0h 0m'}
          </Text>
          <Text style={styles.metricLabel}>Today's Work</Text>
        </View>

        <View style={[styles.metricCard, { borderLeftColor: '#10b981' }]}>
          <View style={styles.metricIconWrap}>
            <Ionicons name="calendar-outline" size={20} color="#10b981" />
          </View>
          <Text style={styles.metricValue}>18 Days</Text>
          <Text style={styles.metricLabel}>Leave Balance</Text>
        </View>

        <View style={[styles.metricCard, { borderLeftColor: '#f59e0b' }]}>
          <View style={styles.metricIconWrap}>
            <Ionicons name="notifications-outline" size={20} color="#f59e0b" />
          </View>
          <Text style={styles.metricValue}>{notices.length}</Text>
          <Text style={styles.metricLabel}>New Notices</Text>
        </View>
      </View>

      {/* HR / Admin Workforce Console (matches Web Dashboard) */}
      {isHrAdmin && hrData?.metrics && (
        <>
          <Text style={styles.sectionTitle}>HR & Workforce Console</Text>
          <View style={styles.hrKpiGrid}>
            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#0284c7' }]}
              onPress={() => navigation.navigate('Staff')}
            >
              <Text style={styles.hrKpiVal}>{hrData.metrics.totalEmployees ?? 0}</Text>
              <Text style={styles.hrKpiLbl}>Total Staff</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#10b981' }]}
              onPress={() => navigation.navigate('Attendance')}
            >
              <Text style={[styles.hrKpiVal, { color: '#059669' }]}>
                {hrData.metrics.presentToday ?? 0}
              </Text>
              <Text style={styles.hrKpiLbl}>Present Today</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#ef4444' }]}
              onPress={() => navigation.navigate('Attendance')}
            >
              <Text style={[styles.hrKpiVal, { color: '#dc2626' }]}>
                {hrData.metrics.absentToday ?? 0}
              </Text>
              <Text style={styles.hrKpiLbl}>Absent Today</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#f59e0b' }]}
              onPress={() => navigation.navigate('Leaves')}
            >
              <Text style={[styles.hrKpiVal, { color: '#d97706' }]}>
                {hrData.metrics.pendingLeaveRequests ?? 0}
              </Text>
              <Text style={styles.hrKpiLbl}>Pending Leaves</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#6366f1' }]}
              onPress={() => navigation.navigate('Leaves')}
            >
              <Text style={[styles.hrKpiVal, { color: '#4f46e5' }]}>
                {hrData.metrics.pendingShortLeaveRequests ?? 0}
              </Text>
              <Text style={styles.hrKpiLbl}>Short Leaves</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hrKpiCard, { borderTopColor: '#06b6d4' }]}
              onPress={() => navigation.navigate('Staff')}
            >
              <Text style={[styles.hrKpiVal, { color: '#0891b2' }]}>
                {hrData.metrics.activeEmployees ?? 0}
              </Text>
              <Text style={styles.hrKpiLbl}>Active Staff</Text>
            </TouchableOpacity>
          </View>

          {Array.isArray(hrData.departments) && hrData.departments.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
              {hrData.departments.map((d) => (
                <View key={d.code || d.name} style={styles.deptBadge}>
                  <Text style={styles.deptBadgeName}>{d.name}</Text>
                  <Text style={styles.deptBadgeCount}>{d.count}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </>
      )}

      {/* Quick Navigation Shortcuts */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        {isHrAdmin && (
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('Staff')}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#dbeafe' }]}>
              <Ionicons name="people" size={26} color="#1d4ed8" />
            </View>
            <Text style={styles.actionText}>All Employees</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('Attendance', { initialMode: 'MONTHLY' })}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#e0e7ff' }]}>
            <Ionicons name="calendar-number" size={26} color="#4338ca" />
          </View>
          <Text style={styles.actionText}>Monthly Att.</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('Attendance', { initialMode: isHrAdmin ? 'TEAM' : 'MY' })}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#e0f2fe' }]}>
            <Ionicons name="finger-print" size={26} color="#0284c7" />
          </View>
          <Text style={styles.actionText} numberOfLines={1}>{isHrAdmin ? 'Team Logs' : 'Attendance'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('Leaves')}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#dcfce7' }]}>
            <Ionicons name="document-text-outline" size={26} color="#16a34a" />
          </View>
          <Text style={styles.actionText}>{isHrAdmin ? 'Approvals' : 'Apply Leave'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('Notices')}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#fef3c7' }]}>
            <Ionicons name="megaphone-outline" size={26} color="#d97706" />
          </View>
          <Text style={styles.actionText}>{isHrAdmin ? 'Notices' : 'Circulars'}</Text>
        </TouchableOpacity>

        {!isHrAdmin && (
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('Profile')}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#f3e8ff' }]}>
              <Ionicons name="person-outline" size={26} color="#9333ea" />
            </View>
            <Text style={styles.actionText}>My Profile</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('Payroll')}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#dcfce7' }]}>
            <Ionicons name="wallet" size={26} color="#15803d" />
          </View>
          <Text style={styles.actionText}>{isHrAdmin ? 'Staff Khata' : 'My Salary'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate('CompanyInfo')}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#e0f2fe' }]}>
            <Ionicons name="business" size={26} color="#0369a1" />
          </View>
          <Text style={styles.actionText}>Company</Text>
        </TouchableOpacity>
      </View>

      {/* Company Announcements Section */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Company Bulletins</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Notices')}>
          <Text style={styles.seeAllText}>See all</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primaryNavy} style={{ marginVertical: 20 }} />
      ) : notices.length > 0 ? (
        notices.map((n) => (
          <View key={n._id || n.id} style={styles.noticeCard}>
            <View style={styles.noticeTagRow}>
              <View style={styles.noticeBadge}>
                <Text style={styles.noticeBadgeText}>{n.category || 'NOTICE'}</Text>
              </View>
              <Text style={styles.noticeDate}>
                {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : 'Recent'}
              </Text>
            </View>
            <Text style={styles.noticeTitle}>{n.title}</Text>
            <Text style={styles.noticeContent} numberOfLines={2}>
              {n.content || n.description || 'View full circular in notices tab.'}
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Ionicons name="information-circle-outline" size={32} color={COLORS.slateMuted} />
          <Text style={styles.emptyText}>No published announcements right now.</Text>
        </View>
      )}

      {/* Manufacturing & Company Overview Card */}
      <TouchableOpacity
        style={styles.plantInfoCard}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('CompanyInfo')}
      >
        <Ionicons name="business" size={22} color={COLORS.emerald} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.plantInfoTitle}>ChemSepT™ Engineering Pvt. Ltd.</Text>
          <Text style={styles.plantInfoDesc}>
            ISO 9001:2015 • Pimpri HQ & Nighoje-Kuruli Plant — Tap to view full Company Details
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 16 : 20,
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: '#071324',
    borderRadius: 22,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  userBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerBrandBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  headerBrandImg: {
    width: 32,
    height: 32,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1.5,
    borderColor: '#38bdf8',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  greetingText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  userName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  roleChip: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  roleChipText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '800',
  },
  shiftCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shiftStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  punchIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  shiftStatusTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  shiftStatusSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  punchQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  punchQuickBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  seeAllText: {
    color: '#0284c7',
    fontSize: 13,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  metricIconWrap: {
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    marginBottom: 20,
  },
  actionItem: {
    alignItems: 'center',
    width: '25%',
    paddingHorizontal: 4,
  },
  actionIconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
  noticeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  noticeTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  noticeBadge: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  noticeBadgeText: {
    color: '#0284c7',
    fontSize: 10,
    fontWeight: '700',
  },
  noticeDate: {
    color: '#94a3b8',
    fontSize: 11,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  noticeContent: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 8,
  },
  plantInfoCard: {
    backgroundColor: '#ecfdf5',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    marginTop: 10,
  },
  plantInfoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065f46',
  },
  plantInfoDesc: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
    lineHeight: 16,
  },
  hrKpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 12,
  },
  hrKpiCard: {
    width: '31.5%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  hrKpiVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
  },
  hrKpiLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 3,
    textAlign: 'center',
  },
  deptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  deptBadgeName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  deptBadgeCount: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
});
