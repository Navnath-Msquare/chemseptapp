import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { COLORS } from '../config/constants';
import api, { getApiBaseUrl } from '../services/api';
import { storage } from '../services/storage';
import { toMediaUrl } from '../utils/role';
import { MonthlyAttendanceModal } from '../components/MonthlyAttendanceView';

const ROLES = [
  { label: 'Employee', value: 'EMPLOYEE' },
  { label: 'HR Admin', value: 'HR_ADMIN' },
  { label: 'Manager', value: 'MANAGER' },
];

const STATUS_OPTIONS = ['ALL', 'Active', 'On Leave', 'Suspended', 'Resigned', 'Terminated'];
const EDIT_STATUS_OPTIONS = ['Active', 'On Leave', 'Suspended', 'Resigned', 'Terminated'];

export default function EmployeesScreen() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiOrigin, setApiOrigin] = useState('');

  // Selected employee modal
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Monthly Attendance modal
  const [monthlyEmp, setMonthlyEmp] = useState(null);

  // Edit employee modal
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [editForm, setEditForm] = useState({
    _id: '',
    employeeCode: '',
    displayName: '',
    officialEmail: '',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    departmentId: '',
    designationId: '',
    status: 'Active',
    workLocation: 'Nighoje-Kuruli Plant, Pune',
    salaryType: 'Monthly',
    baseSalary: '25000',
    overtimeHourlyRate: '0',
  });

  // Add employee modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    employeeCode: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
    officialEmail: '',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    emergencyContactPhone: '',
    departmentId: '',
    designationId: '',
    workLocation: 'Nighoje-Kuruli Plant, Pune',
    salaryType: 'Monthly',
    baseSalary: '25000',
    overtimeHourlyRate: '0',
    roleSlug: 'EMPLOYEE',
    initialPassword: 'Chemsept@2026',
  });

  // HR camera enrollment modal
  const [permission, requestPermission] = useCameraPermissions();
  const [camVisible, setCamVisible] = useState(false);
  const [camTargetEmp, setCamTargetEmp] = useState(null);
  const [camFacing, setCamFacing] = useState('back');
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const cameraRef = useRef(null);

  const loadOrigin = async () => {
    const base = await getApiBaseUrl();
    setApiOrigin(base.replace(/\/api\/v1\/?$/, ''));
  };

  const fetchData = useCallback(async () => {
    try {
      const [empRes, deptRes, desigRes] = await Promise.all([
        api.get('/employees?limit=500'),
        api.get('/departments'),
        api.get('/designations'),
      ]);
      if (empRes.data?.success) {
        setEmployees(empRes.data.data || []);
      }
      if (deptRes.data?.success) {
        const depts = deptRes.data.data || [];
        setDepartments(depts);
        if (depts.length) {
          setForm((p) => (p.departmentId ? p : { ...p, departmentId: depts[0]._id }));
        }
      }
      if (desigRes.data?.success) {
        const desigs = desigRes.data.data || [];
        setDesignations(desigs);
        if (desigs.length) {
          setForm((p) => (p.designationId ? p : { ...p, designationId: desigs[0]._id }));
        }
      }
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to load employee records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrigin();
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const filtered = employees.filter((emp) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      emp.displayName?.toLowerCase().includes(q) ||
      emp.employeeCode?.toLowerCase().includes(q) ||
      emp.officialEmail?.toLowerCase().includes(q) ||
      emp.personal?.personalMobile?.toLowerCase().includes(q);
    const empDeptId = emp.departmentId?._id || emp.departmentId;
    const matchesDept = selectedDept === 'ALL' || empDeptId === selectedDept;
    const matchesStatus = selectedStatus === 'ALL' || emp.status === selectedStatus;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const faceSetCount = employees.filter((e) => Boolean(e.faceReferencePhoto)).length;
  const activeCount = employees.filter((e) => e.status === 'Active').length;

  const openEditModal = (emp) => {
    setEditForm({
      _id: emp._id,
      employeeCode: emp.employeeCode || '',
      displayName: emp.displayName || '',
      officialEmail: emp.officialEmail || '',
      personalMobile: emp.personal?.personalMobile || '',
      address: emp.personal?.address || '',
      bloodGroup: emp.personal?.bloodGroup || '',
      emergencyContactName: emp.personal?.emergencyContactName || '',
      emergencyContactPhone: emp.personal?.emergencyContactPhone || '',
      departmentId: emp.departmentId?._id || emp.departmentId || departments[0]?._id || '',
      designationId: emp.designationId?._id || emp.designationId || designations[0]?._id || '',
      status: emp.status || 'Active',
      workLocation: emp.workLocation || 'Nighoje-Kuruli Plant, Pune',
      salaryType: emp.financial?.salaryType || 'Monthly',
      baseSalary: String(emp.financial?.baseSalary ?? 25000),
      overtimeHourlyRate: String(emp.financial?.overtimeHourlyRate ?? 0),
    });
    setEditModalVisible(true);
  };

  const handleUpdateEmployee = async () => {
    if (!editForm.displayName.trim() || !editForm.officialEmail.trim()) {
      Alert.alert('Required Fields', 'Display Name and Official Email are required.');
      return;
    }
    try {
      setUpdating(true);
      const res = await api.put(`/employees/${editForm._id}`, {
        displayName: editForm.displayName.trim(),
        officialEmail: editForm.officialEmail.trim().toLowerCase(),
        departmentId: editForm.departmentId,
        designationId: editForm.designationId,
        status: editForm.status,
        workLocation: editForm.workLocation.trim() || 'Nighoje-Kuruli Plant, Pune',
        timezone: 'Asia/Kolkata',
        personal: {
          personalMobile: editForm.personalMobile.trim(),
          address: editForm.address.trim(),
          bloodGroup: editForm.bloodGroup.trim(),
          emergencyContactName: editForm.emergencyContactName.trim(),
          emergencyContactPhone: editForm.emergencyContactPhone.trim(),
        },
        financial: {
          salaryType: editForm.salaryType || 'Monthly',
          baseSalary: Number(editForm.baseSalary) || 0,
          overtimeHourlyRate: Number(editForm.overtimeHourlyRate) || 0,
        },
      });
      if (res.data?.success) {
        setEditModalVisible(false);
        setSelectedEmp(null);
        Alert.alert('Updated', 'Employee record updated.');
        await fetchData();
      } else {
        Alert.alert('Error', res.data?.message || 'Update failed.');
      }
    } catch (err) {
      Alert.alert('Update Failed', err.response?.data?.message || err.message || 'Server error');
    } finally {
      setUpdating(false);
    }
  };

  const handleExportDirectory = async () => {
    if (!filtered.length) {
      Alert.alert('No Records', 'No employees to export.');
      return;
    }
    try {
      const header = 'Employee Code,Full Name,Department,Designation,Email,Contact,Status,Joining Date';
      const rows = filtered.map((emp) => {
        const joined = emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString('en-IN') : '';
        return `${emp.employeeCode || ''},"${emp.displayName || ''}","${emp.departmentId?.name || ''}","${
          emp.designationId?.title || ''
        }",${emp.officialEmail || ''},"${emp.personal?.personalMobile || ''}",${emp.status || ''},${joined}`;
      });
      await Share.share({
        title: 'ChemSepT Employee Directory',
        message: [header, ...rows].join('\n'),
      });
    } catch (err) {
      Alert.alert('Export Failed', err.message);
    }
  };

  const openAddModal = () => {
    setForm((p) => ({
      ...p,
      firstName: '',
      lastName: '',
      employeeCode: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
      officialEmail: '',
      personalMobile: '',
      address: '',
      bloodGroup: '',
      emergencyContactPhone: '',
      workLocation: 'Nighoje-Kuruli Plant, Pune',
      salaryType: 'Monthly',
      baseSalary: '25000',
      overtimeHourlyRate: '0',
      roleSlug: 'EMPLOYEE',
      initialPassword: 'Chemsept@2026',
    }));
    setAddModalVisible(true);
  };

  const handleCreateEmployee = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.officialEmail.trim() || !form.employeeCode.trim()) {
      Alert.alert('Required Fields', 'Please enter First Name, Last Name, Employee Code, and Official Email.');
      return;
    }
    if (!form.departmentId || !form.designationId) {
      Alert.alert('Missing Selection', 'Please select Department and Designation.');
      return;
    }

    try {
      setCreating(true);
      const payload = {
        employeeCode: form.employeeCode.trim().toUpperCase(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        displayName: `${form.firstName.trim()} ${form.lastName.trim()}`,
        officialEmail: form.officialEmail.trim().toLowerCase(),
        departmentId: form.departmentId,
        designationId: form.designationId,
        workLocation: form.workLocation.trim() || 'Nighoje-Kuruli Plant, Pune',
        timezone: 'Asia/Kolkata',
        roleSlug: form.roleSlug,
        initialPassword: form.initialPassword || 'Chemsept@2026',
        personal: {
          personalMobile: form.personalMobile.trim(),
          address: form.address.trim(),
          bloodGroup: form.bloodGroup.trim(),
          emergencyContactPhone: form.emergencyContactPhone.trim(),
        },
        financial: {
          salaryType: form.salaryType || 'Monthly',
          baseSalary: Number(form.baseSalary) || 0,
          overtimeHourlyRate: Number(form.overtimeHourlyRate) || 0,
        },
      };

      const res = await api.post('/employees', payload);
      if (res.data?.success) {
        setAddModalVisible(false);
        const createdEmp = res.data.data?.employee;
        const creds = res.data.data?.loginCredentials;
        setCreatedCreds({
          name: payload.displayName,
          email: creds?.email || payload.officialEmail,
          password: creds?.password || payload.initialPassword,
          role: creds?.role || payload.roleSlug,
          employee: createdEmp,
        });
        await fetchData();
      } else {
        Alert.alert('Error', res.data?.message || 'Could not create employee.');
      }
    } catch (err) {
      Alert.alert('Creation Failed', err.response?.data?.message || err.message || 'Server error');
    } finally {
      setCreating(false);
    }
  };

  const openHrFaceCamera = async (emp) => {
    if (!permission?.granted) {
      const perm = await requestPermission();
      if (!perm.granted) {
        Alert.alert('Camera Required', 'Please enable camera permission to capture employee Face ID.');
        return;
      }
    }
    setCamTargetEmp(emp);
    setCapturedPhoto(null);
    setCameraReady(false);
    setCamVisible(true);
  };

  const handleCaptureFace = async () => {
    if (!cameraRef.current || !cameraReady || capturing) return;
    try {
      setCapturing(true);
      const raw = await cameraRef.current.takePictureAsync({ quality: 0.75 });
      const resized = await manipulateAsync(
        raw.uri,
        [{ resize: { width: 520 } }],
        { compress: 0.75, format: SaveFormat.JPEG }
      );
      setCapturedPhoto(resized);
    } catch (err) {
      Alert.alert('Camera Error', err.message || 'Could not capture photo.');
    } finally {
      setCapturing(false);
    }
  };

  const handleSaveEmployeeFace = async () => {
    if (!camTargetEmp || !capturedPhoto?.uri) return;
    try {
      setActionLoading(true);
      const baseUrl = await getApiBaseUrl();
      const token = await storage.getItem('access_token');
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const resp = await fetch(capturedPhoto.uri);
        const blob = await resp.blob();
        formData.append('facePhoto', blob, `hr-face-${Date.now()}.jpg`);
      } else {
        formData.append('facePhoto', {
          uri: capturedPhoto.uri,
          name: `hr-face-${Date.now()}.jpg`,
          type: 'image/jpeg',
        });
      }

      const response = await fetch(`${baseUrl}/employees/${camTargetEmp._id}/face-enroll`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const data = await response.json();
      if (response.ok && data?.success) {
        setCamVisible(false);
        setCapturedPhoto(null);
        Alert.alert('Face ID Saved', data.message || 'Official Face ID set and locked.');
        await fetchData();
        if (selectedEmp && selectedEmp._id === camTargetEmp._id) {
          setSelectedEmp((p) =>
            p
              ? {
                  ...p,
                  faceReferencePhoto: data.data?.faceReferencePhoto,
                  faceEnrolledAt: data.data?.faceEnrolledAt,
                }
              : null
          );
        }
      } else {
        Alert.alert('Face Enrollment Failed', data?.message || 'Could not verify clear face in photo.');
      }
    } catch (err) {
      Alert.alert('Upload Error', err.message || 'Failed to save Face ID.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAuthorizeBiometric = async (emp, action) => {
    try {
      setActionLoading(true);
      const res = await api.post(`/employees/${emp._id}/biometric-authorize`, { action });
      if (res.data?.success) {
        Alert.alert('Biometric Updated', res.data.message);
        await fetchData();
        setSelectedEmp((p) =>
          p
            ? {
                ...p,
                biometricEnrolledAt: null,
                biometricSetupAllowed: res.data.data?.biometricSetupAllowed,
              }
            : null
        );
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed updating biometric state.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeactivateEmployee = (emp) => {
    Alert.alert(
      'Deactivate Employee',
      `Are you sure you want to deactivate ${emp.displayName} (${emp.employeeCode})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);
              const res = await api.delete(`/employees/${emp._id}`);
              if (res.data?.success) {
                setSelectedEmp(null);
                Alert.alert('Updated', `${emp.displayName} deactivated.`);
                fetchData();
              }
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to deactivate employee.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.cyan} />}
      >
        {/* Directory Banner Header (matches Web Dashboard) */}
        <View style={styles.dirBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.dirCategory}>HR MANAGEMENT</Text>
            <Text style={styles.dirTitle}>Employee Directory</Text>
            <Text style={styles.dirSub}>
              Showing {filtered.length} of {employees.length} registered employees
            </Text>
          </View>
          <TouchableOpacity style={styles.exportDirBtn} onPress={handleExportDirectory}>
            <Ionicons name="share-outline" size={15} color="#0a192f" />
            <Text style={styles.exportDirText}>CSV</Text>
          </TouchableOpacity>
        </View>

        {/* Top Summary Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { borderLeftColor: '#0284c7' }]}>
            <Text style={styles.statVal}>{employees.length}</Text>
            <Text style={styles.statLbl}>Total Staff</Text>
          </View>
          <View style={[styles.statBox, { borderLeftColor: '#10b981' }]}>
            <Text style={styles.statVal}>{activeCount}</Text>
            <Text style={styles.statLbl}>Active</Text>
          </View>
          <View style={[styles.statBox, { borderLeftColor: '#06b6d4' }]}>
            <Text style={styles.statVal}>{faceSetCount}</Text>
            <Text style={styles.statLbl}>Face ID Set</Text>
          </View>
        </View>

        {/* Add Employee CTA + Search */}
        <View style={styles.topControls}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={17} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search name, ID, email, mobile..."
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
            />
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="person-add" size={16} color="#ffffff" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* Department Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptScroll}>
          <TouchableOpacity
            style={[styles.deptChip, selectedDept === 'ALL' && styles.deptChipActive]}
            onPress={() => setSelectedDept('ALL')}
          >
            <Text style={[styles.deptChipText, selectedDept === 'ALL' && styles.deptChipTextActive]}>
              All Depts
            </Text>
          </TouchableOpacity>
          {departments.map((d) => (
            <TouchableOpacity
              key={d._id}
              style={[styles.deptChip, selectedDept === d._id && styles.deptChipActive]}
              onPress={() => setSelectedDept(d._id)}
            >
              <Text style={[styles.deptChipText, selectedDept === d._id && styles.deptChipTextActive]}>
                {d.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Status Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusScroll}>
          {STATUS_OPTIONS.map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.statusChip, selectedStatus === st && styles.statusChipActive]}
              onPress={() => setSelectedStatus(st)}
            >
              <Text style={[styles.statusChipText, selectedStatus === st && styles.statusChipTextActive]}>
                {st === 'ALL' ? 'All Status' : st}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Employee Cards */}
        {loading ? (
          <ActivityIndicator color={COLORS.primaryNavy} style={{ marginTop: 30 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="people-outline" size={38} color="#94a3b8" />
            <Text style={styles.emptyText}>No matching employees found.</Text>
          </View>
        ) : (
          filtered.map((emp) => {
            const photo = toMediaUrl(apiOrigin, emp.faceReferencePhoto || emp.profilePhoto);
            const isActive = emp.status === 'Active';
            const joinedStr = emp.joiningDate
              ? new Date(emp.joiningDate).toLocaleDateString('en-IN')
              : '—';
            return (
              <TouchableOpacity
                key={emp._id}
                style={styles.empCard}
                onPress={() => setSelectedEmp(emp)}
                activeOpacity={0.85}
              >
                <View style={styles.empRowTop}>
                  {photo ? (
                    <Image source={{ uri: photo }} style={styles.empAvatar} />
                  ) : (
                    <View style={styles.empAvatarFallback}>
                      <Text style={styles.empAvatarLetter}>
                        {emp.displayName?.[0]?.toUpperCase() || 'E'}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={styles.empTitleRow}>
                      <Text style={styles.empName} numberOfLines={1}>
                        {emp.displayName}
                      </Text>
                      <Text style={styles.empCode}>{emp.employeeCode}</Text>
                    </View>
                    <Text style={styles.empSub} numberOfLines={1}>
                      {emp.designationId?.title || 'Staff Officer'} • {emp.departmentId?.name || 'Operations'}
                    </Text>
                    <View style={styles.contactLineRow}>
                      <Ionicons name="mail-outline" size={11} color="#64748b" />
                      <Text style={styles.empEmail} numberOfLines={1}>
                        {emp.officialEmail}
                      </Text>
                    </View>
                    <View style={styles.contactLineRow}>
                      <Ionicons name="call-outline" size={11} color="#64748b" />
                      <Text style={styles.empEmail} numberOfLines={1}>
                        {emp.personal?.personalMobile || 'No phone'} • Joined {joinedStr}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.empBadgeRow}>
                  <View
                    style={[
                      styles.miniBadge,
                      isActive ? styles.miniBadgeOk : styles.miniBadgeWarn,
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniBadgeText,
                        { color: isActive ? '#15803d' : '#b45309' },
                      ]}
                    >
                      {emp.status || 'Active'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.miniBadge,
                      emp.faceReferencePhoto ? styles.miniBadgeOk : styles.miniBadgeWarn,
                    ]}
                  >
                    <Ionicons
                      name={emp.faceReferencePhoto ? 'camera' : 'alert-circle-outline'}
                      size={11}
                      color={emp.faceReferencePhoto ? '#15803d' : '#b45309'}
                    />
                    <Text
                      style={[
                        styles.miniBadgeText,
                        { color: emp.faceReferencePhoto ? '#15803d' : '#b45309' },
                      ]}
                    >
                      {emp.faceReferencePhoto ? 'Face ID Set' : 'Face Pending'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.miniBadge,
                      emp.biometricEnrolledAt
                        ? styles.miniBadgeOk
                        : emp.biometricSetupAllowed
                          ? styles.miniBadgeInfo
                          : styles.miniBadgeMuted,
                    ]}
                  >
                    <Ionicons
                      name="finger-print"
                      size={11}
                      color={
                        emp.biometricEnrolledAt
                          ? '#15803d'
                          : emp.biometricSetupAllowed
                            ? '#0369a1'
                            : '#64748b'
                      }
                    />
                    <Text
                      style={[
                        styles.miniBadgeText,
                        {
                          color: emp.biometricEnrolledAt
                            ? '#15803d'
                            : emp.biometricSetupAllowed
                              ? '#0369a1'
                              : '#64748b',
                        },
                      ]}
                    >
                      {emp.biometricEnrolledAt
                        ? 'Bio Locked'
                        : emp.biometricSetupAllowed
                          ? 'Bind Ready'
                          : 'Bio Locked'}
                    </Text>
                  </View>
                </View>

                {/* Dashboard-style Quick Action Bar */}
                <View style={styles.cardActionRow}>
                  <TouchableOpacity
                    style={[styles.cardActionBtn, { backgroundColor: '#eef2ff' }]}
                    onPress={() => setMonthlyEmp(emp)}
                  >
                    <Ionicons name="calendar-outline" size={12} color="#4338ca" />
                    <Text style={[styles.cardActionText, { color: '#4338ca' }]} numberOfLines={1}>Monthly</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.cardActionBtn, { backgroundColor: '#e0f2fe' }]}
                    onPress={() => openHrFaceCamera(emp)}
                  >
                    <Ionicons name="camera-outline" size={12} color="#0284c7" />
                    <Text style={[styles.cardActionText, { color: '#0284c7' }]} numberOfLines={1}>Set Face</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.cardActionBtn, { backgroundColor: '#fef3c7' }]}
                    onPress={() => openEditModal(emp)}
                  >
                    <Ionicons name="create-outline" size={12} color="#b45309" />
                    <Text style={[styles.cardActionText, { color: '#b45309' }]} numberOfLines={1}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.cardActionBtn, { backgroundColor: '#f1f5f9' }]}
                    onPress={() => setSelectedEmp(emp)}
                  >
                    <Ionicons name="eye-outline" size={12} color="#334155" />
                    <Text style={[styles.cardActionText, { color: '#334155' }]} numberOfLines={1}>Profile</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Employee Details & HR Controls Modal */}
      <Modal
        visible={Boolean(selectedEmp)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEmp(null)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            {selectedEmp && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{selectedEmp.displayName}</Text>
                    <Text style={styles.modalSub}>
                      {selectedEmp.employeeCode} • {selectedEmp.designationId?.title || 'Staff'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedEmp(null)}>
                    <Ionicons name="close" size={24} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <View style={styles.profileGrid}>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>DEPARTMENT</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.departmentId?.name || 'Operations'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>DESIGNATION</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.designationId?.title || 'Staff Officer'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>OFFICIAL EMAIL</Text>
                    <Text style={styles.profileCellVal}>{selectedEmp.officialEmail}</Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>MOBILE CONTACT</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.personal?.personalMobile || 'Not provided'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>EMPLOYMENT TYPE</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.employmentType || 'Full-Time'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>WORK LOCATION</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.workLocation || 'MIDC Chakan Plant'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>JOINING DATE</Text>
                    <Text style={styles.profileCellVal}>
                      {selectedEmp.joiningDate
                        ? new Date(selectedEmp.joiningDate).toLocaleDateString('en-IN')
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>STATUS</Text>
                    <Text style={[styles.profileCellVal, { color: '#15803d' }]}>
                      {selectedEmp.status}
                    </Text>
                  </View>
                  <View style={styles.profileCell}>
                    <Text style={styles.profileCellLbl}>SALARY BASIS</Text>
                    <Text style={[styles.profileCellVal, { color: '#1d4ed8' }]}>
                      {selectedEmp.financial?.salaryType || 'Monthly'} • ₹
                      {Number(selectedEmp.financial?.baseSalary ?? 25000).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  <TouchableOpacity
                    style={[styles.primaryActionBtn, { flex: 1, backgroundColor: '#4338ca' }]}
                    onPress={() => {
                      const emp = selectedEmp;
                      setSelectedEmp(null);
                      setMonthlyEmp(emp);
                    }}
                  >
                    <Ionicons name="calendar-outline" size={16} color="#ffffff" />
                    <Text style={styles.primaryActionText}>Monthly Att.</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryActionBtn, { flex: 1, backgroundColor: '#059669' }]}
                    onPress={() => {
                      const emp = selectedEmp;
                      setSelectedEmp(null);
                      navigation?.navigate?.('Payroll', { focusEmployeeId: emp._id });
                    }}
                  >
                    <Ionicons name="wallet-outline" size={16} color="#ffffff" />
                    <Text style={styles.primaryActionText}>Khata / Pay</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryActionBtn, { flex: 1, backgroundColor: '#d97706' }]}
                    onPress={() => openEditModal(selectedEmp)}
                  >
                    <Ionicons name="create-outline" size={16} color="#ffffff" />
                    <Text style={styles.primaryActionText}>Edit</Text>
                  </TouchableOpacity>
                </View>

                {/* HR Face ID Setup */}
                <View style={styles.hrActionCard}>
                  <Text style={styles.hrActionTitle}>Official Face ID (HR Controlled)</Text>
                  <Text style={styles.hrActionDesc}>
                    {selectedEmp.faceReferencePhoto
                      ? 'Face ID is locked. Only this face can punch in/out for this employee.'
                      : 'No Face ID registered yet. Capture employee photo now.'}
                  </Text>
                  <TouchableOpacity
                    style={styles.primaryActionBtn}
                    onPress={() => {
                      const target = selectedEmp;
                      setSelectedEmp(null);
                      setTimeout(() => openHrFaceCamera(target), 220);
                    }}
                    disabled={actionLoading}
                  >
                    <Ionicons name="camera" size={16} color="#ffffff" />
                    <Text style={styles.primaryActionText}>
                      {selectedEmp.faceReferencePhoto ? 'Update Official Face ID' : 'Capture & Set Official Face ID'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* HR Biometric Authorization */}
                <View style={styles.hrActionCard}>
                  <Text style={styles.hrActionTitle}>Mobile Biometric Device Lock</Text>
                  <Text style={styles.hrActionDesc}>
                    {selectedEmp.biometricEnrolledAt
                      ? 'Biometric is bound & locked to one phone.'
                      : selectedEmp.biometricSetupAllowed
                        ? 'Authorized! Employee can tap Bind once on their phone.'
                        : 'Locked. Authorize below to let employee bind their device once.'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.primaryActionBtn, { flex: 1, backgroundColor: '#4f46e5' }]}
                      onPress={() => handleAuthorizeBiometric(selectedEmp, 'authorize')}
                      disabled={actionLoading}
                    >
                      <Ionicons name="finger-print" size={16} color="#ffffff" />
                      <Text style={styles.primaryActionText}>
                        {selectedEmp.biometricEnrolledAt ? 'Reset & Authorize' : 'Authorize Bio'}
                      </Text>
                    </TouchableOpacity>
                    {(selectedEmp.biometricEnrolledAt || selectedEmp.biometricSetupAllowed) && (
                      <TouchableOpacity
                        style={styles.revokeBtn}
                        onPress={() => handleAuthorizeBiometric(selectedEmp, 'revoke')}
                        disabled={actionLoading}
                      >
                        <Text style={styles.revokeBtnText}>Revoke</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.deactivateBtn}
                  onPress={() => handleDeactivateEmployee(selectedEmp)}
                  disabled={actionLoading}
                >
                  <Ionicons name="trash-outline" size={16} color="#b91c1c" />
                  <Text style={styles.deactivateBtnText}>Deactivate Employee</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Add New Employee Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Employee</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>First Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.firstName}
                    onChangeText={(v) => setForm((p) => ({ ...p, firstName: v }))}
                    placeholder="First name"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Last Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={form.lastName}
                    onChangeText={(v) => setForm((p) => ({ ...p, lastName: v }))}
                    placeholder="Last name"
                  />
                </View>
              </View>

              <Text style={styles.lbl}>Employee Code *</Text>
              <TextInput
                style={styles.input}
                value={form.employeeCode}
                onChangeText={(v) => setForm((p) => ({ ...p, employeeCode: v }))}
                autoCapitalize="characters"
              />

              <Text style={styles.lbl}>Official Work Email *</Text>
              <TextInput
                style={styles.input}
                value={form.officialEmail}
                onChangeText={(v) => setForm((p) => ({ ...p, officialEmail: v }))}
                placeholder="name@chemsept.in"
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <Text style={styles.lbl}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                value={form.personalMobile}
                onChangeText={(v) => setForm((p) => ({ ...p, personalMobile: v }))}
                placeholder="+91 98..."
                keyboardType="phone-pad"
              />

              <Text style={styles.lbl}>Residential Address</Text>
              <TextInput
                style={styles.input}
                value={form.address}
                onChangeText={(v) => setForm((p) => ({ ...p, address: v }))}
                placeholder="City / Address"
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Blood Group</Text>
                  <TextInput
                    style={styles.input}
                    value={form.bloodGroup}
                    onChangeText={(v) => setForm((p) => ({ ...p, bloodGroup: v }))}
                    placeholder="B+"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Emergency Phone</Text>
                  <TextInput
                    style={styles.input}
                    value={form.emergencyContactPhone}
                    onChangeText={(v) => setForm((p) => ({ ...p, emergencyContactPhone: v }))}
                    placeholder="+91..."
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <Text style={styles.lbl}>Department</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {departments.map((d) => (
                  <TouchableOpacity
                    key={d._id}
                    style={[styles.pickChip, form.departmentId === d._id && styles.pickChipActive]}
                    onPress={() => setForm((p) => ({ ...p, departmentId: d._id }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        form.departmentId === d._id && styles.pickChipTextActive,
                      ]}
                    >
                      {d.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Designation</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {designations.map((d) => (
                  <TouchableOpacity
                    key={d._id}
                    style={[styles.pickChip, form.designationId === d._id && styles.pickChipActive]}
                    onPress={() => setForm((p) => ({ ...p, designationId: d._id }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        form.designationId === d._id && styles.pickChipTextActive,
                      ]}
                    >
                      {d.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Portal Role</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                {ROLES.map((r) => (
                  <TouchableOpacity
                    key={r.value}
                    style={[styles.pickChip, form.roleSlug === r.value && styles.pickChipActive]}
                    onPress={() => setForm((p) => ({ ...p, roleSlug: r.value }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        form.roleSlug === r.value && styles.pickChipTextActive,
                      ]}
                    >
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.lbl}>Salary Basis (PagarBook)</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {['Monthly', 'Hourly', 'Daily'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pickChip, form.salaryType === st && styles.pickChipActive]}
                    onPress={() => setForm((p) => ({ ...p, salaryType: st }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        form.salaryType === st && styles.pickChipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>
                    {form.salaryType === 'Hourly' ? 'Rate / Hr (₹)' : form.salaryType === 'Daily' ? 'Rate / Day (₹)' : 'Monthly Salary (₹)'}
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={form.baseSalary}
                    onChangeText={(v) => setForm((p) => ({ ...p, baseSalary: v }))}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>OT Rate/Hr (₹)</Text>
                  <TextInput
                    style={styles.input}
                    value={form.overtimeHourlyRate}
                    onChangeText={(v) => setForm((p) => ({ ...p, overtimeHourlyRate: v }))}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.lbl}>Initial Login Password</Text>
              <TextInput
                style={styles.input}
                value={form.initialPassword}
                onChangeText={(v) => setForm((p) => ({ ...p, initialPassword: v }))}
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.submitCreateBtn, creating && { opacity: 0.7 }]}
                onPress={handleCreateEmployee}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.submitCreateText}>Create Employee & Generate Login</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Created Credentials Modal */}
      <Modal
        visible={Boolean(createdCreds)}
        transparent
        animationType="fade"
        onRequestClose={() => setCreatedCreds(null)}
      >
        <View style={styles.modalBgCenter}>
          <View style={styles.credCard}>
            <Ionicons name="checkmark-circle" size={38} color="#10b981" style={{ alignSelf: 'center' }} />
            <Text style={styles.credTitle}>Employee Enrolled!</Text>
            <Text style={styles.credSub}>{createdCreds?.name}</Text>
            <View style={styles.credBox}>
              <Text style={styles.credLine}>Email: {createdCreds?.email}</Text>
              <Text style={styles.credLine}>Password: {createdCreds?.password}</Text>
              <Text style={styles.credLine}>Role: {createdCreds?.role}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {createdCreds?.employee && (
                <TouchableOpacity
                  style={[styles.primaryActionBtn, { flex: 1 }]}
                  onPress={() => {
                    const target = createdCreds.employee;
                    setCreatedCreds(null);
                    setTimeout(() => openHrFaceCamera(target), 220);
                  }}
                >
                  <Ionicons name="camera" size={16} color="#ffffff" />
                  <Text style={styles.primaryActionText}>Set Face ID Now</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.closeCredBtn}
                onPress={() => setCreatedCreds(null)}
              >
                <Text style={styles.closeCredText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Employee Modal (matches Web Dashboard) */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Employee</Text>
                <Text style={styles.modalSub}>{editForm.employeeCode}</Text>
              </View>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.lbl}>Full Display Name *</Text>
              <TextInput
                style={styles.input}
                value={editForm.displayName}
                onChangeText={(v) => setEditForm((p) => ({ ...p, displayName: v }))}
              />

              <Text style={styles.lbl}>Official Email *</Text>
              <TextInput
                style={styles.input}
                value={editForm.officialEmail}
                onChangeText={(v) => setEditForm((p) => ({ ...p, officialEmail: v }))}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <Text style={styles.lbl}>Mobile Contact</Text>
              <TextInput
                style={styles.input}
                value={editForm.personalMobile}
                onChangeText={(v) => setEditForm((p) => ({ ...p, personalMobile: v }))}
                keyboardType="phone-pad"
              />

              <Text style={styles.lbl}>Department</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {departments.map((d) => (
                  <TouchableOpacity
                    key={d._id}
                    style={[styles.pickChip, editForm.departmentId === d._id && styles.pickChipActive]}
                    onPress={() => setEditForm((p) => ({ ...p, departmentId: d._id }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        editForm.departmentId === d._id && styles.pickChipTextActive,
                      ]}
                    >
                      {d.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Designation</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {designations.map((d) => (
                  <TouchableOpacity
                    key={d._id}
                    style={[styles.pickChip, editForm.designationId === d._id && styles.pickChipActive]}
                    onPress={() => setEditForm((p) => ({ ...p, designationId: d._id }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        editForm.designationId === d._id && styles.pickChipTextActive,
                      ]}
                    >
                      {d.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Employment Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {EDIT_STATUS_OPTIONS.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pickChip, editForm.status === st && styles.pickChipActive]}
                    onPress={() => setEditForm((p) => ({ ...p, status: st }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        editForm.status === st && styles.pickChipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Work Location</Text>
              <TextInput
                style={styles.input}
                value={editForm.workLocation}
                onChangeText={(v) => setEditForm((p) => ({ ...p, workLocation: v }))}
              />

              <Text style={styles.lbl}>Salary Basis (PagarBook)</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {['Monthly', 'Hourly', 'Daily'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.pickChip, editForm.salaryType === st && styles.pickChipActive]}
                    onPress={() => setEditForm((p) => ({ ...p, salaryType: st }))}
                  >
                    <Text
                      style={[
                        styles.pickChipText,
                        editForm.salaryType === st && styles.pickChipTextActive,
                      ]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>
                    {editForm.salaryType === 'Hourly' ? 'Rate / Hr (₹)' : editForm.salaryType === 'Daily' ? 'Rate / Day (₹)' : 'Monthly Salary (₹)'}
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={editForm.baseSalary}
                    onChangeText={(v) => setEditForm((p) => ({ ...p, baseSalary: v }))}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>OT Rate/Hr (₹)</Text>
                  <TextInput
                    style={styles.input}
                    value={editForm.overtimeHourlyRate}
                    onChangeText={(v) => setEditForm((p) => ({ ...p, overtimeHourlyRate: v }))}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.lbl}>Address</Text>
              <TextInput
                style={styles.input}
                value={editForm.address}
                onChangeText={(v) => setEditForm((p) => ({ ...p, address: v }))}
                placeholder="Residential address..."
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Blood Group</Text>
                  <TextInput
                    style={styles.input}
                    value={editForm.bloodGroup}
                    onChangeText={(v) => setEditForm((p) => ({ ...p, bloodGroup: v }))}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>Emergency Phone</Text>
                  <TextInput
                    style={styles.input}
                    value={editForm.emergencyContactPhone}
                    onChangeText={(v) => setEditForm((p) => ({ ...p, emergencyContactPhone: v }))}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.submitCreateBtn, updating && { opacity: 0.7 }]}
                onPress={handleUpdateEmployee}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.submitCreateText}>Update Employee Record</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Monthly Attendance Modal for Selected Employee */}
      <MonthlyAttendanceModal
        visible={Boolean(monthlyEmp)}
        employee={monthlyEmp}
        apiOrigin={apiOrigin}
        onClose={() => setMonthlyEmp(null)}
      />

      {/* HR Face Capture Modal */}
      <Modal
        visible={camVisible}
        animationType="slide"
        onRequestClose={() => !actionLoading && setCamVisible(false)}
      >
        <View style={styles.camContainer}>
          <View style={styles.camHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.camTitle}>
                HR Face ID — {camTargetEmp?.displayName}
              </Text>
              <Text style={styles.camSub}>
                {capturedPhoto ? 'Confirm clear front-facing photo' : 'Capture employee face clearly'}
              </Text>
            </View>
            {!capturedPhoto && (
              <TouchableOpacity
                style={styles.camFlipBtn}
                onPress={() => setCamFacing((f) => (f === 'back' ? 'front' : 'back'))}
              >
                <Ionicons name="camera-reverse-outline" size={22} color="#ffffff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.camCloseBtn}
              onPress={() => !actionLoading && setCamVisible(false)}
            >
              <Ionicons name="close" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <View style={styles.camViewport}>
            {capturedPhoto ? (
              <Image source={{ uri: capturedPhoto.uri }} style={{ flex: 1 }} resizeMode="cover" />
            ) : (
              <>
                <CameraView
                  ref={cameraRef}
                  style={{ flex: 1 }}
                  facing={camFacing}
                  mirror={camFacing === 'front'}
                  onCameraReady={() => setCameraReady(true)}
                />
                <View pointerEvents="none" style={styles.faceGuide}>
                  <View style={styles.faceOval} />
                </View>
              </>
            )}
          </View>

          <View style={styles.camFooter}>
            {capturedPhoto ? (
              <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                <TouchableOpacity
                  style={styles.retakeBtn}
                  onPress={() => {
                    setCameraReady(false);
                    setCapturedPhoto(null);
                  }}
                  disabled={actionLoading}
                >
                  <Text style={styles.retakeText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveFaceBtn, actionLoading && { opacity: 0.7 }]}
                  onPress={handleSaveEmployeeFace}
                  disabled={actionLoading}
                >
                  {actionLoading ? (
                    <ActivityIndicator color="#071324" />
                  ) : (
                    <Text style={styles.saveFaceText}>Save & Lock Official Face ID</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.shutterBtn}
                onPress={handleCaptureFace}
                disabled={!cameraReady || capturing}
              >
                {capturing ? <ActivityIndicator color="#071324" /> : <View style={styles.shutterInner} />}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  dirBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#071324',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  dirCategory: { color: '#38bdf8', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  dirTitle: { color: '#ffffff', fontSize: 18, fontWeight: '900', marginTop: 2 },
  dirSub: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  exportDirBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#38bdf8',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  exportDirText: { color: '#071324', fontSize: 11, fontWeight: '900' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statBox: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statVal: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  statLbl: { fontSize: 10, fontWeight: '600', color: '#64748b', marginTop: 2 },
  topControls: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    height: 44,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0a192f',
    paddingHorizontal: 14,
    borderRadius: 12,
    height: 44,
  },
  addBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  deptScroll: { marginBottom: 8 },
  deptChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  deptChipActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  deptChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  deptChipTextActive: { color: '#ffffff' },
  statusScroll: { marginBottom: 12 },
  statusChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
  },
  statusChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  statusChipText: { fontSize: 10, fontWeight: '700', color: '#475569' },
  statusChipTextActive: { color: '#ffffff' },
  contactLineRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  cardActionRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  cardActionText: { fontSize: 10, fontWeight: '800' },
  profileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  profileCell: { width: '48%' },
  profileCellLbl: { fontSize: 9, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5 },
  profileCellVal: { fontSize: 12, fontWeight: '700', color: '#0f172a', marginTop: 2 },
  empCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  empRowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  empAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#06b6d4' },
  empAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0a192f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  empAvatarLetter: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  empTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  empName: { fontSize: 15, fontWeight: '800', color: '#0f172a', flex: 1 },
  empCode: { fontSize: 11, fontWeight: '700', color: '#0284c7', backgroundColor: '#e0f2fe', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  empSub: { fontSize: 12, color: '#475569', marginTop: 2 },
  empEmail: { fontSize: 11, color: '#94a3b8', marginTop: 1 },
  empBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' },
  miniBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  miniBadgeOk: { backgroundColor: '#dcfce7' },
  miniBadgeWarn: { backgroundColor: '#fef3c7' },
  miniBadgeInfo: { backgroundColor: '#e0f2fe' },
  miniBadgeMuted: { backgroundColor: '#f1f5f9' },
  miniBadgeText: { fontSize: 10, fontWeight: '700' },
  quickFaceBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  quickFaceBtnText: { fontSize: 11, fontWeight: '800', color: '#0284c7' },
  emptyBox: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#94a3b8', marginTop: 8, fontSize: 13 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBgCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  modalSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  detailBox: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  detailLine: { fontSize: 12, color: '#334155', fontWeight: '600' },
  hrActionCard: { backgroundColor: '#f8fafc', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  hrActionTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 4 },
  hrActionDesc: { fontSize: 11, color: '#64748b', marginBottom: 10, lineHeight: 16 },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0284c7',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  primaryActionText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  revokeBtn: { backgroundColor: '#fee2e2', paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10 },
  revokeBtnText: { color: '#b91c1c', fontSize: 12, fontWeight: '800' },
  deactivateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fee2e2',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 20,
  },
  deactivateBtnText: { color: '#b91c1c', fontSize: 13, fontWeight: '800' },
  lbl: { fontSize: 11, fontWeight: '700', color: '#334155', marginBottom: 5 },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    marginBottom: 10,
  },
  pickChip: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pickChipActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  pickChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  pickChipTextActive: { color: '#ffffff' },
  submitCreateBtn: {
    backgroundColor: '#0a192f',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  submitCreateText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  credCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20 },
  credTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a', textAlign: 'center', marginTop: 8 },
  credSub: { fontSize: 13, color: '#64748b', textAlign: 'center', marginBottom: 12 },
  credBox: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  credLine: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  closeCredBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 10 },
  closeCredText: { color: '#334155', fontWeight: '700', fontSize: 13 },
  camContainer: { flex: 1, backgroundColor: '#030a13' },
  camHeader: {
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#071324',
  },
  camTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  camSub: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  camFlipBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center' },
  camCloseBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center' },
  camViewport: { flex: 1, margin: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: '#0f172a', position: 'relative' },
  faceGuide: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  faceOval: { width: 230, height: 300, borderRadius: 150, borderWidth: 3, borderColor: '#38bdf8', borderStyle: 'dashed' },
  camFooter: { paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 26, paddingTop: 10, alignItems: 'center' },
  shutterBtn: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#38bdf8', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#ffffff' },
  retakeBtn: { flex: 1, backgroundColor: '#1e293b', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  retakeText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  saveFaceBtn: { flex: 2, backgroundColor: '#38bdf8', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  saveFaceText: { color: '#071324', fontWeight: '900', fontSize: 14 },
});
