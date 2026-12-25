import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import api, { getApiBaseUrl, setCustomApiUrl } from '../services/api';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [currentApiUrl, setCurrentApiUrl] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [companyInfo, setCompanyInfo] = useState({
    companyName: 'ChemSepT™ Engineering Pvt. Ltd.',
    officeAddress: 'Rama Equator, Office No. 612, Near Finolex Chowk, Morwadi, Pimpri, Pune – 411018',
    factoryAddress: 'Gate No. 776, Nighoje-Kuruli Road, Pune, Maharashtra – 410501',
    phone: '+91-7972-84-0160',
    corporateEmail: 'info@chemsept.in',
    website: 'https://chem-sep-t.vercel.app/',
  });

  useEffect(() => {
    loadServer();
    api
      .get('/company/profile')
      .then((r) => {
        if (r.data?.success && r.data.data) {
          setCompanyInfo((prev) => ({ ...prev, ...r.data.data }));
        }
      })
      .catch(() => {});
  }, []);

  const loadServer = async () => {
    const u = await getApiBaseUrl();
    setCurrentApiUrl(u);
    setNewUrl(u);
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

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <View style={styles.profileLogoBadge}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.profileLogoImg}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.userName}>{user?.name || 'ChemSepT Employee'}</Text>
        <Text style={styles.userEmail}>{user?.email || 'user@chemsept.in'}</Text>
        <View style={styles.roleChip}>
          <Text style={styles.roleChipText}>{user?.roleSlug || user?.role || 'STAFF'}</Text>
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
            <Text style={styles.infoValue}>
              HQ: {companyInfo.officeAddress}
            </Text>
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
            <Text style={styles.infoValue}>Asia/Kolkata (IST)</Text>
          </View>
        </View>
      </View>

      {/* App & Server Config */}
      <Text style={styles.sectionHeader}>Network & System Configuration</Text>
      <View style={styles.infoCard}>
        <TouchableOpacity
          style={styles.serverRow}
          onPress={() => setModalVisible(true)}
        >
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
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setModalVisible(false)}
              >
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
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: '#071324',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  profileLogoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#38bdf8',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  profileLogoImg: {
    width: 52,
    height: 52,
  },
  userName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  userEmail: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  roleChip: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  roleChipText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 10,
    marginLeft: 4,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoTextWrap: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 2,
  },
  serverValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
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
  logoutBtnText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '700',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    marginBottom: 16,
  },
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  btnCancel: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  btnCancelText: {
    color: '#64748b',
    fontWeight: '600',
  },
  btnSave: {
    backgroundColor: '#0a192f',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  presetBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
});
