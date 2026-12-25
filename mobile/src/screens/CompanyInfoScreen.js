import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import { isHrOrAdminRole } from '../utils/role';

const DEFAULT_COMPANY = {
  companyName: 'ChemSepT™ Engineering Pvt. Ltd.',
  tagline: 'Leaders in Separation Technology • Complete Turnkey Solutions',
  establishedSince: '2015',
  coreMotto: 'We do right things at right time with best quality at low cost at right time.',
  registrationNumber: 'CIN: U29299MH2021PTC368940',
  gstNumber: '27AABCU9603R1ZM',
  corporateEmail: 'info@chemsept.in',
  phone: '+91-7972-84-0160',
  website: 'https://chem-sep-t.vercel.app/',
  secondaryWebsite: 'https://www.chemsept.in',
  officeAddress: 'Rama Equator, Office No. 612, Near Finolex Chowk, Morwadi, Pimpri, Pune – 411018',
  factoryAddress: 'Gate No. 776, Nighoje-Kuruli Road, Pune, Maharashtra – 410501',
  description:
    'ChemSepT™ Engineering Pvt. Ltd. is a one-stop Engineering Consultancy offering complete Turn-Key Based Process & Mechanical Engineering Solutions — Feasibility Studies, Conceptual Engineering, Detailed Design, Project Management, Procurement, Construction Management, Commissioning & Startup, and Operations & Maintenance Support.',
  certifications: ['ISO 9001:2015', 'ASME', 'EN', 'IS', 'TEMA', 'API', 'PED', 'CE', 'DOSH'],
  services: [
    'Basic Engineering Packages (BEP)',
    'Process Detailed Engineering',
    'Procurement & Vendor Sourcing',
    '3D Plant Modeling',
    'Construction, Erection & Commissioning',
    'Site Work & Labour Services',
  ],
  products: [
    'Reactors & Blenders (Jacketed, Limpet, Agitators)',
    'Evaporators (Falling Film, Forced Circulation, Multi Effect, Wiped Film)',
    'Distillation Columns & Auxiliary Equipment',
    'Heat Exchangers, Condensers & Reboilers',
    'Pressure Vessels, Storage Tanks & Industrial Scrubbers',
    'Dryers (Spray, Flash, Rotary, Fluidised Bed, Paddle, Thin Film)',
  ],
  industries: [
    'Petroleum (Used Oil Refining, Lube Oil Blending)',
    'Pharma (Mobile/Super Skids, Liquid Oral, Herbal Extract)',
    'Chemical (Ethyl Acetate Plants, Methanol Recovery)',
  ],
  policies: [
    {
      title: 'Factory Health, Safety & Hazchem Safety Guidelines 2026',
      content: 'Standard operating safety compliance for reactor and solvent handling bays.',
    },
    {
      title: 'Working Hours & Biometric Punch Policy',
      content: '09:00 AM shift start with a 15-minute grace period.',
    },
  ],
  holidays: [],
};

const CORE_VALUES = [
  {
    title: 'Engineering Excellence',
    desc: 'Qualified professionals with hands-on process & mechanical experience.',
    icon: 'ribbon-outline',
    color: '#2563eb',
  },
  {
    title: 'Innovation Driven',
    desc: 'Modern separation technologies, 3D modeling & turnkey skids.',
    icon: 'bulb-outline',
    color: '#0891b2',
  },
  {
    title: 'Quality First',
    desc: 'Export-ready ASME, EN, IS, TEMA, API, PED, CE & DOSH standards.',
    icon: 'shield-checkmark-outline',
    color: '#059669',
  },
  {
    title: 'On-Time Delivery',
    desc: 'Right things at the right time with best quality at optimal cost.',
    icon: 'time-outline',
    color: '#d97706',
  },
];

