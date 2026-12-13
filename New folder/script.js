/* ==========================================================================
   Student Management System - Main Application Controller
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  const S = window.SMS.store;
  const UI = window.SMS.ui;

  const MODULE_META = {
    dashboard: { title: 'Dashboard', subtitle: 'School overview & live analytics' },
    students: { title: 'Student Management', subtitle: 'Admissions, profiles, IDs & search' },
    teachers: { title: 'Teacher Management', subtitle: 'Faculty profiles, subjects & classes' },
    classes: { title: 'Classes & Subjects', subtitle: 'Sections, class teachers & curriculum' },
    attendance: { title: 'Attendance', subtitle: 'Daily roll call & monthly attendance reports' },
    fees: { title: 'Fee Management', subtitle: 'Invoices, collections, dues & receipts' },
    exams: { title: 'Examinations & Results', subtitle: 'Exams, subject marks, grades & report cards' },
    timetable: { title: 'Timetable', subtitle: 'Weekly schedules & period management' },
    reports: { title: 'Reports Center', subtitle: 'Printable academic & financial reports' },
    settings: { title: 'Settings & Backup', subtitle: 'Institute profile, session & JSON backup' }
  };

  let activeModule = 'dashboard';

  function syncChrome() {
    const state = S.getState();
    const s = state.settings;

    document.title = `${s.instituteName || 'Bright Future International School'} — Student Management System`;
    const nameEl = document.getElementById('sidebar-institute-name');
    if (nameEl) nameEl.textContent = s.instituteName || 'Bright Future International School';

    const logoEl = document.getElementById('sidebar-logo');
    if (logoEl) logoEl.src = s.logo || 'assets/logo.svg';

    const sesEl = document.getElementById('sidebar-session-label');
    if (sesEl) sesEl.textContent = s.session || '2026-2027';

    const stuBadge = document.getElementById('badge-students');
    if (stuBadge) stuBadge.textContent = state.students.length;

    const tchBadge = document.getElementById('badge-teachers');
    if (tchBadge) tchBadge.textContent = state.teachers.length;

    const dateEl = document.getElementById('topbar-date');
    if (dateEl) {
      dateEl.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  }

  function renderActiveModule() {
    const container = document.getElementById('view-container');
    if (!container) return;

    const meta = MODULE_META[activeModule] || MODULE_META.dashboard;
    const titleEl = document.getElementById('topbar-title');
    const subEl = document.getElementById('topbar-subtitle');
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.subtitle;

    document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.module === activeModule);
    });

    window.SMS.onResizeChart = null;
    const ac = window.SMS.modulesAcademics;
    const ad = window.SMS.modulesAdmin;

    switch (activeModule) {
      case 'dashboard':
        ac.renderDashboard(container);
        break;
      case 'students':
        ac.renderStudents(container);
        break;
      case 'teachers':
        ac.renderTeachers(container);
        break;
      case 'classes':
        ac.renderClasses(container);
        break;
      case 'attendance':
        ac.renderAttendance(container);
        break;
      case 'timetable':
        ac.renderTimetable(container);
        break;
      case 'fees':
        ad.renderFees(container);
        break;
      case 'exams':
        ad.renderExams(container);
        break;
      case 'reports':
        ad.renderReports(container);
        break;
      case 'settings':
        ad.renderSettings(container);
        break;
      default:
        ac.renderDashboard(container);
    }

    window.SMS.hydrateIcons(document);
  }

  function navigate(moduleName) {
    if (!MODULE_META[moduleName]) return;
    activeModule = moduleName;
    const shell = document.getElementById('app');
    shell?.classList.remove('mobile-nav-open');
    renderActiveModule();
    document.getElementById('view-container')?.focus({ preventScroll: true });
  }

  function refreshUI() {
    syncChrome();
    renderActiveModule();
  }

  function initGlobalSearch() {
    const input = document.getElementById('global-search-input');
    const dropdown = document.getElementById('global-search-results');
    if (!input || !dropdown) return;

    function closeDropdown() {
      dropdown.classList.add('hidden');
      dropdown.innerHTML = '';
    }

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        closeDropdown();
        return;
      }
      const state = S.getState();
      const hits = [];

      state.students.forEach((stu) => {
        if (`${stu.name} ${stu.studentId} ${stu.fatherName} ${stu.phone}`.toLowerCase().includes(q)) {
          hits.push({
            type: 'Student',
            title: stu.name,
            meta: `${stu.studentId} • ${stu.phone}`,
            badge: 'badge-sky',
            action: () => window.SMS.modulesAcademics.openStudentProfile(stu.id)
          });
        }
      });

      state.teachers.forEach((t) => {
        if (`${t.name} ${t.empId} ${(t.subjects || []).join(' ')}`.toLowerCase().includes(q)) {
          hits.push({
            type: 'Teacher',
            title: t.name,
            meta: `${t.empId} • ${(t.subjects || []).join(', ')}`,
            badge: 'badge-navy',
            action: () => window.SMS.modulesAcademics.openTeacherProfile(t.id)
          });
        }
      });

      state.fees.forEach((f) => {
        const stu = state.students.find((s) => s.id === f.studentId);
        if (`${f.invoiceNo} ${f.title} ${stu ? stu.name : ''}`.toLowerCase().includes(q)) {
          const t = S.getFeeTotals(f);
          hits.push({
            type: 'Invoice',
            title: `${f.invoiceNo} — ${stu ? stu.name : ''}`,
            meta: `${f.title} • ${t.status} (${S.formatMoney(t.balance)} due)`,
            badge: t.status === 'Paid' ? 'badge-success' : 'badge-warning',
            action: () => navigate('fees')
          });
        }
      });

      const limited = hits.slice(0, 8);
      if (!limited.length) {
        dropdown.innerHTML = '<div class="search-result-item"><span class="search-result-meta">No matching records found.</span></div>';
      } else {
        dropdown.innerHTML = limited
          .map(
            (h, idx) => `
          <div class="search-result-item" data-hit-idx="${idx}" role="option">
            <div>
              <strong style="display:block;color:var(--navy-900);">${S.escHtml(h.title)}</strong>
              <span class="search-result-meta">${S.escHtml(h.meta)}</span>
            </div>
            <span class="badge ${h.badge}">${S.escHtml(h.type)}</span>
          </div>`
          )
          .join('');
        dropdown.querySelectorAll('[data-hit-idx]').forEach((el) => {
          el.addEventListener('click', () => {
            const item = limited[Number(el.dataset.hitIdx)];
            closeDropdown();
            input.value = '';
            if (item && item.action) item.action();
          });
        });
      }
      dropdown.classList.remove('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.global-search-wrap')) closeDropdown();
    });
  }

  function initApp() {
    S.loadState();
    UI.bindGlobalModalEvents();
    window.SMS.hydrateIcons(document);

    // Sidebar Navigation
    document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.module));
    });

    // Sidebar Collapse / Mobile Drawer
    const shell = document.getElementById('app');
    document.getElementById('btn-toggle-sidebar')?.addEventListener('click', () => {
      if (window.innerWidth <= 1024) {
        shell.classList.toggle('mobile-nav-open');
      } else {
        shell.classList.toggle('sidebar-collapsed');
        setTimeout(() => {
          if (typeof window.SMS.onResizeChart === 'function') window.SMS.onResizeChart();
        }, 220);
      }
    });
    document.getElementById('btn-close-sidebar')?.addEventListener('click', () => shell.classList.remove('mobile-nav-open'));
    document.getElementById('sidebar-backdrop')?.addEventListener('click', () => shell.classList.remove('mobile-nav-open'));

    // Topbar New Student & Sidebar Quick Backup
    document.getElementById('btn-topbar-add-student')?.addEventListener('click', () => {
      window.SMS.modulesAcademics.openStudentModal(null);
    });
    document.getElementById('btn-quick-backup')?.addEventListener('click', () => {
      S.exportJsonBackup();
      UI.toast('Exported complete JSON backup.', 'success');
    });

    // Window resize chart redraw
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (typeof window.SMS.onResizeChart === 'function') window.SMS.onResizeChart();
      }, 120);
    });

    initGlobalSearch();
    refreshUI();
  }

  window.SMS.navigate = navigate;
  window.SMS.refreshUI = refreshUI;

  document.addEventListener('DOMContentLoaded', initApp);
})();
