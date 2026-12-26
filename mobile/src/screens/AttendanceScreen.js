import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as LocalAuthentication from 'expo-local-authentication';
import { COLORS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import api, { getApiBaseUrl } from '../services/api';
import { storage } from '../services/storage';
import { isHrOrAdminRole } from '../utils/role';
import { MonthlyAttendanceView } from '../components/MonthlyAttendanceView';

const BIOMETRIC_ID_KEY = 'chemsept_biometric_device_id';

const getOrCreateDeviceBiometricId = async () => {
  let id = await storage.getItem(BIOMETRIC_ID_KEY);
  if (!id) {
    id = `DEV-${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    await storage.setItem(BIOMETRIC_ID_KEY, id);
  }
  return id;
};

export default function AttendanceScreen({ route }) {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);
  const [viewMode, setViewMode] = useState(
    route?.params?.initialMode || (isHrAdmin ? 'TEAM' : 'MY')
  ); // 'MY' | 'TEAM' | 'MONTHLY'
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [punchStatus, setPunchStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [teamLogs, setTeamLogs] = useState([]);
  const [inspectLog, setInspectLog] = useState(null);

  // PagarBook-style Daily Staff Register states (HR / Owner / Manager)
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [registerDate, setRegisterDate] = useState(todayIst);
  const [dailyRegister, setDailyRegister] = useState(null);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerSearch, setRegisterSearch] = useState('');
  const [registerFilter, setRegisterFilter] = useState('ALL'); // 'ALL' | 'Present' | 'Absent' | 'Half Day' | 'On Leave'
  const [markTargetEmp, setMarkTargetEmp] = useState(null);
  const [markingAction, setMarkingAction] = useState(false);

  // Face camera state
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraModalVisible, setCameraModalVisible] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [captureMode, setCaptureMode] = useState('IN'); // 'IN' | 'OUT'
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [apiOrigin, setApiOrigin] = useState('');
  const cameraRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchAttendanceData();
    loadApiOrigin();
  }, []);

  useEffect(() => {
    if (route?.params?.initialMode) {
      setViewMode(route.params.initialMode);
    }
  }, [route?.params?.initialMode]);

  const loadApiOrigin = async () => {
    const base = await getApiBaseUrl();
    setApiOrigin(base.replace(/\/api\/v1\/?$/, ''));
  };

  const fetchDailyRegister = async (targetDate = registerDate) => {
    if (!isHrAdmin) return;
    try {
      setRegisterLoading(true);
      const res = await api.get(`/attendance/daily-register?date=${targetDate}`);
      if (res.data?.success) {
        setDailyRegister(res.data.data);
      }
    } catch (e) {
      console.warn('Daily register fetch err', e.message);
    } finally {
      setRegisterLoading(false);
    }
  };

  useEffect(() => {
    if (isHrAdmin) {
      fetchDailyRegister(registerDate);
    }
  }, [registerDate, isHrAdmin]);

  const shiftRegisterDate = (deltaDays) => {
    const dt = new Date(`${registerDate}T12:00:00.000+05:30`);
    dt.setDate(dt.getDate() + deltaDays);
    setRegisterDate(dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  };

  const handleMarkStaffAttendance = async (emp, action) => {
    try {
      setMarkingAction(true);
      const res = await api.post('/attendance/mark', {
        employeeId: emp._id,
        date: registerDate,
        action,
      });
      if (res.data?.success) {
        setMarkTargetEmp(null);
        await fetchDailyRegister(registerDate);
        await fetchAttendanceData();
      } else {
        Alert.alert('Error', res.data?.message || 'Could not update attendance.');
      }
    } catch (err) {
      Alert.alert('Attendance Error', err.response?.data?.message || err.message || 'Failed to update attendance.');
    } finally {
      setMarkingAction(false);
    }
  };

  const fetchAttendanceData = async () => {
    try {
      setFetching(true);
      const res = await api.get('/attendance/my-status');
      if (res.data?.success) {
        setPunchStatus(res.data.data);
      }

      try {
        const myEmpId = res.data?.data?.employee?.id;
        const myLogsUrl = isHrAdmin && myEmpId ? `/attendance?employeeId=${myEmpId}&limit=7` : '/attendance?limit=7';
        const logsRes = await api.get(myLogsUrl);
        if (logsRes.data?.success) {
          setHistory(logsRes.data.data?.docs || logsRes.data.data || []);
        }
        if (isHrAdmin) {
          const teamRes = await api.get('/attendance?limit=50');
          if (teamRes.data?.success) {
            setTeamLogs(teamRes.data.data?.docs || teamRes.data.data || []);
          }
        }
      } catch (e) {
        console.warn('Attendance logs fetch err', e.message);
      }
    } catch (err) {
      console.warn('Fetch attendance error', err);
    } finally {
      setFetching(false);
    }
  };

  const punchToday = punchStatus?.myPunchToday;
  const hasCheckedIn = Boolean(punchToday?.checkInTime);
  const hasCheckedOut = Boolean(punchToday?.checkOutTime);
  const isCheckedIn = hasCheckedIn && !hasCheckedOut;
  const isShiftCompleted = hasCheckedIn && hasCheckedOut;
  const faceEnrolled = Boolean(punchStatus?.faceEnrolled);
  const biometricEnrolled = Boolean(punchStatus?.biometricEnrolled);
  const biometricSetupAllowed = Boolean(punchStatus?.biometricSetupAllowed);

  const toMediaUrl = (p) => {
    if (!p) return null;
    if (p.startsWith('http')) return p;
    return `${apiOrigin}${p.startsWith('/') ? p : `/${p}`}`;
  };

  const openFaceCamera = async (mode) => {
    if (!faceEnrolled) {
      Alert.alert(
        'Face ID Not Registered',
        'Your official Face ID has not been set by HR yet. Please ask HR to upload/set your Face ID from the Admin Dashboard.'
      );
      return;
    }
    if (mode === 'IN' && hasCheckedIn) {
      Alert.alert('Already Punched In', 'You have already punched in today.');
      return;
    }
    if (mode === 'OUT' && !hasCheckedIn) {
      Alert.alert('Punch In Required', 'Please complete Punch IN first.');
      return;
    }
    if (mode === 'OUT' && hasCheckedOut) {
      Alert.alert('Shift Completed', 'You have already punched out today.');
      return;
    }

    if (!permission?.granted) {
      const permResult = await requestPermission();
      if (!permResult.granted) {
        Alert.alert(
          'Camera Permission Needed',
          'Please allow camera access in your phone settings to use Face Attendance.'
        );
        return;
      }
    }

    setCaptureMode(mode);
    setCapturedPhoto(null);
    setCameraReady(false);
    setCameraModalVisible(true);
  };

  const handleCaptureSelfie = async () => {
    if (!cameraRef.current || !cameraReady || capturing) return;

    try {
      setCapturing(true);
      const raw = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        skipProcessing: false,
      });

      const manipulated = await manipulateAsync(
        raw.uri,
        [{ resize: { width: 480 } }],
        { compress: 0.7, format: SaveFormat.JPEG }
      );

      setCapturedPhoto(manipulated);
    } catch (err) {
      Alert.alert('Camera Error', err.message || 'Could not capture face photo. Please try again.');
    } finally {
      setCapturing(false);
    }
  };

  const handleSubmitFaceAttendance = async () => {
    if (!capturedPhoto?.uri) return;

    try {
      setLoading(true);
      const baseUrl = await getApiBaseUrl();
      const token = await storage.getItem('access_token');
      const endpoint = captureMode === 'OUT' ? '/attendance/check-out' : '/attendance/check-in';

      const formData = new FormData();
      if (Platform.OS === 'web') {
        const resp = await fetch(capturedPhoto.uri);
        const blob = await resp.blob();
        formData.append('selfie', blob, `face-${Date.now()}.jpg`);
      } else {
        formData.append('selfie', {
          uri: capturedPhoto.uri,
          name: `face-${Date.now()}.jpg`,
          type: 'image/jpeg',
        });
      }
      formData.append('verificationMethod', 'Face Capture');
      formData.append('location', 'MIDC Chakan Industrial Plant (Mobile Face Gate)');

      const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const data = await response.json();
      if (response.ok && data?.success) {
        setCameraModalVisible(false);
        setCapturedPhoto(null);
        Alert.alert('Face Attendance Verified', data.message || 'Attendance recorded successfully!');
        await fetchAttendanceData();
      } else {
        Alert.alert(
          'Face Verification Rejected',
          data?.message || 'Face does not match the HR-registered Face ID.'
        );
      }
    } catch (error) {
      Alert.alert('Upload Error', error.message || 'Failed to upload face verification photo.');
    } finally {
      setLoading(false);
    }
  };

  const verifyDeviceBiometricPrompt = async (promptMessage) => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      Alert.alert(
        'Biometric Unavailable',
        'No Fingerprint / Face ID or device lock is configured on this device.'
      );
      return false;
    }

    const authResult = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });

    if (!authResult.success) {
      Alert.alert('Biometric Cancelled', 'Biometric authentication did not succeed.');
      return false;
    }
    return true;
  };

  const handleBindBiometric = async () => {
    if (!biometricSetupAllowed) {
      Alert.alert(
        'HR Authorization Required',
        'Only HR can authorize or reset your biometric device registration from the Admin Dashboard.'
      );
      return;
    }

    const ok = await verifyDeviceBiometricPrompt('Register your Fingerprint / Face ID with ChemSepT');
    if (!ok) return;

    try {
      setLoading(true);
      const biometricDeviceId = await getOrCreateDeviceBiometricId();
      const res = await api.post('/attendance/enroll-biometric', {
        biometricDeviceId,
        biometricVerified: true,
      });
      if (res.data?.success) {
        Alert.alert('Biometric Registered', res.data.message || 'Device biometric locked to your profile.');
        await fetchAttendanceData();
      } else {
        Alert.alert('Failed', res.data?.message || 'Could not register biometric.');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Biometric registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricPunch = async () => {
    if (isShiftCompleted) return;
    if (!biometricEnrolled && !biometricSetupAllowed) {
      Alert.alert(
        'Biometric Not Registered',
        'Biometric is not authorized by HR yet. Please ask HR to enable Biometric enrollment in Staff Directory.'
      );
      return;
    }

    const ok = await verifyDeviceBiometricPrompt(
      isCheckedIn ? 'Verify Biometric to Punch OUT' : 'Verify Biometric to Punch IN'
    );
    if (!ok) return;

    try {
      setLoading(true);
      const biometricDeviceId = await getOrCreateDeviceBiometricId();
      const endpoint = isCheckedIn ? '/attendance/check-out' : '/attendance/check-in';
      const res = await api.post(endpoint, {
        verificationMethod: 'Device Biometric',
        biometricVerified: true,
        biometricDeviceId,
        location: 'Nighoje-Kuruli Plant, Pune (Device Biometric)',
      });
      if (res.data?.success) {
        Alert.alert('Biometric Attendance Verified', res.data.message);
        await fetchAttendanceData();
      } else {
        Alert.alert('Biometric Rejected', res.data?.message || 'Verification failed.');
      }
    } catch (err) {
      Alert.alert(
        'Biometric Rejected',
        err.response?.data?.message || err.message || 'Biometric verification failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date) =>
    date.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

  const formatDate = (date) =>
    date.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  const formatShortTime = (formatted, iso) => {
    if (formatted) return formatted;
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const modalTitle =
    captureMode === 'OUT'
      ? 'Face Verification — Punch OUT'
      : 'Face Verification — Punch IN';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.segmentWrap}>
        {isHrAdmin && (
          <TouchableOpacity
            style={[styles.segmentBtn, viewMode === 'TEAM' && styles.segmentBtnActive]}
            onPress={() => setViewMode('TEAM')}
          >
            <Text style={[styles.segmentText, viewMode === 'TEAM' && styles.segmentTextActive]} numberOfLines={1}>
              Daily Staff
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.segmentBtn, viewMode === 'MONTHLY' && styles.segmentBtnActive]}
          onPress={() => setViewMode('MONTHLY')}
        >
          <Text style={[styles.segmentText, viewMode === 'MONTHLY' && styles.segmentTextActive]} numberOfLines={1}>
            Monthly
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, viewMode === 'MY' && styles.segmentBtnActive]}
          onPress={() => setViewMode('MY')}
        >
          <Text style={[styles.segmentText, viewMode === 'MY' && styles.segmentTextActive]} numberOfLines={1}>
            My Punch
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'MONTHLY' ? (
        <MonthlyAttendanceView
          isHrAdmin={isHrAdmin}
          apiOrigin={apiOrigin}
          onInspectSelfie={(log) => setInspectLog(log)}
        />
      ) : isHrAdmin && viewMode === 'TEAM' ? (
        <View>
          {/* PagarBook-Style Date Switcher */}
          <View style={styles.dateSwitchBar}>
            <TouchableOpacity style={styles.dateArrowBtn} onPress={() => shiftRegisterDate(-1)}>
              <Ionicons name="chevron-back" size={18} color="#0f172a" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.dateCenterBtn}
              onPress={() => setRegisterDate(todayIst)}
              activeOpacity={0.75}
            >
              <Ionicons name="calendar-outline" size={15} color="#0284c7" />
              <Text style={styles.dateCenterText} numberOfLines={1}>
                {dailyRegister?.displayDate || registerDate}
              </Text>
              {!dailyRegister?.isToday && (
                <Text style={styles.todayChipText}>Today</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.dateArrowBtn} onPress={() => shiftRegisterDate(1)}>
              <Ionicons name="chevron-forward" size={18} color="#0f172a" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.refreshChip} onPress={() => fetchDailyRegister(registerDate)}>
              <Ionicons name="refresh" size={14} color="#0284c7" />
            </TouchableOpacity>
          </View>

          {/* PagarBook-Style Summary KPI Tiles (Tap to Filter) */}
          {dailyRegister?.summary && (
            <View style={styles.dailyKpiRow}>
              {[
                { key: 'Present', label: 'Present', val: dailyRegister.summary.presentCount, color: '#15803d', border: '#10b981' },
                { key: 'Absent', label: 'Absent', val: dailyRegister.summary.absentCount, color: '#b91c1c', border: '#ef4444' },
                { key: 'Half Day', label: 'Half Day', val: dailyRegister.summary.halfDayCount, color: '#b45309', border: '#f59e0b' },
                { key: 'On Leave', label: 'Leave', val: dailyRegister.summary.onLeaveCount, color: '#6d28d9', border: '#8b5cf6' },
              ].map((tile) => {
                const active = registerFilter === tile.key;
                return (
                  <TouchableOpacity
                    key={tile.key}
                    style={[
                      styles.dailyKpiBox,
                      { borderTopColor: tile.border },
                      active && { backgroundColor: '#eff6ff', borderColor: '#0284c7' },
                    ]}
                    onPress={() => setRegisterFilter(active ? 'ALL' : tile.key)}
                  >
                    <Text style={[styles.dailyKpiVal, { color: tile.color }]}>{tile.val}</Text>
                    <Text style={styles.dailyKpiLbl} numberOfLines={1}>{tile.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Search + Reports Shortcut */}
          <View style={styles.registerControlRow}>
            <View style={styles.registerSearchWrap}>
              <Ionicons name="search-outline" size={16} color="#64748b" />
              <TextInput
                style={styles.registerSearchInput}
                placeholder="Search staff name, code, dept..."
                placeholderTextColor="#94a3b8"
                value={registerSearch}
                onChangeText={setRegisterSearch}
                autoCapitalize="none"
              />
            </View>
            <TouchableOpacity style={styles.reportsBtn} onPress={() => setViewMode('MONTHLY')}>
              <Ionicons name="document-text-outline" size={15} color="#ffffff" />
              <Text style={styles.reportsBtnText}>Reports</Text>
            </TouchableOpacity>
          </View>

          {registerFilter !== 'ALL' && (
            <TouchableOpacity style={styles.clearFilterPill} onPress={() => setRegisterFilter('ALL')}>
              <Text style={styles.clearFilterText}>Showing: {registerFilter} • Tap to show All</Text>
            </TouchableOpacity>
          )}

          {registerLoading ? (
            <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 24 }} />
          ) : (() => {
            const list = (dailyRegister?.employees || []).filter((emp) => {
              const q = registerSearch.trim().toLowerCase();
              const matchesSearch =
                !q ||
                emp.displayName?.toLowerCase().includes(q) ||
                emp.employeeCode?.toLowerCase().includes(q) ||
                emp.department?.toLowerCase().includes(q);
              const matchesFilter = registerFilter === 'ALL' || emp.status === registerFilter;
              return matchesSearch && matchesFilter;
            });

            if (list.length === 0) {
              return (
                <View style={styles.noHistoryBox}>
                  <Text style={styles.noHistoryText}>No matching staff attendance found for this date.</Text>
                </View>
              );
            }

            return list.map((emp) => {
              const att = emp.attendance;
              const hasIn = Boolean(att?.checkInTime);
              const hasOut = Boolean(att?.checkOutTime);
              const avatarUri = toMediaUrl(att?.checkInSelfie || emp.profilePhoto);
              const stBadge =
                emp.status === 'Present'
                  ? { bg: '#dcfce7', text: '#15803d' }
                  : emp.status === 'Half Day'
                    ? { bg: '#fef3c7', text: '#b45309' }
                    : emp.status === 'On Leave'
                      ? { bg: '#f3e8ff', text: '#6d28d9' }
                      : emp.status === 'Weekly Off'
                        ? { bg: '#f1f5f9', text: '#64748b' }
                        : { bg: '#fee2e2', text: '#b91c1c' };

              return (
                <View key={emp._id} style={styles.registerCard}>
                  <TouchableOpacity
                    style={styles.registerTopRow}
                    onPress={() => setMarkTargetEmp(emp)}
                    activeOpacity={0.8}
                  >
                    {avatarUri ? (
                      <Image source={{ uri: avatarUri }} style={styles.historyAvatar} />
                    ) : (
                      <View style={styles.historyAvatarPlaceholder}>
                        <Text style={styles.empInitialText}>
                          {emp.displayName?.[0]?.toUpperCase() || 'E'}
                        </Text>
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyDate} numberOfLines={1}>
                        {emp.displayName} ({emp.employeeCode})
                      </Text>
                      <Text style={styles.historySub} numberOfLines={1}>
                        {emp.department} • {emp.designation}
                      </Text>
                      {att?.checkInTime ? (
                        <Text style={styles.verifySub} numberOfLines={1}>
                          In: {formatShortTime(att.checkInFormatted, att.checkInTime)} • Out:{' '}
                          {hasOut ? formatShortTime(att.checkOutFormatted, att.checkOutTime) : 'Active'}
                          {att.totalWorkingHours ? ` • ${att.totalWorkingHours}` : ''}
                          {att.isLate ? ` • +${att.lateMinutes}m` : ''}
                        </Text>
                      ) : (
                        <Text style={[styles.verifySub, { color: '#64748b' }]}>
                          {emp.status === 'On Leave'
                            ? emp.leave?.leaveType || 'Approved Leave'
                            : emp.status === 'Weekly Off'
                              ? 'Sunday Weekly Off'
                              : 'Not punched in yet'}
                        </Text>
                      )}
                    </View>

                    <View style={[styles.statusBadge, { backgroundColor: stBadge.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: stBadge.text }]}>{emp.status}</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Quick PagarBook-style Inline Actions */}
                  <View style={styles.registerActionRow}>
                    <TouchableOpacity
                      style={[styles.regQuickBtn, { backgroundColor: hasIn ? '#f1f5f9' : '#dcfce7' }]}
                      onPress={() => handleMarkStaffAttendance(emp, 'PUNCH_IN')}
                      disabled={markingAction}
                    >
                      <Ionicons name="enter-outline" size={13} color={hasIn ? '#64748b' : '#15803d'} />
                      <Text style={[styles.regQuickText, { color: hasIn ? '#64748b' : '#15803d' }]}>
                        Punch In
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.regQuickBtn, { backgroundColor: hasIn && !hasOut ? '#dbeafe' : '#f1f5f9' }]}
                      onPress={() => handleMarkStaffAttendance(emp, 'PUNCH_OUT')}
                      disabled={markingAction}
                    >
                      <Ionicons name="exit-outline" size={13} color={hasIn && !hasOut ? '#1d4ed8' : '#64748b'} />
                      <Text style={[styles.regQuickText, { color: hasIn && !hasOut ? '#1d4ed8' : '#64748b' }]}>
                        Punch Out
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.regQuickBtn, { backgroundColor: '#fef3c7' }]}
                      onPress={() => handleMarkStaffAttendance(emp, 'Half Day')}
                      disabled={markingAction}
                    >
                      <Text style={[styles.regQuickText, { color: '#b45309' }]}>Half Day</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.regQuickBtn, { backgroundColor: '#0a192f' }]}
                      onPress={() => setMarkTargetEmp(emp)}
                    >
                      <Text style={[styles.regQuickText, { color: '#ffffff' }]}>More</Text>
                    </TouchableOpacity>

                    {(att?.checkInSelfie || att?.checkOutSelfie) && (
                      <TouchableOpacity
                        style={[styles.regSelfieIconBtn]}
                        onPress={() =>
                          setInspectLog({
                            ...att,
                            dateString: registerDate,
                            employeeId: {
                              displayName: emp.displayName,
                              employeeCode: emp.employeeCode,
                              faceReferencePhoto: emp.faceReferencePhoto,
                            },
                          })
                        }
                      >
                        <Ionicons name="camera" size={14} color="#0284c7" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            });
          })()}
        </View>
      ) : (
        <>
      {/* HR-Locked Face ID & Biometric Status Card */}
      <View style={styles.faceStatusCard}>
        <View style={styles.faceStatusLeft}>
          {punchStatus?.faceReferencePhoto ? (
            <Image
              source={{ uri: toMediaUrl(punchStatus.faceReferencePhoto) }}
              style={styles.refAvatar}
            />
          ) : (
            <View style={[styles.refAvatarPlaceholder, !faceEnrolled && { backgroundColor: '#fef3c7' }]}>
              <Ionicons
                name={faceEnrolled ? 'shield-checkmark' : 'lock-closed-outline'}
                size={20}
                color={faceEnrolled ? '#0284c7' : '#d97706'}
              />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.faceStatusTitle}>
              {faceEnrolled ? 'HR Face ID Active' : 'HR Face ID Not Set'}
            </Text>
            <Text style={styles.faceStatusSub}>
              {faceEnrolled
                ? 'Only this HR-registered face can mark attendance'
                : 'Ask HR to set your official face in Admin Dashboard'}
            </Text>
          </View>
        </View>
        <View style={[styles.lockPill, faceEnrolled ? styles.lockPillOk : styles.lockPillWarn]}>
          <Ionicons
            name={faceEnrolled ? 'checkmark-circle' : 'alert-circle'}
            size={13}
            color={faceEnrolled ? '#15803d' : '#b45309'}
          />
          <Text style={[styles.lockPillText, { color: faceEnrolled ? '#15803d' : '#b45309' }]}>
            {faceEnrolled ? 'HR Locked' : 'Pending HR'}
          </Text>
        </View>
      </View>

      {/* HR-Locked Biometric Status Bar */}
      <View style={styles.faceStatusCard}>
        <View style={styles.faceStatusLeft}>
          <View
            style={[
              styles.refAvatarPlaceholder,
              { backgroundColor: biometricEnrolled ? '#dcfce7' : biometricSetupAllowed ? '#e0f2fe' : '#f1f5f9' },
            ]}
          >
            <Ionicons
              name="finger-print"
              size={20}
              color={biometricEnrolled ? '#15803d' : biometricSetupAllowed ? '#0284c7' : '#64748b'}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.faceStatusTitle}>
              {biometricEnrolled
                ? 'Device Biometric Locked'
                : biometricSetupAllowed
                  ? 'HR Authorized Biometric Setup'
                  : 'Device Biometric Locked by HR'}
            </Text>
            <Text style={styles.faceStatusSub}>
              {biometricEnrolled
                ? 'Strictly bound to this device & fingerprint/FaceID'
                : biometricSetupAllowed
                  ? 'Tap Bind Biometric to lock this device'
                  : 'Ask HR to authorize device biometric registration'}
            </Text>
          </View>
        </View>
        {biometricSetupAllowed && !biometricEnrolled && (
          <TouchableOpacity style={styles.enrollBtn} onPress={handleBindBiometric} disabled={loading}>
            <Ionicons name="finger-print" size={14} color="#0284c7" />
            <Text style={styles.enrollBtnText}>Bind</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Live Digital Clock & Face / Biometric Punch Card */}
      <View style={styles.clockCard}>
        <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
        <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
        <View style={styles.locationPill}>
          <Ionicons name="scan" size={14} color="#38bdf8" />
          <Text style={styles.locationText}>India / Mumbai Time (IST • Asia/Kolkata)</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.punchBtn,
            isShiftCompleted
              ? styles.punchBtnDone
              : isCheckedIn
                ? styles.punchBtnOut
                : styles.punchBtnIn,
            (loading || !faceEnrolled) && { opacity: 0.75 },
          ]}
          onPress={() => openFaceCamera(isCheckedIn ? 'OUT' : 'IN')}
          disabled={loading || isShiftCompleted}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator size="large" color="#ffffff" />
          ) : (
            <>
              <Ionicons
                name={isShiftCompleted ? 'checkmark-done-circle' : 'camera'}
                size={46}
                color="#ffffff"
              />
              <Text style={styles.punchBtnText}>
                {isShiftCompleted
                  ? 'SHIFT DONE'
                  : isCheckedIn
                    ? 'FACE PUNCH OUT'
                    : 'FACE PUNCH IN'}
              </Text>
              <Text style={styles.punchBtnSubtext}>
                {isShiftCompleted
                  ? 'Attendance Logged Today'
                  : isCheckedIn
                    ? 'Verify Face to End Shift'
                    : 'Verify Face to Start Shift'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Secondary Biometric Device Punch Button */}
        {!isShiftCompleted && (
          <TouchableOpacity
            style={[
              styles.bioSecondaryBtn,
              !biometricEnrolled && !biometricSetupAllowed && { opacity: 0.6 },
            ]}
            onPress={handleBiometricPunch}
            disabled={loading}
          >
            <Ionicons name="finger-print" size={18} color="#38bdf8" />
            <Text style={styles.bioSecondaryText}>
              {biometricSetupAllowed && !biometricEnrolled
                ? isCheckedIn
                  ? 'Bind & Biometric Punch OUT'
                  : 'Bind & Biometric Punch IN'
                : isCheckedIn
                  ? 'Biometric Punch OUT'
                  : 'Biometric Punch IN'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Today's Status Box */}
      <View style={styles.statusBox}>
        <View style={styles.statusItem}>
          <Ionicons name="enter-outline" size={20} color="#10b981" />
          <Text style={styles.statusLabel}>Clock In</Text>
          <Text style={styles.statusVal}>
            {formatShortTime(punchToday?.checkInFormatted, punchToday?.checkInTime)}
          </Text>
        </View>

        <View style={styles.dividerVertical} />

        <View style={styles.statusItem}>
          <Ionicons name="exit-outline" size={20} color="#ef4444" />
          <Text style={styles.statusLabel}>Clock Out</Text>
          <Text style={styles.statusVal}>
            {formatShortTime(punchToday?.checkOutFormatted, punchToday?.checkOutTime)}
          </Text>
        </View>

        <View style={styles.dividerVertical} />

        <View style={styles.statusItem}>
          <Ionicons name="hourglass-outline" size={20} color="#0284c7" />
          <Text style={styles.statusLabel}>Total Hours</Text>
          <Text style={styles.statusVal}>
            {punchToday?.totalWorkingHours || '0h 0m'}
          </Text>
        </View>
      </View>

      {/* Today's Captured Face Selfies */}
      {(punchToday?.checkInSelfie || punchToday?.checkOutSelfie) && (
        <View style={styles.todaySelfiesCard}>
          <Text style={styles.todaySelfiesTitle}>
            Today's Verified Face Capture
            {punchToday?.faceMatchScore ? ` (${punchToday.faceMatchScore}% Match)` : ''}
          </Text>
          <View style={styles.todaySelfiesRow}>
            {punchToday?.checkInSelfie && (
              <View style={styles.selfieTile}>
                <Image
                  source={{ uri: toMediaUrl(punchToday.checkInSelfie) }}
                  style={styles.selfieThumb}
                />
                <Text style={styles.selfieCaption}>
                  In • {formatShortTime(punchToday.checkInFormatted, punchToday.checkInTime)}
                </Text>
              </View>
            )}
            {punchToday?.checkOutSelfie && (
              <View style={styles.selfieTile}>
                <Image
                  source={{ uri: toMediaUrl(punchToday.checkOutSelfie) }}
                  style={styles.selfieThumb}
                />
                <Text style={styles.selfieCaption}>
                  Out • {formatShortTime(punchToday.checkOutFormatted, punchToday.checkOutTime)}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Shift Rules */}
      <View style={styles.policyCard}>
        <Ionicons name="shield-checkmark" size={18} color="#0284c7" />
        <Text style={styles.policyText}>
          Strict Identity Policy: Only the face or biometric device registered by HR can mark attendance. Time is locked to India Time (09:00 AM shift, 15m grace).
        </Text>
      </View>

      {/* History */}
      <Text style={styles.historyHeading}>Recent Attendance Records</Text>
      {fetching ? (
        <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 20 }} />
      ) : Array.isArray(history) && history.length > 0 ? (
        history.slice(0, 5).map((log, idx) => (
          <View key={log._id || idx} style={styles.historyRow}>
            <View style={styles.historyLeft}>
              {log.checkInSelfie ? (
                <Image
                  source={{ uri: toMediaUrl(log.checkInSelfie) }}
                  style={styles.historyAvatar}
                />
              ) : (
                <View style={styles.historyAvatarPlaceholder}>
                  <Ionicons name="finger-print-outline" size={18} color="#64748b" />
                </View>
              )}
              <View>
                <Text style={styles.historyDate}>
                  {log.dateString || (log.date ? new Date(log.date).toLocaleDateString() : 'Workday')}
                </Text>
                <Text style={styles.historySub}>
                  In: {formatShortTime(log.checkInFormatted, log.checkInTime)} • Out:{' '}
                  {log.checkOutTime ? formatShortTime(log.checkOutFormatted, log.checkOutTime) : 'Active'}
                  {log.faceMatchScore ? ` • ${log.faceMatchScore}% Face` : ''}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: log.status === 'Present' ? '#dcfce7' : '#fee2e2' },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: log.status === 'Present' ? '#15803d' : '#b91c1c' },
                ]}
              >
                {log.status || 'LOGGED'}
              </Text>
            </View>
          </View>
        ))
      ) : (
        <View style={styles.noHistoryBox}>
          <Text style={styles.noHistoryText}>Your logged attendance records will appear here.</Text>
        </View>
      )}
        </>
      )}

      {/* Team Face Selfie Inspector Modal */}
      <Modal
        visible={Boolean(inspectLog)}
        transparent
        animationType="fade"
        onRequestClose={() => setInspectLog(null)}
      >
        <View style={styles.inspectOverlay}>
          <View style={styles.inspectCard}>
            <View style={styles.inspectHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inspectTitle}>
                  {inspectLog?.employeeId?.displayName || 'Employee'}
                </Text>
                <Text style={styles.inspectSub}>
                  {inspectLog?.employeeId?.employeeCode || 'EMP'} • {inspectLog?.dateString || ''}
                  {inspectLog?.faceMatchScore ? ` • ${inspectLog.faceMatchScore}% Face Match` : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setInspectLog(null)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            <View style={styles.inspectGrid}>
              {inspectLog?.employeeId?.faceReferencePhoto && (
                <View style={styles.inspectBox}>
                  <Image
                    source={{ uri: toMediaUrl(inspectLog.employeeId.faceReferencePhoto) }}
                    style={styles.inspectImg}
                  />
                  <Text style={styles.inspectLbl}>HR Face ID</Text>
                </View>
              )}
              {inspectLog?.checkInSelfie && (
                <View style={styles.inspectBox}>
                  <Image
                    source={{ uri: toMediaUrl(inspectLog.checkInSelfie) }}
                    style={styles.inspectImg}
                  />
                  <Text style={styles.inspectLbl}>
                    In ({formatShortTime(inspectLog.checkInFormatted, inspectLog.checkInTime)})
                  </Text>
                </View>
              )}
              {inspectLog?.checkOutSelfie && (
                <View style={styles.inspectBox}>
                  <Image
                    source={{ uri: toMediaUrl(inspectLog.checkOutSelfie) }}
                    style={styles.inspectImg}
                  />
                  <Text style={styles.inspectLbl}>
                    Out ({formatShortTime(inspectLog.checkOutFormatted, inspectLog.checkOutTime)})
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* PagarBook-Style Staff Mark / Punch Action Sheet Modal */}
      <Modal
        visible={Boolean(markTargetEmp)}
        transparent
        animationType="slide"
        onRequestClose={() => !markingAction && setMarkTargetEmp(null)}
      >
        <View style={styles.markSheetOverlay}>
          <View style={styles.markSheetCard}>
            <View style={styles.markSheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.markSheetTitle}>{markTargetEmp?.displayName}</Text>
                <Text style={styles.markSheetSub}>
                  {markTargetEmp?.employeeCode} • {markTargetEmp?.department} • {dailyRegister?.displayDate || registerDate}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => !markingAction && setMarkTargetEmp(null)}
                style={styles.markCloseBtn}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <View style={styles.markPunchRow}>
              <TouchableOpacity
                style={[styles.markBigBtn, { backgroundColor: '#dcfce7', borderColor: '#86efac' }]}
                onPress={() => handleMarkStaffAttendance(markTargetEmp, 'PUNCH_IN')}
                disabled={markingAction}
              >
                <Ionicons name="enter-outline" size={20} color="#15803d" />
                <Text style={[styles.markBigBtnText, { color: '#15803d' }]}>Punch In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.markBigBtn, { backgroundColor: '#dbeafe', borderColor: '#93c5fd' }]}
                onPress={() => handleMarkStaffAttendance(markTargetEmp, 'PUNCH_OUT')}
                disabled={markingAction}
              >
                <Ionicons name="exit-outline" size={20} color="#1d4ed8" />
                <Text style={[styles.markBigBtnText, { color: '#1d4ed8' }]}>Punch Out</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.markSectionLbl}>Mark Day Status</Text>
            <View style={styles.markStatusRow}>
              <TouchableOpacity
                style={[styles.markStatusBtn, { backgroundColor: '#10b981' }]}
                onPress={() => handleMarkStaffAttendance(markTargetEmp, 'Present')}
                disabled={markingAction}
              >
                <Text style={styles.markStatusText}>Present</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.markStatusBtn, { backgroundColor: '#f59e0b' }]}
                onPress={() => handleMarkStaffAttendance(markTargetEmp, 'Half Day')}
                disabled={markingAction}
              >
                <Text style={styles.markStatusText}>Half Day</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.markStatusBtn, { backgroundColor: '#ef4444' }]}
                onPress={() => handleMarkStaffAttendance(markTargetEmp, 'Absent')}
                disabled={markingAction}
              >
                <Text style={styles.markStatusText}>Absent</Text>
              </TouchableOpacity>
            </View>

            {markingAction && (
              <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 12 }} />
            )}
          </View>
        </View>
      </Modal>

      {/* Front Camera Face Verification Modal */}
      <Modal
        visible={cameraModalVisible}
        animationType="slide"
        onRequestClose={() => !loading && setCameraModalVisible(false)}
      >
        <View style={styles.camModalContainer}>
          <View style={styles.camHeader}>
            <View>
              <Text style={styles.camHeaderTitle}>{modalTitle}</Text>
              <Text style={styles.camHeaderSub}>
                {capturedPhoto
                  ? 'Review photo and verify against HR Face ID'
                  : 'Position your face inside the oval frame'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => !loading && setCameraModalVisible(false)}
              style={styles.camCloseBtn}
            >
              <Ionicons name="close" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <View style={styles.camViewportWrap}>
            {capturedPhoto ? (
              <Image
                source={{ uri: capturedPhoto.uri }}
                style={styles.camPreviewImg}
                resizeMode="cover"
              />
            ) : (
              <>
                <CameraView
                  ref={cameraRef}
                  style={styles.camView}
                  facing="front"
                  mirror={true}
                  onCameraReady={() => setCameraReady(true)}
                />
                <View pointerEvents="none" style={styles.faceGuideOverlay}>
                  <View style={styles.faceOval} />
                  <Text style={styles.faceGuideText}>Look straight at camera • 1 face only</Text>
                </View>
              </>
            )}
          </View>

          <View style={styles.camFooter}>
            {capturedPhoto ? (
              <View style={styles.camConfirmRow}>
                <TouchableOpacity
                  style={styles.retakeBtn}
                  onPress={() => {
                    setCameraReady(false);
                    setCapturedPhoto(null);
                  }}
                  disabled={loading}
                >
                  <Ionicons name="refresh" size={18} color="#ffffff" />
                  <Text style={styles.retakeBtnText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmPunchBtn, loading && { opacity: 0.7 }]}
                  onPress={handleSubmitFaceAttendance}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#071324" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#071324" />
                      <Text style={styles.confirmPunchText}>
                        {captureMode === 'OUT' ? 'Verify & Punch OUT' : 'Verify & Punch IN'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.shutterBtn, (!cameraReady || capturing) && { opacity: 0.6 }]}
                onPress={handleCaptureSelfie}
                disabled={!cameraReady || capturing}
              >
                {capturing ? (
                  <ActivityIndicator color="#071324" />
                ) : (
                  <View style={styles.shutterInner} />
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  faceStatusCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faceStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  refAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: '#06b6d4',
  },
  refAvatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceStatusTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  faceStatusSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  lockPillOk: {
    backgroundColor: '#dcfce7',
  },
  lockPillWarn: {
    backgroundColor: '#fef3c7',
  },
  lockPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  enrollBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  enrollBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
  },
  clockCard: {
    backgroundColor: '#071324',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  dateText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  timeText: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '900',
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 20,
    gap: 6,
  },
  locationText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
  },
  punchBtn: {
    width: 174,
    height: 174,
    borderRadius: 87,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
  },
  punchBtnIn: {
    backgroundColor: '#10b981',
  },
  punchBtnOut: {
    backgroundColor: '#ef4444',
  },
  punchBtnDone: {
    backgroundColor: '#0284c7',
  },
  punchBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    marginTop: 6,
    textAlign: 'center',
  },
  punchBtnSubtext: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 10,
    marginTop: 3,
    textAlign: 'center',
  },
  bioSecondaryBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  bioSecondaryText: {
    color: '#e0f2fe',
    fontSize: 13,
    fontWeight: '700',
  },
  statusBox: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statusItem: {
    alignItems: 'center',
    flex: 1,
  },
  statusLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  statusVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  dividerVertical: {
    width: 1,
    height: 36,
    backgroundColor: '#e2e8f0',
  },
  todaySelfiesCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  todaySelfiesTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
  },
  todaySelfiesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  selfieTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selfieThumb: {
    width: '100%',
    height: 110,
    borderRadius: 8,
    marginBottom: 6,
  },
  selfieCaption: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  policyCard: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  policyText: {
    flex: 1,
    color: '#0369a1',
    fontSize: 11,
    lineHeight: 16,
  },
  historyHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
  },
  historyRow: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  historyAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  historyAvatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyDate: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  historySub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  noHistoryBox: {
    padding: 20,
    alignItems: 'center',
  },
  noHistoryText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  camModalContainer: {
    flex: 1,
    backgroundColor: '#030a13',
  },
  camHeader: {
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#071324',
  },
  camHeaderTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  camHeaderSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  camCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  camViewportWrap: {
    flex: 1,
    margin: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  camView: {
    flex: 1,
  },
  camPreviewImg: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  faceGuideOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceOval: {
    width: 230,
    height: 300,
    borderRadius: 150,
    borderWidth: 3,
    borderColor: '#38bdf8',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  faceGuideText: {
    marginTop: 18,
    backgroundColor: 'rgba(7, 19, 36, 0.78)',
    color: '#e0f2fe',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  camFooter: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 26,
    paddingTop: 12,
    alignItems: 'center',
  },
  shutterBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#38bdf8',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ffffff',
  },
  camConfirmRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  retakeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1e293b',
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  retakeBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  confirmPunchBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#38bdf8',
    paddingVertical: 15,
    borderRadius: 14,
  },
  confirmPunchText: {
    color: '#071324',
    fontSize: 14,
    fontWeight: '900',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#0a192f',
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  segmentTextActive: {
    color: '#ffffff',
  },
  teamHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refreshChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  refreshChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
  },
  verifySub: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284c7',
    marginTop: 2,
  },
  inspectOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  inspectCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
  },
  inspectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  inspectTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  inspectSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  inspectGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  inspectBox: {
    flex: 1,
    alignItems: 'center',
  },
  inspectImg: {
    width: '100%',
    height: 125,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  inspectLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
    marginTop: 5,
  },
  dateSwitchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
    gap: 6,
  },
  dateArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateCenterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  dateCenterText: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  todayChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dailyKpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 10,
  },
  dailyKpiBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderTopWidth: 3,
    alignItems: 'center',
  },
  dailyKpiVal: { fontSize: 17, fontWeight: '900' },
  dailyKpiLbl: { fontSize: 10, fontWeight: '700', color: '#64748b', marginTop: 2 },
  registerControlRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  registerSearchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
  },
  registerSearchInput: { flex: 1, fontSize: 13, color: '#0f172a' },
  reportsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0a192f',
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 42,
  },
  reportsBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  clearFilterPill: {
    backgroundColor: '#e0f2fe',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  clearFilterText: { fontSize: 11, fontWeight: '700', color: '#0284c7' },
  registerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  registerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empInitialText: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  registerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  regQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  regQuickText: { fontSize: 10, fontWeight: '800' },
  regSelfieIconBtn: {
    width: 30,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  markSheetCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  markSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  markSheetTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  markSheetSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  markCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markPunchRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  markBigBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  markBigBtnText: { fontSize: 13, fontWeight: '800' },
  markSectionLbl: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 8, textTransform: 'uppercase' },
  markStatusRow: { flexDirection: 'row', gap: 8 },
  markStatusBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  markStatusText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
});
