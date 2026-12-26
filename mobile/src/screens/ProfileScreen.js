import React, { useState, useEffect, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import api, { getApiBaseUrl, setCustomApiUrl } from '../services/api';

export default function ProfileScreen({ navigation }) {
  const { user, logout, updateSessionUser } = useAuth();
  const [currentApiUrl, setCurrentApiUrl] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [meData, setMeData] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    personalMobile: '',
    address: '',
    bloodGroup: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    newPassword: '',
  });

  const [companyInfo, setCompanyInfo] = useState({
    companyName: 'ChemSepT™ Engineering Pvt. Ltd.',
    officeAddress: 'Rama Equator, Office No. 612, Near Finolex Chowk, Morwadi, Pimpri, Pune – 411018',
    factoryAddress: 'Gate No. 776, Nighoje-Kuruli Road, Pune, Maharashtra – 410501',
    phone: '+91-7972-84-0160',
    corporateEmail: 'info@chemsept.in',
    website: 'https://www.chemsept.in',
  });

  const loadAllProfile = useCallback(async () => {
    const u = await getApiBaseUrl();
    setCurrentApiUrl(u);
    setNewUrl(u);

    const [meRes, compRes] = await Promise.allSettled([
      api.get('/auth/me'),
      api.get('/company/profile'),
    ]);

    if (meRes.status === 'fulfilled' && meRes.value?.data?.success && meRes.value.data.data) {
      const m = meRes.value.data.data;
      setMeData(m);
      const emp = m.employeeId || {};
      setProfileForm({
        displayName: emp.displayName || m.name || '',
        personalMobile: emp.personal?.personalMobile || '',
        address: emp.personal?.address || '',
        bloodGroup: emp.personal?.bloodGroup || '',
        emergencyContactName: emp.personal?.emergencyContactName || '',
        emergencyContactPhone: emp.personal?.emergencyContactPhone || '',
        bankName: emp.financial?.bankName || '',
        accountNumber: emp.financial?.accountNumber || '',
        ifscCode: emp.financial?.ifscCode || '',
        newPassword: '',
      });
    }

    if (compRes.status === 'fulfilled' && compRes.value?.data?.success && compRes.value.data.data) {
      setCompanyInfo((prev) => ({ ...prev, ...compRes.value.data.data }));
    }
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadAllProfile();
  }, [loadAllProfile]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAllProfile();
  };

  const handleSaveProfile = async () => {
    if (!profileForm.displayName.trim()) {
      Alert.alert('Required', 'Full Name cannot be empty.');
      return;
    }
    try {
      setSavingProfile(true);
      const payload = {
        displayName: profileForm.displayName.trim(),
        timezone: 'Asia/Kolkata',
        personal: {
          personalMobile: profileForm.personalMobile.trim(),
          address: profileForm.address.trim(),
          bloodGroup: profileForm.bloodGroup.trim(),
          emergencyContactName: profileForm.emergencyContactName.trim(),
          emergencyContactPhone: profileForm.emergencyContactPhone.trim(),
        },
        financial: {
          bankName: profileForm.bankName.trim(),
          accountNumber: profileForm.accountNumber.trim(),
          ifscCode: profileForm.ifscCode.trim(),
        },
        ...(profileForm.newPassword.trim() ? { newPassword: profileForm.newPassword.trim() } : {}),
      };
      const res = await api.put('/auth/me', payload);
      if (res.data?.success && res.data.data) {
        setMeData(res.data.data);
        await updateSessionUser?.(res.data.data);
        setEditModalVisible(false);
        Alert.alert('Profile Saved', 'Your profile & details have been saved in MongoDB.');
      }
    } catch (err) {
      Alert.alert('Save Failed', err.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveUrl = async () => {
    await setCustomApiUrl(newUrl);
    const resolved = await getApiBaseUrl();
    setCurrentApiUrl(resolved);
    setNewUrl(resolved);
    setModalVisible(false);
    Alert.alert('Success', 'Backend server URL endpoint updated.');
  };

  const handleResetToDefaultUrl = async () => {
    await setCustomApiUrl('');
    const resolved = await getApiBaseUrl();
    setCurrentApiUrl(resolved);
    setNewUrl(resolved);
    setModalVisible(false);
    Alert.alert('Server Reset', `Using default endpoint:\n${resolved}`);
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out Confirmation',
      'Are you sure you want to sign out of the mobile enterprise portal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };

  const emp = meData?.employeeId || {};
  const photo = meData?.profilePhoto || user?.profilePhoto;
  const faceEnrolled = Boolean(meData?.faceEnrolled || emp?.faceReferencePhoto);
  const biometricEnrolled = Boolean(meData?.biometricEnrolled || emp?.biometricEnrolledAt);
  const biometricAuthorized = Boolean(meData?.biometricSetupAllowed || emp?.biometricSetupAllowed);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <View style={styles.profileLogoBadge}>
          {photo && photo.startsWith('data:image/') ? (
            <Image source={{ uri: photo }} style={styles.profileAvatarImg} resizeMode="cover" />
          ) : (
            <Image
              source={require('../../assets/logo.png')}
              style={styles.profileLogoImg}
              resizeMode="contain"
            />
          )}
        </View>
        <Text style={styles.userName}>{meData?.name || user?.name || 'ChemSepT Employee'}</Text>
        <Text style={styles.userEmail}>
          {emp.employeeCode ? `${emp.employeeCode} • ` : ''}
          {meData?.email || user?.email || 'user@chemsept.in'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          <View style={styles.roleChip}>
            <Text style={styles.roleChipText}>{user?.roleSlug || user?.role || 'STAFF'}</Text>
          </View>
          <View
            style={[
              styles.roleChip,
              {
                backgroundColor: faceEnrolled ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                borderColor: faceEnrolled ? 'rgba(16,185,129,0.5)' : 'rgba(245,158,11,0.5)',
              },
            ]}
          >
            <Text style={[styles.roleChipText, { color: faceEnrolled ? '#6ee7b7' : '#fcd34d' }]}>
              {faceEnrolled ? 'Face ID Set' : 'Face Pending HR'}
            </Text>
          </View>
          <View
            style={[
              styles.roleChip,
              {
                backgroundColor: biometricEnrolled ? 'rgba(16,185,129,0.2)' : 'rgba(148,163,184,0.2)',
                borderColor: biometricEnrolled ? 'rgba(16,185,129,0.5)' : 'rgba(148,163,184,0.4)',
              },
            ]}
          >
            <Text style={[styles.roleChipText, { color: biometricEnrolled ? '#6ee7b7' : '#cbd5e1' }]}>
              {biometricEnrolled ? 'Biometric Locked' : biometricAuthorized ? 'Bio Ready' : 'Bio Pending'}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.editProfileBtn} onPress={() => setEditModalVisible(true)}>
          <Ionicons name="create-outline" size={16} color="#071324" />
          <Text style={styles.editProfileBtnTxt}>Edit My Profile & Bank Details</Text>
        </TouchableOpacity>
      </View>

      {/* Personal & Payroll Details Card */}
      <Text style={styles.sectionHeader}>My Personal & Bank Details</Text>
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={18} color="#0284c7" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Personal Mobile</Text>
            <Text style={styles.infoValue}>{emp.personal?.personalMobile || 'Tap Edit to add mobile'}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Ionicons name="home-outline" size={18} color="#64748b" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Address & Blood Group</Text>
            <Text style={styles.infoValue}>
              {emp.personal?.address || 'Not provided'}
              {emp.personal?.bloodGroup ? ` (${emp.personal.bloodGroup})` : ''}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Ionicons name="medkit-outline" size={18} color="#ef4444" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Emergency Contact</Text>
            <Text style={styles.infoValue}>
              {emp.personal?.emergencyContactName || '—'}{' '}
              {emp.personal?.emergencyContactPhone ? `• ${emp.personal.emergencyContactPhone}` : ''}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Ionicons name="card-outline" size={18} color="#059669" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Bank Account (For Salary)</Text>
            <Text style={styles.infoValue}>
              {emp.financial?.bankName
                ? `${emp.financial.bankName} • ${emp.financial.accountNumber || ''} (${emp.financial.ifscCode || ''})`
                : 'Tap Edit to add bank details'}
            </Text>
          </View>
        </View>
      </View>

      {/* Organization Details */}
      <Text style={styles.sectionHeader}>Work Profile & Organization</Text>
      <View style={styles.infoCard}>
        <TouchableOpacity
          style={styles.infoRow}
          onPress={() => navigation?.navigate?.('CompanyInfo')}
        >
          <Ionicons name="business-outline" size={18} color="#0284c7" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Company (Tap for Full Overview & Services)</Text>
            <Text style={styles.infoValue}>{companyInfo.companyName}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color="#64748b" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Head Office & Manufacturing Plant</Text>
            <Text style={styles.infoValue}>HQ: {companyInfo.officeAddress}</Text>
            <Text style={[styles.infoValue, { marginTop: 4, color: '#334155', fontSize: 12 }]}>
              Plant: {companyInfo.factoryAddress}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={18} color="#64748b" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Support Contact & Website</Text>
            <Text style={styles.infoValue}>
              {companyInfo.phone} • {companyInfo.corporateEmail}
            </Text>
            <Text style={[styles.infoValue, { color: '#0284c7', fontSize: 12 }]}>
              {companyInfo.website}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={18} color="#64748b" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Timezone</Text>
            <Text style={styles.infoValue}>India / Mumbai (IST • Asia/Kolkata)</Text>
          </View>
        </View>
      </View>

      {/* App & Server Config */}
      <Text style={styles.sectionHeader}>Network & System Configuration</Text>
      <View style={styles.infoCard}>
        <TouchableOpacity style={styles.serverRow} onPress={() => setModalVisible(true)}>
          <Ionicons name="server-outline" size={18} color="#0284c7" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.infoLabel}>Connected Backend Server</Text>
            <Text style={styles.serverValue} numberOfLines={1}>
              {currentApiUrl}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Ionicons name="phone-portrait-outline" size={18} color="#64748b" />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoLabel}>Version & Platform</Text>
            <Text style={styles.infoValue}>
              ChemSepT Mobile v1.0.0 ({Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web'})
            </Text>
          </View>
        </View>
      </View>

      {/* Logout & Quick Payroll Row */}
      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: '#eff6ff', marginBottom: 10 }]}
        onPress={() => navigation?.navigate?.('Payroll')}
      >
        <Ionicons name="wallet-outline" size={20} color="#1d4ed8" />
        <Text style={[styles.logoutBtnText, { color: '#1d4ed8' }]}>My Salary & Khata Payslips</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        <Text style={styles.logoutBtnText}>Sign Out of Account</Text>
      </TouchableOpacity>

      {/* Edit Self Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.sheetBg}>
          <View style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.modalTitle}>Update My Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                ['displayName', 'Full Display Name *'],
                ['personalMobile', 'Mobile Number'],
                ['address', 'Residential Address'],
                ['bloodGroup', 'Blood Group (e.g. B+)'],
                ['emergencyContactName', 'Emergency Contact Name'],
                ['emergencyContactPhone', 'Emergency Contact Phone'],
                ['bankName', 'Bank Name'],
                ['accountNumber', 'Bank Account Number'],
                ['ifscCode', 'IFSC Code'],
                ['newPassword', 'New Password (optional, min 6 chars)'],
              ].map(([key, label]) => (
                <View key={key}>
                  <Text style={styles.fieldLbl}>{label}</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={profileForm[key] || ''}
                    onChangeText={(v) => setProfileForm((p) => ({ ...p, [key]: v }))}
                    secureTextEntry={key === 'newPassword'}
                    autoCapitalize={key === 'ifscCode' ? 'characters' : 'sentences'}
                  />
                </View>
              ))}

              <TouchableOpacity
                style={[styles.saveProfileBtn, savingProfile && { opacity: 0.7 }]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveProfileBtnTxt}>Save Details to Database</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Server Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Backend URL</Text>
            <TextInput
              style={styles.modalInput}
              value={newUrl}
              onChangeText={setNewUrl}
              placeholder="http://192.168.x.x:5000/api/v1"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              <TouchableOpacity
                style={[styles.presetBtn, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}
                onPress={() => setNewUrl('https://chemsept-backend-api.onrender.com/api/v1')}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#1d4ed8' }}>Live Render URL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.presetBtn, { backgroundColor: '#f1f5f9', borderColor: '#cbd5e1' }]}
                onPress={handleResetToDefaultUrl}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>Reset Auto Local</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveUrl}>
                <Text style={styles.btnSaveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: {
    backgroundColor: '#071324',
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  profileLogoBadge: {
    width: 74,
    height: 74,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#38bdf8',
    marginBottom: 12,
    overflow: 'hidden',
  },
  profileLogoImg: { width: 52, height: 52 },
  profileAvatarImg: { width: 74, height: 74 },
  userName: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  userEmail: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  roleChip: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  roleChipText: { color: '#38bdf8', fontSize: 10.5, fontWeight: '800' },
  editProfileBtn: {
    marginTop: 14,
    backgroundColor: '#38bdf8',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editProfileBtnTxt: { color: '#071324', fontSize: 12, fontWeight: '800' },
  sectionHeader: { fontSize: 14, fontWeight: '800', color: '#475569', marginBottom: 10, marginLeft: 4 },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  serverRow: { flexDirection: 'row', alignItems: 'center' },
  infoTextWrap: { marginLeft: 12, flex: 1 },
  infoLabel: { fontSize: 11, color: '#64748b' },
  infoValue: { fontSize: 13, fontWeight: '700', color: '#0f172a', marginTop: 2 },
  serverValue: { fontSize: 12, fontWeight: '700', color: '#0284c7', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 12 },
  logoutBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    padding: 16,
    borderRadius: 14,
    gap: 8,
    marginTop: 10,
  },
  logoutBtnText: { color: '#b91c1c', fontSize: 14, fontWeight: '700' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 18, padding: 20, width: '100%', maxWidth: 360 },
  sheetBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheetCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '88%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 4 },
  fieldLbl: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    marginBottom: 12,
    color: '#0f172a',
  },
  saveProfileBtn: {
    backgroundColor: COLORS.primaryNavy,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  saveProfileBtnTxt: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  btnCancel: { paddingHorizontal: 14, paddingVertical: 8 },
  btnCancelText: { color: '#64748b', fontWeight: '600' },
  btnSave: { backgroundColor: '#0a192f', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  btnSaveText: { color: '#ffffff', fontWeight: '700' },
  presetBtn: { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
});
