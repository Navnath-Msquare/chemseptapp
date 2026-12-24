import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Share,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { COLORS } from '../config/constants';
import api from '../services/api';
import { toMediaUrl } from '../utils/role';
import { buildMonthlyAttendancePdfHtml } from '../utils/attendancePdf';

const MONTHS_LIST = [
  { num: 1, short: 'Jan', full: 'January' },
  { num: 2, short: 'Feb', full: 'February' },
  { num: 3, short: 'Mar', full: 'March' },
  { num: 4, short: 'Apr', full: 'April' },
  { num: 5, short: 'May', full: 'May' },
  { num: 6, short: 'Jun', full: 'June' },
  { num: 7, short: 'Jul', full: 'July' },
  { num: 8, short: 'Aug', full: 'August' },
  { num: 9, short: 'Sep', full: 'September' },
  { num: 10, short: 'Oct', full: 'October' },
  { num: 11, short: 'Nov', full: 'November' },
  { num: 12, short: 'Dec', full: 'December' },
];

const STATUS_STYLE = {
  Present: { bg: '#dcfce7', text: '#15803d', label: 'Present' },
  'Half Day': { bg: '#e0f2fe', text: '#0369a1', label: 'Half Day' },
  'On Leave': { bg: '#f3e8ff', text: '#7e22ce', label: 'On Leave' },
  Absent: { bg: '#fee2e2', text: '#b91c1c', label: 'Absent' },
  'Weekly Off': { bg: '#f1f5f9', text: '#64748b', label: 'Sun Off' },
  Upcoming: { bg: '#f8fafc', text: '#94a3b8', label: 'Upcoming' },
  'Before Joining': { bg: '#f8fafc', text: '#94a3b8', label: 'Pre-Join' },
};

const DAY_FILTERS = ['ALL', 'Present', 'Absent', 'Late', 'On Leave', 'Weekly Off'];

