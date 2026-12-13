/* ==========================================================================
   LocalStorage Persistence, Validation & Domain Helpers
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  const STORAGE_KEY = 'sms_pro_data_v2';
  const LEGACY_KEY = 'sms_pro_data_v1';
  const BACKUP_KEY = 'sms_pro_backup_v1';

  const DEFAULT_SETTINGS = {
    instituteName: 'Bright Future International School',
    tagline: 'Student Management System',
    address: 'Block 4, Gulshan-e-Iqbal, Karachi, Pakistan',
    phone: '+92-300-0000100',
    email: 'admin@brightfuture.edu.pk',
    website: 'www.brightfuture.edu.pk',
    session: '2026-2027',
    studentIdPrefix: 'BFIS',
    currency: 'Rs. ',
    passPercentage: 40,
    attendanceTarget: 75,
    logo: ''
  };

  const DEFAULT_TIMETABLE = {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    periods: [
      { id: 'per_1', label: 'Period 1', startTime: '08:00', endTime: '08:45', time: '08:00 - 08:45', isBreak: false },
      { id: 'per_2', label: 'Period 2', startTime: '08:45', endTime: '09:30', time: '08:45 - 09:30', isBreak: false },
      { id: 'per_3', label: 'Period 3', startTime: '09:30', endTime: '10:15', time: '09:30 - 10:15', isBreak: false },
      { id: 'per_brk', label: 'Recess Break', startTime: '10:15', endTime: '10:35', time: '10:15 - 10:35', isBreak: true },
      { id: 'per_4', label: 'Period 4', startTime: '10:35', endTime: '11:20', time: '10:35 - 11:20', isBreak: false },
      { id: 'per_5', label: 'Period 5', startTime: '11:20', endTime: '12:05', time: '11:20 - 12:05', isBreak: false },
      { id: 'per_6', label: 'Period 6', startTime: '12:05', endTime: '12:50', time: '12:05 - 12:50', isBreak: false }
    ],
    entries: {}
  };

  function createEmptyState() {
    return {
      version: 2,
      settings: { ...DEFAULT_SETTINGS },
      classes: [],
      teachers: [],
      students: [],
      attendance: {},
      fees: [],
      exams: [],
      timetable: JSON.parse(JSON.stringify(DEFAULT_TIMETABLE))
    };
  }

  function normalizePeriod(p) {
    const start = p.startTime || (p.time && p.time.includes('-') ? p.time.split('-')[0].trim() : '');
    const end = p.endTime || (p.time && p.time.includes('-') ? p.time.split('-')[1].trim() : '');
    const time = p.time || (start && end ? `${start} - ${end}` : '');
    return { ...p, startTime: start, endTime: end, time };
  }

  function normalizeState(raw) {
    const base = createEmptyState();
    if (!raw || typeof raw !== 'object') return base;
    const rawSettings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
    if (!rawSettings.currency || String(rawSettings.currency).trim() === '$') {
      rawSettings.currency = 'Rs. ';
    }
    const periods = Array.isArray(raw.timetable?.periods) && raw.timetable.periods.length
      ? raw.timetable.periods.map(normalizePeriod)
      : JSON.parse(JSON.stringify(DEFAULT_TIMETABLE.periods));

    return {
      version: 2,
      settings: rawSettings,
      classes: Array.isArray(raw.classes) ? raw.classes : [],
      teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
      students: Array.isArray(raw.students) ? raw.students : [],
      attendance: raw.attendance && typeof raw.attendance === 'object' ? raw.attendance : {},
      fees: Array.isArray(raw.fees) ? raw.fees : [],
      exams: Array.isArray(raw.exams) ? raw.exams : [],
      timetable: {
        days: Array.isArray(raw.timetable?.days) && raw.timetable.days.length ? raw.timetable.days : [...DEFAULT_TIMETABLE.days],
        periods,
        entries: raw.timetable?.entries && typeof raw.timetable.entries === 'object' ? raw.timetable.entries : {}
      }
    };
  }

  let memoryState = null;

  function loadState() {
    try {
      const serialized = localStorage.getItem(STORAGE_KEY);
      if (!serialized) {
        // Preserve any previous v1 data as backup before initializing Bright Future International School dataset
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy && !localStorage.getItem(BACKUP_KEY)) {
          try {
            localStorage.setItem(BACKUP_KEY, legacy);
          } catch (e) {
            console.warn('Could not store legacy backup snapshot:', e);
          }
        }
        memoryState = normalizeState(window.SMS.buildDemoData ? window.SMS.buildDemoData() : createEmptyState());
        saveState(memoryState);
        return memoryState;
      }
      memoryState = normalizeState(JSON.parse(serialized));
      return memoryState;
    } catch (err) {
      console.error('Failed to read LocalStorage:', err);
      memoryState = createEmptyState();
      return memoryState;
    }
  }

  function saveState(nextState) {
    const target = nextState || memoryState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
      memoryState = target;
      return true;
    } catch (err) {
      console.error('LocalStorage save failed:', err);
      if (window.SMS.toast) {
        window.SMS.toast('Storage quota reached! Consider exporting a JSON backup or using smaller photos.', 'error');
      }
      return false;
    }
  }

  function getState() {
    if (!memoryState) return loadState();
    return memoryState;
  }

  function replaceState(newData) {
    memoryState = normalizeState(newData);
    return saveState(memoryState);
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftDateStr(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(val) {
    const state = getState();
    let sym = state.settings.currency || 'Rs. ';
    if (String(sym).trim() === '$') sym = 'Rs. ';
    if (!sym.endsWith(' ')) sym = sym + ' ';
    const num = Number(val) || 0;
    return `${sym}${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function generateStudentId() {
    const state = getState();
    const prefix = (state.settings.studentIdPrefix || 'BFIS').trim().toUpperCase();
    const year = new Date().getFullYear();
    let maxSeq = 0;
    state.students.forEach((s) => {
      const match = String(s.studentId || '').match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxSeq) maxSeq = n;
      }
    });
    let seq = maxSeq + 1;
    let candidate = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
    const existing = new Set(state.students.map((s) => String(s.studentId || '').toLowerCase()));
    while (existing.has(candidate.toLowerCase())) {
      seq++;
      candidate = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
    }
    return candidate;
  }

  function generateRollNumber(classId, section) {
    const state = getState();
    const cls = state.classes.find((c) => c.id === classId);
    const numMatch = cls ? String(cls.name).match(/\d+/) : null;
    const classNum = numMatch ? numMatch[0] : 'C';
    const sec = (section || 'A').trim().toUpperCase();
    const inSec = state.students.filter((s) => s.classId === classId && String(s.section).toUpperCase() === sec);
    let maxRoll = 0;
    inSec.forEach((s) => {
      const m = String(s.rollNumber || '').match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxRoll) maxRoll = n;
      }
    });
    return `${classNum}${sec}-${String(maxRoll + 1).padStart(2, '0')}`;
  }

  function generateTeacherEmpId() {
    const state = getState();
    let maxSeq = 1000;
    state.teachers.forEach((t) => {
      const match = String(t.empId || '').match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxSeq) maxSeq = n;
      }
    });
    let seq = maxSeq + 1;
    const existing = new Set(state.teachers.map((t) => String(t.empId || '').toLowerCase()));
    while (existing.has(`tch-${seq}`)) seq++;
    return `TCH-${seq}`;
  }

  function generateInvoiceNo() {
    const state = getState();
    const year = new Date().getFullYear();
    let maxSeq = 0;
    state.fees.forEach((f) => {
      const match = String(f.invoiceNo || '').match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxSeq) maxSeq = n;
      }
    });
    return `INV-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
  }

  function generateReceiptNo() {
    const state = getState();
    const year = new Date().getFullYear();
    let maxSeq = 0;
    state.fees.forEach((f) => {
      (f.payments || []).forEach((p) => {
        const match = String(p.receiptNo || '').match(/(\d+)$/);
        if (match) {
          const n = parseInt(match[1], 10);
          if (n > maxSeq) maxSeq = n;
        }
      });
    });
    return `RCP-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
  }

  function calculateGrade(percentage) {
    const p = Number(percentage) || 0;
    if (p >= 90) return { grade: 'A+', remark: 'Outstanding', badge: 'badge-success' };
    if (p >= 80) return { grade: 'A', remark: 'Excellent', badge: 'badge-success' };
    if (p >= 70) return { grade: 'B', remark: 'Very Good', badge: 'badge-sky' };
    if (p >= 60) return { grade: 'C', remark: 'Good', badge: 'badge-sky' };
    if (p >= 50) return { grade: 'D', remark: 'Satisfactory', badge: 'badge-warning' };
    if (p >= (getState().settings.passPercentage || 40)) return { grade: 'E', remark: 'Pass', badge: 'badge-warning' };
    return { grade: 'F', remark: 'Needs Improvement', badge: 'badge-danger' };
  }

  function getFeeTotals(fee) {
    const netAmount = Math.max(0, (Number(fee.amount) || 0) - (Number(fee.discount) || 0));
    const paid = (fee.payments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const balance = Math.max(0, netAmount - paid);
    let status = 'Pending';
    if (balance <= 0 && netAmount > 0) status = 'Paid';
    else if (paid > 0 && balance > 0) status = 'Partially Paid';
    else if (netAmount === 0) status = 'Paid';
    return { netAmount, paid, balance, status };
  }

  function fileToCompressedDataURL(file, maxSize = 240, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file (PNG, JPG, WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width;
          let h = img.height;
          if (w > h && w > maxSize) {
            h = Math.round((h * maxSize) / w);
            w = maxSize;
          } else if (h >= w && h > maxSize) {
            w = Math.round((w * maxSize) / h);
            h = maxSize;
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const isPng = file.type === 'image/png';
          resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function exportJsonBackup() {
    const state = getState();
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bright-future-sms-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function downloadCsv(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = String(val === null || val === undefined ? '' : val);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [headers.map(escapeCell).join(',')];
    rows.forEach((r) => lines.push(r.map(escapeCell).join(',')));
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  window.SMS.store = {
    STORAGE_KEY,
    BACKUP_KEY,
    DEFAULT_SETTINGS,
    createEmptyState,
    normalizeState,
    loadState,
    saveState,
    getState,
    replaceState,
    uid,
    todayStr,
    shiftDateStr,
    escHtml,
    formatMoney,
    formatDate,
    generateStudentId,
    generateRollNumber,
    generateTeacherEmpId,
    generateInvoiceNo,
    generateReceiptNo,
    calculateGrade,
    getFeeTotals,
    fileToCompressedDataURL,
    exportJsonBackup,
    downloadCsv
  };
})();