export default function CompanyInfoScreen() {
  const { user } = useAuth();
  const canEdit = isHrOrAdminRole(user);

  const [company, setCompany] = useState(DEFAULT_COMPANY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Edit modal for Owner/Manager/HR
  const [editModal, setEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({});

  const fetchCompany = useCallback(async () => {
    try {
      const res = await api.get('/company/profile');
      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        setCompany({
          ...DEFAULT_COMPANY,
          ...d,
          certifications: d.certifications?.length ? d.certifications : DEFAULT_COMPANY.certifications,
          services: d.services?.length ? d.services : DEFAULT_COMPANY.services,
          products: d.products?.length ? d.products : DEFAULT_COMPANY.products,
          industries: d.industries?.length ? d.industries : DEFAULT_COMPANY.industries,
          policies: d.policies?.length ? d.policies : DEFAULT_COMPANY.policies,
        });
      }
    } catch {
      // Fallback keeps complete offline/cached website details visible
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCompany();
  }, [fetchCompany]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCompany();
  };

  const openEdit = () => {
    setEditForm({
      companyName: company.companyName || '',
      tagline: company.tagline || '',
      phone: company.phone || '',
      corporateEmail: company.corporateEmail || '',
      website: company.website || '',
      officeAddress: company.officeAddress || '',
      factoryAddress: company.factoryAddress || '',
      registrationNumber: company.registrationNumber || '',
      gstNumber: company.gstNumber || '',
      description: company.description || '',
    });
    setEditModal(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await api.put('/company/profile', editForm);
      if (res.data?.success) {
        setEditModal(false);
        Alert.alert('Saved', 'Company profile updated across Web & Mobile apps.');
        await fetchCompany();
      }
    } catch (err) {
      Alert.alert('Update Failed', err.response?.data?.message || 'Could not update company profile.');
    } finally {
      setSaving(false);
    }
  };

  const openLink = async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Unable to Open', url);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Hero Brand Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logoImg}
                resizeMode="contain"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={styles.isoPill}>
                <Ionicons name="shield-checkmark" size={12} color="#38bdf8" />
                <Text style={styles.isoText}>
                  ISO 9001:2015 Certified • Since {company.establishedSince || '2015'}
                </Text>
              </View>
              <Text style={styles.companyName}>{company.companyName}</Text>
              <Text style={styles.tagline}>{company.tagline}</Text>
            </View>
          </View>

          {company.coreMotto ? (
            <View style={styles.mottoBox}>
              <Text style={styles.mottoText}>“{company.coreMotto}”</Text>
            </View>
          ) : null}

          <View style={styles.quickActionRow}>
            <TouchableOpacity
              style={styles.quickChip}
              onPress={() => openLink(`tel:${(company.phone || '+917972840160').replace(/[^+\d]/g, '')}`)}
            >
              <Ionicons name="call" size={14} color="#ffffff" />
              <Text style={styles.quickChipText}>Call Us</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickChip}
              onPress={() => openLink(`mailto:${company.corporateEmail || 'info@chemsept.in'}`)}
            >
              <Ionicons name="mail" size={14} color="#ffffff" />
              <Text style={styles.quickChipText}>Email</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickChip, { backgroundColor: '#0284c7' }]}
              onPress={() => openLink(company.website || 'https://chem-sep-t.vercel.app/')}
            >
              <Ionicons name="globe-outline" size={14} color="#ffffff" />
              <Text style={styles.quickChipText}>Website</Text>
            </TouchableOpacity>
            {canEdit && (
              <TouchableOpacity
                style={[styles.quickChip, { backgroundColor: '#d97706' }]}
                onPress={openEdit}
              >
                <Ionicons name="create-outline" size={14} color="#ffffff" />
                <Text style={styles.quickChipText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading && <ActivityIndicator color={COLORS.primaryNavy} style={{ marginVertical: 10 }} />}

        {/* Who We Are */}
        <Text style={styles.sectionTitle}>Who We Are</Text>
        <View style={styles.card}>
          <Text style={styles.bodyText}>{company.description}</Text>
          <View style={styles.stdWrap}>
            {(company.certifications || []).map((cert) => (
              <View key={cert} style={styles.stdBadge}>
                <Text style={styles.stdText}>{cert}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Offices & Manufacturing Facility */}
        <Text style={styles.sectionTitle}>Locations & Contact Directory</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Ionicons name="business" size={18} color="#2563eb" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.infoLbl}>CORPORATE OFFICE (HQ)</Text>
              <Text style={styles.infoVal}>{company.officeAddress}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Ionicons name="construct" size={18} color="#059669" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.infoLbl}>MANUFACTURING FACILITY (PLANT)</Text>
              <Text style={styles.infoVal}>{company.factoryAddress}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Ionicons name="call" size={18} color="#0284c7" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.infoLbl}>PHONE & EMAIL</Text>
              <Text style={styles.infoVal}>
                {company.phone} • {company.corporateEmail}
              </Text>
            </View>
          </View>
          {(company.registrationNumber || company.gstNumber) && (
            <>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Ionicons name="document-text" size={18} color="#64748b" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.infoLbl}>STATUTORY CREDENTIALS</Text>
                  <Text style={styles.infoVal}>
                    {company.registrationNumber}
                    {company.gstNumber ? ` • GST: ${company.gstNumber}` : ''}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Core Values */}
        <Text style={styles.sectionTitle}>Our Core Values</Text>
        <View style={styles.valuesGrid}>
          {CORE_VALUES.map((v) => (
            <View key={v.title} style={styles.valueCard}>
              <Ionicons name={v.icon} size={20} color={v.color} />
              <Text style={styles.valueTitle}>{v.title}</Text>
              <Text style={styles.valueDesc}>{v.desc}</Text>
            </View>
          ))}
        </View>

        {/* Engineering Services */}
        <Text style={styles.sectionTitle}>Turnkey Engineering Services</Text>
        <View style={styles.card}>
          {(company.services || []).map((svc, idx) => (
            <View
              key={svc}
              style={[
                styles.listRow,
                idx === company.services.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
              ]}
            >
              <View style={styles.numBadge}>
                <Text style={styles.numBadgeTxt}>{idx + 1}</Text>
              </View>
              <Text style={styles.listRowText}>{svc}</Text>
            </View>
          ))}
        </View>

        {/* Equipment & Products */}
        <Text style={styles.sectionTitle}>Process Equipment & Products</Text>
        <View style={styles.card}>
          {(company.products || []).map((prod, idx) => (
            <View
              key={prod}
              style={[
                styles.listRow,
                idx === company.products.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
              ]}
            >
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
              <Text style={[styles.listRowText, { marginLeft: 8 }]}>{prod}</Text>
            </View>
          ))}
        </View>

        {/* Industry Turnkey Skids */}
        <Text style={styles.sectionTitle}>Key Industries & Skids</Text>
        <View style={styles.card}>
          {(company.industries || []).map((ind, idx) => (
            <View
              key={ind}
              style={[
                styles.listRow,
                idx === company.industries.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
              ]}
            >
              <Ionicons name="layers-outline" size={16} color="#1d4ed8" />
              <Text style={[styles.listRowText, { marginLeft: 8 }]}>{ind}</Text>
            </View>
          ))}
        </View>

        {/* Policies & Holidays */}
        {company.policies?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Company Policies & Holidays</Text>
            <View style={styles.card}>
              {company.policies.map((pol, idx) => (
                <View
                  key={pol.title || idx}
                  style={[
                    { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
                    idx === company.policies.length - 1 &&
                      (!company.holidays || company.holidays.length === 0) && {
                        borderBottomWidth: 0,
                      },
                  ]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f172a' }}>{pol.title}</Text>
                  <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{pol.content}</Text>
                </View>
              ))}
              {company.holidays?.map((hol, idx) => (
                <View
                  key={hol.name || idx}
                  style={[
                    styles.listRow,
                    idx === company.holidays.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
                  ]}
                >
                  <Ionicons name="calendar-outline" size={15} color="#7c3aed" />
                  <Text style={[styles.listRowText, { marginLeft: 8 }]}>
                    {hol.name} — {hol.date ? new Date(hol.date).toLocaleDateString('en-IN') : ''}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Owner/HR Edit Company Modal */}
      <Modal
        visible={editModal}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModal(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Company Details</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                ['companyName', 'Company Legal Name'],
                ['tagline', 'Tagline'],
                ['phone', 'Phone'],
                ['corporateEmail', 'Corporate Email'],
                ['website', 'Official Website'],
                ['officeAddress', 'Corporate Office Address'],
                ['factoryAddress', 'Manufacturing Plant Address'],
                ['registrationNumber', 'CIN / Registration'],
                ['gstNumber', 'GSTIN'],
                ['description', 'About Company'],
              ].map(([key, label]) => (
                <View key={key}>
                  <Text style={styles.lbl}>{label}</Text>
                  <TextInput
                    style={[
                      styles.input,
                      (key === 'officeAddress' || key === 'factoryAddress' || key === 'description') && {
                        minHeight: 68,
                        textAlignVertical: 'top',
                      },
                    ]}
                    multiline={key === 'officeAddress' || key === 'factoryAddress' || key === 'description'}
                    value={editForm[key] || ''}
                    onChangeText={(v) => setEditForm((p) => ({ ...p, [key]: v }))}
                  />
                </View>
              ))}

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnTxt}>Save Organization Details</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 14, paddingBottom: 36 },
  heroCard: {
    backgroundColor: '#071324',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center' },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: { width: '100%', height: '100%' },
  isoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56,189,248,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    gap: 4,
    marginBottom: 5,
  },
  isoText: { color: '#7dd3fc', fontSize: 10, fontWeight: '800' },
  companyName: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
  tagline: { color: '#cbd5e1', fontSize: 11, marginTop: 2 },
  mottoBox: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#06b6d4',
  },
  mottoText: { color: '#e2e8f0', fontSize: 11.5, fontStyle: 'italic', lineHeight: 17 },
  quickActionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  quickChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 9,
    borderRadius: 10,
  },
  quickChipText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
    marginTop: 4,
    marginLeft: 2,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  bodyText: { fontSize: 12.5, color: '#334155', lineHeight: 19 },
  stdWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  stdBadge: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stdText: { color: '#1d4ed8', fontSize: 10.5, fontWeight: '800' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start' },
  infoLbl: { fontSize: 10, fontWeight: '800', color: '#64748b', letterSpacing: 0.4 },
  infoVal: { fontSize: 12.5, fontWeight: '700', color: '#0f172a', marginTop: 2, lineHeight: 18 },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 10 },
  valuesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  valueCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  valueTitle: { fontSize: 12.5, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  valueDesc: { fontSize: 11, color: '#64748b', marginTop: 3, lineHeight: 15 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  numBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: '#0a192f',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  numBadgeTxt: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  listRowText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#1e293b' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  lbl: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
    color: '#0f172a',
  },
  saveBtn: {
    backgroundColor: COLORS.primaryNavy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  saveBtnTxt: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
});