const formatIstClock = (formatted, iso) => {
  if (formatted) return formatted;
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const getInitialIstMonthYear = () => {
  const istStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [y, m] = istStr.split('-').map(Number);
  return { month: m, year: y };
};

export function MonthlyAttendanceView({
  isHrAdmin = false,
  fixedEmployee = null,
  apiOrigin = '',
  onInspectSelfie = null,
}) {
  const init = getInitialIstMonthYear();
  const [month, setMonth] = useState(init.month);
  const [year, setYear] = useState(init.year);
  const [selectedEmpId, setSelectedEmpId] = useState(fixedEmployee?._id || null);
  const [dayFilter, setDayFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(init.year);

  useEffect(() => {
    if (fixedEmployee?._id) {
      setSelectedEmpId(fixedEmployee._id);
    }
  }, [fixedEmployee?._id]);

  const fetchMonthly = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        month: String(month),
        year: String(year),
      });
      if (selectedEmpId) {
        params.append('employeeId', selectedEmpId);
      }
      const res = await api.get(`/attendance/monthly?${params.toString()}`);
      if (res.data?.success) {
        setReport(res.data.data);
      } else {
        Alert.alert('Error', res.data?.message || 'Could not load monthly attendance.');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch monthly attendance.');
    } finally {
      setLoading(false);
    }
  }, [month, year, selectedEmpId]);

  useEffect(() => {
    fetchMonthly();
  }, [fetchMonthly]);

  const shiftMonth = (delta) => {
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const openMonthYearPicker = () => {
    setPickerYear(year);
    setPickerVisible(true);
  };

  const handleSelectMonthYear = (selectedMonth) => {
    setMonth(selectedMonth);
    setYear(pickerYear);
    setPickerVisible(false);
  };

  const handleJumpToCurrentMonth = () => {
    const cur = getInitialIstMonthYear();
    setMonth(cur.month);
    setYear(cur.year);
    setPickerYear(cur.year);
    setPickerVisible(false);
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    try {
      setPdfLoading(true);
      const html = buildMonthlyAttendancePdfHtml(report);

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        return;
      }

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        const dialogTitle = report.employee
          ? `${report.employee.displayName} - ${report.monthLabel} Attendance PDF`
          : `All Employees - ${report.monthLabel} Attendance PDF`;
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle,
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch (err) {
      Alert.alert('PDF Error', err.message || 'Could not generate attendance PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const handleShareReport = async () => {
    if (!report) return;
    try {
      if (report.employee && Array.isArray(report.days)) {
        const s = report.summary || {};
        const header = [
          `ChemSepT Monthly Attendance — ${report.monthLabel}`,
          `Employee: ${report.employee.displayName} (${report.employee.employeeCode})`,
          `Dept: ${report.employee.department} | ${report.employee.designation}`,
          `Present: ${s.presentDays} | Absent: ${s.absentDays} | Half Day: ${s.halfDays} | Late: ${s.lateDays} | Leave: ${s.approvedLeaveDays}`,
          `Working Hours: ${s.totalWorkingHours} | Attendance: ${s.attendancePercentage}%`,
          '',
          'Date,Day,Status,CheckIn(IST),CheckOut(IST),Hours,Late',
        ];
        const rows = report.days
          .filter((d) => d.status !== 'Upcoming' && d.status !== 'Before Joining')
          .map(
            (d) =>
              `${d.dateString},${d.dayName},${d.status},${formatIstClock(d.checkInFormatted, d.checkInTime)},${
                d.checkOutTime ? formatIstClock(d.checkOutFormatted, d.checkOutTime) : '-'
              },${d.totalWorkingHours || '-'},${d.isLate ? `+${d.lateMinutes}m` : 'On Time'}`
          );
        await Share.share({
          title: `${report.employee.displayName} - ${report.monthLabel} Attendance`,
          message: [...header, ...rows].join('\n'),
        });
      } else if (Array.isArray(report.employees)) {
        const cs = report.companySummary || {};
        const header = [
          `ChemSepT All Staff Monthly Attendance — ${report.monthLabel}`,
          `Total Staff: ${cs.totalEmployees} | Avg Attendance: ${cs.averageAttendancePercentage}%`,
          '',
          'Code,Name,Department,Present,Absent,HalfDay,Late,Leave,Hours,Attendance%',
        ];
        const rows = report.employees.map(
          (e) =>
            `${e.employeeCode},"${e.displayName}","${e.department}",${e.presentDays},${e.absentDays},${e.halfDays},${e.lateDays},${e.approvedLeaveDays},${e.totalWorkingHours},${e.attendancePercentage}%`
        );
        await Share.share({
          title: `ChemSepT Monthly Attendance - ${report.monthLabel}`,
          message: [...header, ...rows].join('\n'),
        });
      }
    } catch (err) {
      Alert.alert('Share Failed', err.message || 'Could not share report.');
    }
  };

  const monthLabel =
    report?.monthLabel ||
    new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const isSingleEmployeeView = Boolean(!isHrAdmin || selectedEmpId || fixedEmployee);

  const filteredEmployees = (report?.employees || []).filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      e.displayName?.toLowerCase().includes(q) ||
      e.employeeCode?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q)
    );
  });

  const filteredDays = (report?.days || []).filter((d) => {
    if (dayFilter === 'ALL') return true;
    if (dayFilter === 'Late') return d.isLate;
    return d.status === dayFilter;
  });

  return (
    <View>
      {/* Month & Year Switcher + PDF / CSV Download Bar */}
      <View style={styles.monthBar}>
        <TouchableOpacity style={styles.monthNavBtn} onPress={() => shiftMonth(-1)}>
          <Ionicons name="chevron-back" size={18} color="#0f172a" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.monthTitleWrap} onPress={openMonthYearPicker} activeOpacity={0.75}>
          <Ionicons name="calendar-outline" size={16} color="#0284c7" />
          <Text style={styles.monthTitle} numberOfLines={1}>{monthLabel}</Text>
          <Ionicons name="chevron-down" size={14} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.monthNavBtn} onPress={() => shiftMonth(1)}>
          <Ionicons name="chevron-forward" size={18} color="#0f172a" />
        </TouchableOpacity>
      </View>

      <View style={styles.exportActionRow}>
        <TouchableOpacity
          style={styles.selectMonthChip}
          onPress={openMonthYearPicker}
        >
          <Ionicons name="options-outline" size={14} color="#0284c7" />
          <Text style={styles.selectMonthChipText}>Select Month / Year</Text>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity
            style={styles.csvBtn}
            onPress={handleShareReport}
            disabled={loading || !report}
          >
            <Ionicons name="share-outline" size={14} color="#0f172a" />
            <Text style={styles.csvBtnText}>CSV</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pdfBtn, (loading || pdfLoading || !report) && { opacity: 0.65 }]}
            onPress={handleDownloadPdf}
            disabled={loading || pdfLoading || !report}
          >
            {pdfLoading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Ionicons name="document-text-outline" size={14} color="#ffffff" />
                <Text style={styles.pdfBtnText}>Download PDF</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Back to All Employees button when HR drilled down */}
      {isHrAdmin && selectedEmpId && !fixedEmployee && (
        <TouchableOpacity
          style={styles.backAllBtn}
          onPress={() => {
            setSelectedEmpId(null);
            setDayFilter('ALL');
          }}
        >
          <Ionicons name="arrow-back" size={15} color="#0284c7" />
          <Text style={styles.backAllText}>Back to All Employees Monthly Summary</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <ActivityIndicator color={COLORS.primaryNavy} size="large" style={{ marginVertical: 32 }} />
      ) : isSingleEmployeeView && report?.employee ? (
        <View>
          {/* Employee Banner */}
          <View style={styles.empBanner}>
            {report.employee.profilePhoto ? (
              <Image source={{ uri: toMediaUrl(apiOrigin, report.employee.profilePhoto) }} style={styles.empAvatar} />
            ) : (
              <View style={styles.empAvatarFallback}>
                <Text style={styles.empAvatarLetter}>
                  {report.employee.displayName?.[0]?.toUpperCase() || 'E'}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.empName}>{report.employee.displayName}</Text>
              <Text style={styles.empMeta}>
                {report.employee.employeeCode} • {report.employee.designation}
              </Text>
              <Text style={styles.empDept}>{report.employee.department}</Text>
            </View>
            <View style={styles.pctBadge}>
              <Text style={styles.pctValue}>{report.summary?.attendancePercentage ?? 0}%</Text>
              <Text style={styles.pctLabel}>Attend.</Text>
            </View>
          </View>

          {/* Monthly Summary Tiles */}
          <View style={styles.summaryGrid}>
            <View style={[styles.summaryBox, { borderLeftColor: '#10b981' }]}>
              <Text style={[styles.summaryVal, { color: '#15803d' }]}>{report.summary?.presentDays ?? 0}</Text>
              <Text style={styles.summaryLbl}>Present</Text>
            </View>
            <View style={[styles.summaryBox, { borderLeftColor: '#ef4444' }]}>
              <Text style={[styles.summaryVal, { color: '#b91c1c' }]}>{report.summary?.absentDays ?? 0}</Text>
              <Text style={styles.summaryLbl}>Absent</Text>
            </View>
            <View style={[styles.summaryBox, { borderLeftColor: '#f59e0b' }]}>
              <Text style={[styles.summaryVal, { color: '#b45309' }]}>{report.summary?.lateDays ?? 0}</Text>
              <Text style={styles.summaryLbl}>Late</Text>
            </View>
            <View style={[styles.summaryBox, { borderLeftColor: '#8b5cf6' }]}>
              <Text style={[styles.summaryVal, { color: '#6d28d9' }]}>{report.summary?.approvedLeaveDays ?? 0}</Text>
              <Text style={styles.summaryLbl}>Leave</Text>
            </View>
            <View style={[styles.summaryBox, { borderLeftColor: '#0284c7' }]}>
              <Text style={[styles.summaryVal, { color: '#0369a1' }]}>{report.summary?.halfDays ?? 0}</Text>
              <Text style={styles.summaryLbl}>Half Day</Text>
            </View>
            <View style={[styles.summaryBox, { borderLeftColor: '#0f172a' }]}>
              <Text style={[styles.summaryVal, { color: '#0f172a', fontSize: 14 }]}>
                {report.summary?.totalWorkingHours || '0h 0m'}
              </Text>
              <Text style={styles.summaryLbl}>Work Hrs</Text>
            </View>
          </View>

          {/* Day Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {DAY_FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.filterChip, dayFilter === f && styles.filterChipActive]}
                onPress={() => setDayFilter(f)}
              >
                <Text style={[styles.filterChipText, dayFilter === f && styles.filterChipTextActive]}>
                  {f === 'ALL' ? `All (${report.days?.length || 0})` : f}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Day-by-Day Attendance Register */}
          {filteredDays.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No days match the selected filter.</Text>
            </View>
          ) : (
            filteredDays.map((d) => {
              const st = STATUS_STYLE[d.status] || STATUS_STYLE.Absent;
              const hasSelfie = Boolean(d.checkInSelfie || d.checkOutSelfie);
              return (
                <TouchableOpacity
                  key={d.dateString}
                  style={[styles.dayRow, d.isSunday && styles.dayRowSunday]}
                  disabled={!hasSelfie || !onInspectSelfie}
                  onPress={() =>
                    hasSelfie &&
                    onInspectSelfie &&
                    onInspectSelfie({
                      ...d,
                      employeeId: report.employee,
                    })
                  }
                  activeOpacity={hasSelfie && onInspectSelfie ? 0.75 : 1}
                >
                  <View style={styles.dateCol}>
                    <Text style={styles.dateNum}>{String(d.day).padStart(2, '0')}</Text>
                    <Text style={[styles.dateDay, d.isSunday && { color: '#dc2626' }]}>{d.dayName}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    {d.checkInTime ? (
                      <>
                        <Text style={styles.dayTimes}>
                          In: {formatIstClock(d.checkInFormatted, d.checkInTime)} • Out:{' '}
                          {d.checkOutTime ? formatIstClock(d.checkOutFormatted, d.checkOutTime) : 'Active'}
                        </Text>
                        <Text style={styles.dayMeta}>
                          {d.totalWorkingHours ? `Work: ${d.totalWorkingHours}` : 'Shift logged'}
                          {d.isLate ? ` • +${d.lateMinutes}m Late` : ''}
                          {d.verificationMethod ? ` • ${d.verificationMethod}` : ''}
                        </Text>
                      </>
                    ) : (
                      <Text style={styles.dayMeta}>
                        {d.status === 'On Leave'
                          ? d.leaveType || 'Approved Leave'
                          : d.status === 'Weekly Off'
                            ? 'Sunday Weekly Off'
                            : d.status === 'Upcoming'
                              ? 'Upcoming Working Day'
                              : d.status === 'Before Joining'
                                ? 'Before Joining Date'
                                : 'No punch recorded'}
                      </Text>
                    )}
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusPillText, { color: st.text }]}>{st.label}</Text>
                    </View>
                    {d.isLate && (
                      <Text style={styles.lateTag}>+{d.lateMinutes}m</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      ) : (
        /* HR / Owner / Manager All-Employees Monthly Overview */
        <View>
          {report?.companySummary && (
            <View style={styles.companyRow}>
              <View style={[styles.companyTile, { borderLeftColor: '#0284c7' }]}>
                <Text style={styles.companyVal}>{report.companySummary.totalEmployees}</Text>
                <Text style={styles.companyLbl}>Total Staff</Text>
              </View>
              <View style={[styles.companyTile, { borderLeftColor: '#10b981' }]}>
                <Text style={[styles.companyVal, { color: '#15803d' }]}>
                  {report.companySummary.averageAttendancePercentage}%
                </Text>
                <Text style={styles.companyLbl}>Avg Attend.</Text>
              </View>
              <View style={[styles.companyTile, { borderLeftColor: '#f59e0b' }]}>
                <Text style={[styles.companyVal, { color: '#b45309' }]}>
                  {report.companySummary.totalLateDays}
                </Text>
                <Text style={styles.companyLbl}>Late Marks</Text>
              </View>
            </View>
          )}

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search employee name, code, or department..."
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.hintText}>Tap any employee to view their full day-by-day monthly sheet</Text>

          {filteredEmployees.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No employee monthly records found.</Text>
            </View>
          ) : (
            filteredEmployees.map((emp) => (
              <TouchableOpacity
                key={emp._id}
                style={styles.empMonthlyCard}
                onPress={() => setSelectedEmpId(emp._id)}
                activeOpacity={0.8}
              >
                <View style={styles.empMonthlyTop}>
                  {emp.profilePhoto ? (
                    <Image source={{ uri: toMediaUrl(apiOrigin, emp.profilePhoto) }} style={styles.empListAvatar} />
                  ) : (
                    <View style={styles.empListAvatarFallback}>
                      <Text style={styles.empListAvatarLetter}>
                        {emp.displayName?.[0]?.toUpperCase() || 'E'}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.empListName} numberOfLines={1}>
                      {emp.displayName}
                    </Text>
                    <Text style={styles.empListSub} numberOfLines={1}>
                      {emp.employeeCode} • {emp.department}
                    </Text>
                  </View>
                  <View style={styles.empPctPill}>
                    <Text style={styles.empPctText}>{emp.attendancePercentage}%</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                </View>

                <View style={styles.empMiniStats}>
                  <Text style={[styles.miniStat, { color: '#15803d', backgroundColor: '#dcfce7' }]}>
                    P: {emp.presentDays}
                  </Text>
                  <Text style={[styles.miniStat, { color: '#b91c1c', backgroundColor: '#fee2e2' }]}>
                    A: {emp.absentDays}
                  </Text>
                  <Text style={[styles.miniStat, { color: '#b45309', backgroundColor: '#fef3c7' }]}>
                    Late: {emp.lateDays}
                  </Text>
                  <Text style={[styles.miniStat, { color: '#6d28d9', backgroundColor: '#f3e8ff' }]}>
                    Leave: {emp.approvedLeaveDays}
                  </Text>
                  <Text style={[styles.miniStat, { color: '#0369a1', backgroundColor: '#e0f2fe' }]}>
                    {emp.totalWorkingHours}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
      {/* Month & Year Picker Modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Month & Year</Text>
              <TouchableOpacity onPress={() => setPickerVisible(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Year Selector */}
            <View style={styles.yearRow}>
              <TouchableOpacity
                style={styles.yearArrowBtn}
                onPress={() => setPickerYear((y) => Math.max(2020, y - 1))}
              >
                <Ionicons name="chevron-back" size={18} color="#0f172a" />
              </TouchableOpacity>
              <Text style={styles.yearLabel}>{pickerYear}</Text>
              <TouchableOpacity
                style={styles.yearArrowBtn}
                onPress={() => setPickerYear((y) => Math.min(2035, y + 1))}
              >
                <Ionicons name="chevron-forward" size={18} color="#0f172a" />
              </TouchableOpacity>
            </View>

            {/* 12 Months Grid (4 x 3) */}
            <View style={styles.monthsGrid}>
              {MONTHS_LIST.map((m) => {
                const isSelected = m.num === month && pickerYear === year;
                return (
                  <TouchableOpacity
                    key={m.num}
                    style={[styles.monthCell, isSelected && styles.monthCellActive]}
                    onPress={() => handleSelectMonthYear(m.num)}
                  >
                    <Text style={[styles.monthCellText, isSelected && styles.monthCellTextActive]}>
                      {m.short}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.currentMonthBtn} onPress={handleJumpToCurrentMonth}>
              <Ionicons name="today-outline" size={15} color="#0284c7" />
              <Text style={styles.currentMonthBtnText}>Jump to Current Month</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function MonthlyAttendanceModal({ visible, employee, apiOrigin = '', onClose }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBg}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Monthly Attendance Sheet</Text>
              {employee && (
                <Text style={styles.modalSub}>
                  {employee.displayName} ({employee.employeeCode})
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={22} color="#475569" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {employee && (
              <MonthlyAttendanceView
                isHrAdmin={true}
                fixedEmployee={employee}
                apiOrigin={apiOrigin}
              />
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
    gap: 6,
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
  },
  monthTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  exportActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  selectMonthChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  selectMonthChipText: { fontSize: 11, fontWeight: '800', color: '#0284c7' },
  csvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  csvBtnText: { color: '#0f172a', fontSize: 11, fontWeight: '800' },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#b91c1c',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pdfBtnText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pickerTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 8,
    marginBottom: 14,
  },
  yearArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearLabel: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginBottom: 14,
  },
  monthCell: {
    width: '23%',
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  monthCellActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  monthCellText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  monthCellTextActive: { color: '#ffffff' },
  currentMonthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#e0f2fe',
    paddingVertical: 10,
    borderRadius: 10,
  },
  currentMonthBtnText: { fontSize: 12, fontWeight: '800', color: '#0284c7' },
  backAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  backAllText: { fontSize: 12, fontWeight: '700', color: '#0284c7' },
  empBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#071324',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  empAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#38bdf8' },
  empAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1e3a8a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  empAvatarLetter: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  empName: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  empMeta: { color: '#cbd5e1', fontSize: 11, marginTop: 2 },
  empDept: { color: '#38bdf8', fontSize: 11, fontWeight: '700', marginTop: 2 },
  pctBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  pctValue: { color: '#34d399', fontSize: 16, fontWeight: '900' },
  pctLabel: { color: '#a7f3d0', fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginBottom: 12,
  },
  summaryBox: {
    width: '31.5%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 4,
  },
  summaryVal: { fontSize: 18, fontWeight: '900' },
  summaryLbl: { fontSize: 10, fontWeight: '700', color: '#64748b', marginTop: 2 },
  filterChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: '#0a192f', borderColor: '#0a192f' },
  filterChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTextActive: { color: '#ffffff' },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 11,
    marginBottom: 7,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dayRowSunday: { backgroundColor: '#f8fafc' },
  dateCol: {
    width: 42,
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingVertical: 6,
  },
  dateNum: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
  dateDay: { fontSize: 10, fontWeight: '700', color: '#64748b' },
  dayTimes: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  dayMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  lateTag: { fontSize: 10, fontWeight: '800', color: '#b45309' },
  companyRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  companyTile: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 4,
  },
  companyVal: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  companyLbl: { fontSize: 10, fontWeight: '700', color: '#64748b', marginTop: 2 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a' },
  hintText: { fontSize: 11, color: '#64748b', marginBottom: 10, fontWeight: '600' },
  empMonthlyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  empMonthlyTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  empListAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: '#06b6d4' },
  empListAvatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0a192f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  empListAvatarLetter: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  empListName: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  empListSub: { fontSize: 11, color: '#64748b', marginTop: 1 },
  empPctPill: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  empPctText: { fontSize: 12, fontWeight: '900', color: '#0284c7' },
  empMiniStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  miniStat: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 12, color: '#94a3b8' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  modalSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
