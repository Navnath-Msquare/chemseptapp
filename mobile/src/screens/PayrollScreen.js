import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/constants';
import { isHrOrAdminRole } from '../utils/role';
import { buildPayslipPdfHtml } from '../utils/payslipPdf';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const ENTRY_TYPES = [
  { key: 'ADVANCE', label: 'Advance', color: '#ea580c' },
  { key: 'PAYMENT', label: 'Pay Salary', color: '#059669' },
  { key: 'BONUS', label: 'Bonus', color: '#2563eb' },
  { key: 'OVERTIME', label: 'Overtime', color: '#7c3aed' },
  { key: 'DEDUCTION', label: 'Deduction', color: '#dc2626' },
];

const PAY_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];
const SALARY_TYPES = ['Monthly', 'Hourly', 'Daily'];

const fmtInr = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function PayrollScreen({ navigation, route }) {
  const { user } = useAuth();
  const isHrAdmin = isHrOrAdminRole(user);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('ALL'); // ALL | Monthly | Hourly | Pending | Advance

  // Detail & Entry Modals
  const [selectedEmp, setSelectedEmp] = useState(null);
  const appliedFocusRef = useRef(null);
  const [entryModalVisible, setEntryModalVisible] = useState(false);
  const [rateModalVisible, setRateModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [entryForm, setEntryForm] = useState({
    employeeId: '',
    employeeName: '',
    entryType: 'ADVANCE',
    amount: '',
    paymentMode: 'Cash',
    note: '',
  });

  const [rateForm, setRateForm] = useState({
    employeeId: '',
    employeeName: '',
    salaryType: 'Monthly',
    baseSalary: '',
    overtimeHourlyRate: '0',
  });

  const fetchPayroll = useCallback(async () => {
    try {
      const res = await api.get('/payroll/summary', { params: { month, year } });
      if (res.data?.success) {
        const data = res.data.data;
        setSummaryData(data);

        // Keep detail modal in sync after mutations
        setSelectedEmp((prev) =>
          prev ? (data.employees || []).find((e) => e._id === prev._id) || prev : null
        );

        // Focus specific employee once if navigated from Employee Directory
        const focusId = route?.params?.focusEmployeeId;
        if (focusId && appliedFocusRef.current !== focusId) {
          const match = (data.employees || []).find((e) => e._id === focusId);
          if (match) {
            setSelectedEmp(match);
            appliedFocusRef.current = focusId;
          }
        }
      }
    } catch (err) {
      Alert.alert('Payroll Error', err.response?.data?.message || 'Failed to load staff khata.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year, route?.params?.focusEmployeeId]);

  useEffect(() => {
    setLoading(true);
    fetchPayroll();
  }, [fetchPayroll]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPayroll();
  };

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const employees = summaryData?.employees || [];
  const totals = summaryData?.companyTotals || {};
  const monthLabel = summaryData?.monthLabel || `${MONTHS[month - 1]} ${year}`;

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      const matchQuery =
        !q ||
        e.displayName?.toLowerCase().includes(q) ||
        e.employeeCode?.toLowerCase().includes(q) ||
        e.department?.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (filterTab === 'Monthly') return e.salaryType === 'Monthly';
      if (filterTab === 'Hourly') return e.salaryType === 'Hourly' || e.salaryType === 'Daily';
      if (filterTab === 'Pending') return e.payroll?.balanceStatus === 'Pending';
      if (filterTab === 'Advance') return e.payroll?.balanceStatus === 'Advance';
      return true;
    });
  }, [employees, search, filterTab]);

  const openEntryModal = (emp, defaultType = 'ADVANCE') => {
    setEntryForm({
      employeeId: emp._id,
      employeeName: emp.displayName,
      entryType: defaultType,
      amount: '',
      paymentMode: 'Cash',
      note: '',
    });
    setEntryModalVisible(true);
  };

  const openRateModal = (emp) => {
    setRateForm({
      employeeId: emp._id,
      employeeName: emp.displayName,
      salaryType: emp.salaryType || 'Monthly',
      baseSalary: String(emp.baseSalary ?? 25000),
      overtimeHourlyRate: String(emp.overtimeHourlyRate ?? 0),
    });
    setRateModalVisible(true);
  };

  const handleSaveEntry = async () => {
    const num = Number(entryForm.amount);
    if (!Number.isFinite(num) || num <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    try {
      setSaving(true);
      const res = await api.post('/payroll/entries', {
        employeeId: entryForm.employeeId,
        month,
        year,
        entryType: entryForm.entryType,
        amount: num,
        paymentMode: entryForm.paymentMode,
        note: entryForm.note.trim(),
      });
      if (res.data?.success) {
        setEntryModalVisible(false);
        await fetchPayroll();
      }
    } catch (err) {
      Alert.alert('Failed', err.response?.data?.message || 'Could not record entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = (entryId) => {
    Alert.alert('Delete Khata Entry', 'Remove this transaction from the ledger?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/payroll/entries/${entryId}`);
            await fetchPayroll();
          } catch (err) {
            Alert.alert('Delete Failed', err.response?.data?.message || 'Error deleting entry.');
          }
        },
      },
    ]);
  };

  const handleSaveRate = async () => {
    const base = Number(rateForm.baseSalary);
    if (!Number.isFinite(base) || base < 0) {
      Alert.alert('Invalid Rate', 'Enter a valid non-negative rate.');
      return;
    }
    try {
      setSaving(true);
      const res = await api.patch(`/payroll/salary-config/${rateForm.employeeId}`, {
        salaryType: rateForm.salaryType,
        baseSalary: base,
        overtimeHourlyRate: Number(rateForm.overtimeHourlyRate) || 0,
      });
      if (res.data?.success) {
        setRateModalVisible(false);
        await fetchPayroll();
      }
    } catch (err) {
      Alert.alert('Update Failed', err.response?.data?.message || 'Could not update rate.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPayslip = async (emp) => {
    try {
      setExportingPdf(true);
      const html = buildPayslipPdfHtml(emp, monthLabel);
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `ChemSepT Payslip - ${emp.displayName}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('PDF Saved', `Payslip created at:\n${uri}`);
      }
    } catch (err) {
      Alert.alert('PDF Error', err.message || 'Could not export payslip.');
    } finally {
      setExportingPdf(false);
    }
  };

  const netBal = Number(totals.totalNetBalance || 0);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* PagarBook Top Hero Summary Banner */}
        <View style={styles.heroCard}>
          <View style={styles.monthBar}>
            <TouchableOpacity style={styles.monthArrow} onPress={() => shiftMonth(-1)}>
              <Ionicons name="chevron-back" size={18} color="#ffffff" />
            </TouchableOpacity>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.monthTitle}>{monthLabel}</Text>
              <Text style={styles.monthSub}>
                {isHrAdmin ? 'Staff Khata & Payroll' : 'My Monthly Salary Khata'}
              </Text>
            </View>
            <TouchableOpacity style={styles.monthArrow} onPress={() => shiftMonth(1)}>
              <Ionicons name="chevron-forward" size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <View style={styles.heroTotalRow}>
            <View>
              <Text style={styles.heroLbl}>
                {netBal >= 0 ? 'Total Pending Salary' : 'Net Advance Recoverable'}
              </Text>
              <Text style={styles.heroAmt}>
                {netBal >= 0 ? fmtInr(netBal) : `(-) ${fmtInr(Math.abs(netBal))}`}
              </Text>
            </View>
            <View style={styles.heroBadges}>
              <View style={styles.heroMiniStat}>
                <Text style={styles.heroMiniLbl}>Earned</Text>
                <Text style={styles.heroMiniVal}>{fmtInr(totals.totalEarned)}</Text>
              </View>
              <View style={styles.heroMiniStat}>
                <Text style={styles.heroMiniLbl}>Paid + Adv</Text>
                <Text style={styles.heroMiniVal}>
                  {fmtInr((totals.totalAdvance || 0) + (totals.totalPaid || 0))}
                </Text>
              </View>
            </View>
          </View>

          {isHrAdmin && (
            <TouchableOpacity
              style={styles.heroStaffBtn}
              onPress={() => navigation.navigate('Main', { screen: 'Staff' })}
            >
              <Ionicons name="person-add-outline" size={16} color={COLORS.primaryNavy} />
              <Text style={styles.heroStaffBtnText}>Add / Manage Staff in Directory</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Search & Filter Row */}
        {isHrAdmin && (
          <View style={{ paddingHorizontal: 14, marginTop: 12 }}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={17} color="#64748b" />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search staff name, code, dept..."
                placeholderTextColor="#94a3b8"
              />
              {Boolean(search) && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 10 }}
              contentContainerStyle={{ gap: 8 }}
            >
              {[
                { key: 'ALL', label: `All (${employees.length})` },
                { key: 'Monthly', label: `Monthly (${totals.monthlyStaffCount || 0})` },
                { key: 'Hourly', label: `Hourly/Daily (${totals.hourlyOrDailyCount || 0})` },
                { key: 'Pending', label: 'Pending Due' },
                { key: 'Advance', label: 'Advance Balance' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.filterChip, filterTab === tab.key && styles.filterChipActive]}
                  onPress={() => setFilterTab(tab.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filterTab === tab.key && styles.filterChipTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Staff List */}
        <View style={{ paddingHorizontal: 14, marginTop: 14 }}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primaryNavy} style={{ marginTop: 32 }} />
          ) : filteredEmployees.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="wallet-outline" size={34} color="#94a3b8" />
              <Text style={styles.emptyTxt}>No staff khata records match your filter.</Text>
            </View>
          ) : (
            filteredEmployees.map((emp) => {
              const balStatus = emp.payroll?.balanceStatus || 'Settled';
              const balColor =
                balStatus === 'Advance' ? '#059669' : balStatus === 'Pending' ? '#dc2626' : '#475569';
              const suffix =
                emp.salaryType === 'Hourly' ? '/hr' : emp.salaryType === 'Daily' ? '/day' : '/mo';

              return (
                <TouchableOpacity
                  key={emp._id}
                  style={styles.staffCard}
                  activeOpacity={0.85}
                  onPress={() => setSelectedEmp(emp)}
                >
                  <View style={styles.staffTopRow}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarTxt}>{emp.displayName?.[0]?.toUpperCase() || 'E'}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.staffName} numberOfLines={1}>
                        {emp.displayName}
                      </Text>
                      <Text style={styles.staffSub} numberOfLines={1}>
                        {emp.employeeCode} • {emp.salaryType} ({fmtInr(emp.baseSalary)}
                        {suffix})
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.balAmt, { color: balColor }]}>
                        {balStatus === 'Advance' ? '' : balStatus === 'Pending' ? '' : ''}
                        {fmtInr(emp.payroll?.absBalance ?? 0)}
                      </Text>
                      <Text style={[styles.balLbl, { color: balColor }]}>{balStatus}</Text>
                    </View>
                  </View>

                  <View style={styles.staffMetaRow}>
                    <Text style={styles.metaText}>
                      Paid Days: <Text style={styles.metaBold}>{emp.attendance?.paidDays ?? 0}</Text> • Worked:{' '}
                      <Text style={styles.metaBold}>{emp.attendance?.totalWorkingHours || '0h 0m'}</Text>
                    </Text>
                    <Text style={styles.metaText}>
                      Earned: <Text style={styles.metaBold}>{fmtInr(emp.payroll?.earnedSalary)}</Text>
                    </Text>
                  </View>

                  {isHrAdmin ? (
                    <View style={styles.quickBtnRow}>
                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: '#fff7ed', borderColor: '#fed7aa' }]}
                        onPress={() => openEntryModal(emp, 'ADVANCE')}
                      >
                        <Text style={[styles.quickBtnTxt, { color: '#c2410c' }]}>+ Advance</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }]}
                        onPress={() => openEntryModal(emp, 'PAYMENT')}
                      >
                        <Text style={[styles.quickBtnTxt, { color: '#047857' }]}>+ Pay Salary</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}
                        onPress={() => setSelectedEmp(emp)}
                      >
                        <Text style={[styles.quickBtnTxt, { color: '#1d4ed8' }]}>Khata & Slip</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.quickBtnRow}>
                      <TouchableOpacity
                        style={[styles.quickBtn, { backgroundColor: '#0a192f', borderColor: '#0a192f' }]}
                        onPress={() => setSelectedEmp(emp)}
                      >
                        <Text style={[styles.quickBtnTxt, { color: '#ffffff' }]}>View Khata & Download Payslip</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Staff Khata Detail & Payslip Modal */}
      <Modal
        visible={Boolean(selectedEmp)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEmp(null)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            {selectedEmp && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{selectedEmp.displayName}</Text>
                    <Text style={styles.modalSub}>
                      {selectedEmp.employeeCode} • {selectedEmp.salaryType} • {monthLabel}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedEmp(null)}>
                    <Ionicons name="close" size={24} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.breakdownCard}>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.bdLbl}>Earned Salary ({selectedEmp.attendance?.paidDays || 0} paid days)</Text>
                      <Text style={styles.bdVal}>{fmtInr(selectedEmp.payroll?.earnedSalary)}</Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.bdLbl}>Overtime + Bonus</Text>
                      <Text style={[styles.bdVal, { color: '#059669' }]}>
                        + {fmtInr((selectedEmp.payroll?.overtimePay || 0) + (selectedEmp.payroll?.bonuses || 0))}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.bdLbl}>Deductions</Text>
                      <Text style={[styles.bdVal, { color: '#dc2626' }]}>
                        - {fmtInr(selectedEmp.payroll?.deductions)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.bdLbl}>Advance Given</Text>
                      <Text style={[styles.bdVal, { color: '#ea580c' }]}>
                        - {fmtInr(selectedEmp.payroll?.advanceGiven)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.bdLbl}>Salary Paid</Text>
                      <Text style={[styles.bdVal, { color: '#0284c7' }]}>
                        - {fmtInr(selectedEmp.payroll?.salaryPaid)}
                      </Text>
                    </View>
                    <View style={[styles.breakdownRow, styles.breakdownTotal]}>
                      <Text style={styles.bdTotalLbl}>{selectedEmp.payroll?.balanceStatus || 'Net Balance'}</Text>
                      <Text style={styles.bdTotalVal}>{fmtInr(selectedEmp.payroll?.absBalance ?? 0)}</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { flex: 1, backgroundColor: '#0a192f' }]}
                      onPress={() => handleDownloadPayslip(selectedEmp)}
                      disabled={exportingPdf}
                    >
                      <Ionicons name="document-text-outline" size={16} color="#ffffff" />
                      <Text style={styles.actionBtnTxt}>
                        {exportingPdf ? 'Generating...' : 'Payslip PDF'}
                      </Text>
                    </TouchableOpacity>
                    {isHrAdmin && (
                      <>
                        <TouchableOpacity
                          style={[styles.actionBtn, { flex: 1, backgroundColor: '#059669' }]}
                          onPress={() => openEntryModal(selectedEmp, 'ADVANCE')}
                        >
                          <Ionicons name="add-circle-outline" size={16} color="#ffffff" />
                          <Text style={styles.actionBtnTxt}>+ Entry</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#e2e8f0' }]}
                          onPress={() => openRateModal(selectedEmp)}
                        >
                          <Ionicons name="settings-outline" size={16} color="#0f172a" />
                          <Text style={[styles.actionBtnTxt, { color: '#0f172a' }]}>Rate</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>

                  <Text style={styles.ledgerHeading}>Khata Transactions ({selectedEmp.entries?.length || 0})</Text>
                  {(selectedEmp.entries || []).length === 0 ? (
                    <Text style={styles.noEntriesTxt}>No Advance / Payment / Bonus entries this month.</Text>
                  ) : (
                    (selectedEmp.entries || []).map((entry) => (
                      <View key={entry._id} style={styles.ledgerItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.ledgerType}>
                            {entry.entryType} • <Text style={{ fontWeight: '500', color: '#64748b' }}>{entry.paymentMode}</Text>
                          </Text>
                          <Text style={styles.ledgerMeta}>
                            {entry.date ? new Date(entry.date).toLocaleDateString('en-IN') : ''}
                            {entry.note ? ` • ${entry.note}` : ''}
                          </Text>
                        </View>
                        <Text style={styles.ledgerAmt}>{fmtInr(entry.amount)}</Text>
                        {isHrAdmin && (
                          <TouchableOpacity
                            style={{ marginLeft: 10, padding: 4 }}
                            onPress={() => handleDeleteEntry(entry._id)}
                          >
                            <Ionicons name="trash-outline" size={16} color="#dc2626" />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Khata Entry Modal */}
      <Modal
        visible={entryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEntryModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add Khata Entry</Text>
                <Text style={styles.modalSub}>{entryForm.employeeName}</Text>
              </View>
              <TouchableOpacity onPress={() => setEntryModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.lbl}>Entry Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {ENTRY_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[
                      styles.pickChip,
                      entryForm.entryType === t.key && { backgroundColor: t.color, borderColor: t.color },
                    ]}
                    onPress={() => setEntryForm((p) => ({ ...p, entryType: t.key }))}
                  >
                    <Text
                      style={[
                        styles.pickChipTxt,
                        entryForm.entryType === t.key && { color: '#ffffff' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.lbl}>Amount (₹) *</Text>
              <TextInput
                style={styles.input}
                value={entryForm.amount}
                onChangeText={(v) => setEntryForm((p) => ({ ...p, amount: v }))}
                placeholder="e.g. 2000"
                keyboardType="numeric"
              />

              <Text style={styles.lbl}>Payment Mode</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {PAY_MODES.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.pickChip, entryForm.paymentMode === m && styles.pickChipActive]}
                    onPress={() => setEntryForm((p) => ({ ...p, paymentMode: m }))}
                  >
                    <Text
                      style={[
                        styles.pickChipTxt,
                        entryForm.paymentMode === m && { color: '#ffffff' },
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.lbl}>Note / Remarks</Text>
              <TextInput
                style={styles.input}
                value={entryForm.note}
                onChangeText={(v) => setEntryForm((p) => ({ ...p, note: v }))}
                placeholder="Optional note (e.g. Cash advance)"
              />

              <TouchableOpacity
                style={[styles.submitBtn, saving && { opacity: 0.7 }]}
                onPress={handleSaveEntry}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.submitBtnTxt}>Save Khata Entry</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Salary Rate Modal */}
      <Modal
        visible={rateModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRateModalVisible(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Salary Configuration</Text>
                <Text style={styles.modalSub}>{rateForm.employeeName}</Text>
              </View>
              <TouchableOpacity onPress={() => setRateModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.lbl}>Pay Basis (PagarBook)</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {SALARY_TYPES.map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.pickChip, rateForm.salaryType === st && styles.pickChipActive]}
                  onPress={() => setRateForm((p) => ({ ...p, salaryType: st }))}
                >
                  <Text
                    style={[
                      styles.pickChipTxt,
                      rateForm.salaryType === st && { color: '#ffffff' },
                    ]}
                  >
                    {st} Staff
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.lbl}>
              {rateForm.salaryType === 'Hourly'
                ? 'Hourly Rate (₹/hr) *'
                : rateForm.salaryType === 'Daily'
                  ? 'Daily Wage (₹/day) *'
                  : 'Monthly Salary (₹) *'}
            </Text>
            <TextInput
              style={styles.input}
              value={rateForm.baseSalary}
              onChangeText={(v) => setRateForm((p) => ({ ...p, baseSalary: v }))}
              keyboardType="numeric"
            />

            <Text style={styles.lbl}>Overtime Hourly Rate (₹/hr)</Text>
            <TextInput
              style={styles.input}
              value={rateForm.overtimeHourlyRate}
              onChangeText={(v) => setRateForm((p) => ({ ...p, overtimeHourlyRate: v }))}
              keyboardType="numeric"
            />

            <TouchableOpacity
              style={[styles.submitBtn, saving && { opacity: 0.7 }]}
              onPress={handleSaveRate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitBtnTxt}>Update Salary Rate</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  heroCard: {
    backgroundColor: '#1d4ed8',
    margin: 14,
    marginBottom: 0,
    borderRadius: 18,
    padding: 16,
    shadowColor: '#1e3a8a',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  monthArrow: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  monthSub: { color: '#bfdbfe', fontSize: 11, fontWeight: '600', marginTop: 1 },
  heroTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  heroLbl: { color: '#dbeafe', fontSize: 11, fontWeight: '600' },
  heroAmt: { color: '#ffffff', fontSize: 24, fontWeight: '900', marginTop: 2 },
  heroBadges: { flexDirection: 'row', gap: 10 },
  heroMiniStat: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  heroMiniLbl: { color: '#bfdbfe', fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  heroMiniVal: { color: '#ffffff', fontSize: 12, fontWeight: '800', marginTop: 1 },
  heroStaffBtn: {
    marginTop: 14,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroStaffBtnText: { color: COLORS.primaryNavy, fontWeight: '800', fontSize: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a' },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  filterChipActive: { backgroundColor: COLORS.primaryNavy, borderColor: COLORS.primaryNavy },
  filterChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTextActive: { color: '#ffffff' },
  emptyBox: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyTxt: { marginTop: 8, fontSize: 13, color: '#64748b', fontWeight: '600' },
  staffCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  staffTopRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primaryNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTxt: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  staffName: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  staffSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  balAmt: { fontSize: 15, fontWeight: '900' },
  balLbl: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  staffMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  metaText: { fontSize: 11, color: '#64748b' },
  metaBold: { fontWeight: '700', color: '#0f172a' },
  quickBtnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  quickBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickBtnTxt: { fontSize: 11, fontWeight: '800' },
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
    marginBottom: 14,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  modalSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  breakdownCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  breakdownTotal: {
    borderTopWidth: 1,
    borderTopColor: '#cbd5e1',
    marginTop: 6,
    paddingTop: 8,
  },
  bdLbl: { fontSize: 12, color: '#475569' },
  bdVal: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  bdTotalLbl: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  bdTotalVal: { fontSize: 15, fontWeight: '900', color: COLORS.primaryNavy },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  actionBtnTxt: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  ledgerHeading: { fontSize: 12, fontWeight: '800', color: '#334155', marginBottom: 8 },
  noEntriesTxt: { fontSize: 12, color: '#64748b', fontStyle: 'italic', marginBottom: 16 },
  ledgerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  ledgerType: { fontSize: 12, fontWeight: '800', color: '#0f172a' },
  ledgerMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  ledgerAmt: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  lbl: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
    color: '#0f172a',
  },
  pickChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginRight: 8,
  },
  pickChipActive: { backgroundColor: COLORS.primaryNavy, borderColor: COLORS.primaryNavy },
  pickChipTxt: { fontSize: 12, fontWeight: '700', color: '#334155' },
  submitBtn: {
    backgroundColor: COLORS.primaryNavy,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnTxt: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
});
