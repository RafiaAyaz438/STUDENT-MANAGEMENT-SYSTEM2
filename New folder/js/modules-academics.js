/* ==========================================================================
   Academic Modules: Dashboard, Students, Teachers, Classes, Attendance, Timetable
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  const S = window.SMS.store;
  const UI = window.SMS.ui;

  const viewState = {
    students: { query: '', className: '', section: '', gender: '', status: '' },
    teachers: { query: '', status: '' },
    attendance: { tab: 'mark', classId: '', section: '', date: S.todayStr(), month: S.todayStr().slice(0, 7), reportClassId: '', query: '', historyQuery: '', historyClassId: '' },
    timetable: { classId: '', section: '' }
  };

  function getClassById(id) {
    return S.getState().classes.find((c) => c.id === id) || null;
  }

  function formatClassLabel(cls, sectionOverride) {
    if (!cls) return 'Unassigned';
    const sec = sectionOverride || (cls.sections && cls.sections[0]) || '';
    return sec ? `${cls.name} – Section ${sec}` : cls.name;
  }

  function getAllClassSectionLabels() {
    const labels = [];
    S.getState().classes.forEach((c) => {
      const secs = c.sections && c.sections.length ? c.sections : ['A'];
      secs.forEach((sec) => {
        labels.push(`${c.name} – Section ${sec}`);
      });
    });
    return [...new Set(labels)];
  }

  function getTeacherById(id) {
    return S.getState().teachers.find((t) => t.id === id) || null;
  }

  function getAttendanceStatsForDate(dateStr) {
    const state = S.getState();
    let present = 0;
    let absent = 0;
    let late = 0;
    Object.keys(state.attendance).forEach((key) => {
      if (!key.startsWith(`${dateStr}__`)) return;
      const dayMap = state.attendance[key] || {};
      Object.values(dayMap).forEach((rec) => {
        if (rec.status === 'present') present++;
        else if (rec.status === 'absent') absent++;
        else if (rec.status === 'late') late++;
      });
    });
    const total = present + absent + late;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, absent, late, total, pct };
  }

  function getStudentAttendanceSummary(studentId) {
    const state = S.getState();
    let present = 0;
    let absent = 0;
    let late = 0;
    Object.values(state.attendance).forEach((map) => {
      const rec = map && map[studentId];
      if (!rec) return;
      if (rec.status === 'present') present++;
      else if (rec.status === 'absent') absent++;
      else if (rec.status === 'late') late++;
    });
    const total = present + absent + late;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, absent, late, total, pct };
  }

  /* ========================================================================
     1. DASHBOARD
     ======================================================================== */
  function renderDashboard(container) {
    const state = S.getState();
    const today = S.todayStr();
    const activeStudents = state.students.filter((s) => s.status === 'Active').length;
    const totalTeachers = state.teachers.filter((t) => t.status === 'Active').length;
    const totalClasses = state.classes.length;
    const todayAtt = getAttendanceStatsForDate(today);

    let totalCollected = 0;
    let totalPending = 0;
    const recentPayments = [];
    state.fees.forEach((f) => {
      const t = S.getFeeTotals(f);
      totalCollected += t.paid;
      totalPending += t.balance;
      const stu = state.students.find((s) => s.id === f.studentId);
      (f.payments || []).forEach((p) => {
        recentPayments.push({ fee: f, stu, pay: p });
      });
    });
    recentPayments.sort((a, b) => String(b.pay.date).localeCompare(String(a.pay.date)));

    const recentStudents = [...state.students]
      .sort((a, b) => String(b.admissionDate || '').localeCompare(String(a.admissionDate || '')))
      .slice(0, 6);

    const classDistribution = state.classes.map((c) => {
      const count = state.students.filter((s) => s.classId === c.id).length;
      const ct = getTeacherById(c.classTeacherId);
      return { cls: c, count, ct };
    });
    const maxClassCount = Math.max(1, ...classDistribution.map((x) => x.count));

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card navy">
          <div>
            <div class="kpi-label">Total Students</div>
            <div class="kpi-value">${state.students.length}</div>
            <div class="kpi-meta">${activeStudents} active enrolled</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('students')}</div>
        </div>

        <div class="kpi-card sky">
          <div>
            <div class="kpi-label">Total Teachers</div>
            <div class="kpi-value">${state.teachers.length}</div>
            <div class="kpi-meta">${totalTeachers} active faculty</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('teachers')}</div>
        </div>

        <div class="kpi-card navy">
          <div>
            <div class="kpi-label">Total Classes</div>
            <div class="kpi-value">${totalClasses}</div>
            <div class="kpi-meta">${state.classes.map((c) => formatClassLabel(c)).slice(0, 2).join(', ')}${totalClasses > 2 ? '…' : ''}</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('classes')}</div>
        </div>

        <div class="kpi-card success">
          <div>
            <div class="kpi-label">Today's Attendance</div>
            <div class="kpi-value">${todayAtt.pct}%</div>
            <div class="kpi-meta">${todayAtt.present} Present &bull; ${todayAtt.late} Late &bull; ${todayAtt.absent} Absent</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('attendance')}</div>
        </div>

        <div class="kpi-card success">
          <div>
            <div class="kpi-label">Fees Collected</div>
            <div class="kpi-value">${S.escHtml(S.formatMoney(totalCollected))}</div>
            <div class="kpi-meta">Across ${recentPayments.length} recorded payments</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('wallet')}</div>
        </div>

        <div class="kpi-card ${totalPending > 0 ? 'warning' : 'sky'}">
          <div>
            <div class="kpi-label">Pending Fees</div>
            <div class="kpi-value">${S.escHtml(S.formatMoney(totalPending))}</div>
            <div class="kpi-meta">${state.fees.filter((f) => S.getFeeTotals(f).balance > 0).length} invoices with dues</div>
          </div>
          <div class="kpi-icon-box">${window.SMS.icon('fees')}</div>
        </div>
      </div>

      <div class="dashboard-charts-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">7-Day Attendance Overview</h3>
              <p class="card-subtitle">Daily breakdown of Present, Late, and Absent students</p>
            </div>
            <button class="btn btn-outline btn-xs" id="dash-go-attendance" type="button">Mark Today</button>
          </div>
          <div class="card-body">
            <div class="chart-canvas-wrap">
              <canvas id="chart-weekly-attendance"></canvas>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Today's Attendance Split</h3>
              <p class="card-subtitle">${S.escHtml(S.formatDate(today))} (${todayAtt.total} marked)</p>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-canvas-wrap">
              <canvas id="chart-today-doughnut"></canvas>
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-bottom-grid" style="margin-bottom:22px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Student Admissions</h3>
              <p class="card-subtitle">Latest enrolled students at ${S.escHtml(state.settings.instituteName)}</p>
            </div>
            <button class="btn btn-outline btn-xs" id="dash-view-all-students" type="button">View All (${state.students.length})</button>
          </div>
          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table light-head">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>ID / Roll</th>
                    <th>Class</th>
                    <th>Admitted</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    recentStudents.length
                      ? recentStudents
                          .map((stu) => {
                            const cls = getClassById(stu.classId);
                            return `
                              <tr>
                                <td>
                                  <div class="avatar-cell">
                                    <img class="avatar-thumb" src="${S.escHtml(stu.photo || 'assets/avatar-student.svg')}" alt="" />
                                    <div>
                                      <span class="cell-primary">${S.escHtml(stu.name)}</span>
                                      <span class="cell-sub">${S.escHtml(stu.fatherName)}</span>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <span class="badge badge-sky">${S.escHtml(stu.studentId)}</span>
                                  <span class="cell-sub">Roll: ${S.escHtml(stu.rollNumber || '—')}</span>
                                </td>
                                <td>${S.escHtml(cls ? cls.name : '—')} (${S.escHtml(stu.section)})</td>
                                <td>${S.escHtml(S.formatDate(stu.admissionDate))}</td>
                                <td>
                                  <button class="btn btn-outline btn-xs dash-stu-view" data-id="${stu.id}" type="button">Profile</button>
                                </td>
                              </tr>
                            `;
                          })
                          .join('')
                      : '<tr><td colspan="5" style="text-align:center;padding:24px;color:#64748b;">No students enrolled yet.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Class-wise Student Distribution</h3>
                <p class="card-subtitle">Live enrollment across ${totalClasses} classes</p>
              </div>
              <button class="btn btn-outline btn-xs" id="dash-view-classes" type="button">Classes</button>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
              ${
                classDistribution.length
                  ? classDistribution
                      .map((item) => {
                        const pctBar = Math.round((item.count / maxClassCount) * 100);
                        return `
                          <div>
                            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                              <strong>${S.escHtml(formatClassLabel(item.cls))}</strong>
                              <span style="color:var(--text-secondary);">${item.count} Students &bull; ${S.escHtml(item.cls.room || 'TBA')}</span>
                            </div>
                            <div style="height:8px;background:var(--sky-100);border-radius:999px;overflow:hidden;">
                              <div style="height:100%;width:${pctBar}%;background:linear-gradient(90deg, var(--navy-800), var(--sky-500));border-radius:999px;"></div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
                  : '<p style="margin:0;color:var(--text-muted);">No classes configured.</p>'
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Quick Actions</h3>
                <p class="card-subtitle">Jump directly to daily workflows</p>
              </div>
            </div>
            <div class="card-body">
              <div class="quick-actions-grid">
                <button class="quick-action-tile" id="qa-add-student" type="button">
                  <span class="tile-icon">${window.SMS.icon('students')}</span>
                  <strong>Add New Student</strong>
                  <span>Register admission &amp; ID</span>
                </button>
                <button class="quick-action-tile" id="qa-mark-attendance" type="button">
                  <span class="tile-icon">${window.SMS.icon('attendance')}</span>
                  <strong>Mark Attendance</strong>
                  <span>Daily class roll call</span>
                </button>
                <button class="quick-action-tile" id="qa-collect-fee" type="button">
                  <span class="tile-icon">${window.SMS.icon('fees')}</span>
                  <strong>Manage Fees</strong>
                  <span>Collect &amp; print receipts</span>
                </button>
                <button class="quick-action-tile" id="qa-exams" type="button">
                  <span class="tile-icon">${window.SMS.icon('exams')}</span>
                  <strong>Exams &amp; Marks</strong>
                  <span>Scores &amp; result cards</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-bottom-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Fee Payments</h3>
              <p class="card-subtitle">Latest fee receipts in Pakistani Rupees</p>
            </div>
            <button class="btn btn-outline btn-xs" id="dash-view-fees" type="button">Fee Ledger</button>
          </div>
          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table light-head">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Student</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th style="text-align:right;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    recentPayments.length
                      ? recentPayments
                          .slice(0, 5)
                          .map(
                            ({ stu, pay }) => `
                          <tr>
                            <td><span class="badge badge-sky">${S.escHtml(pay.receiptNo)}</span></td>
                            <td>
                              <span class="cell-primary">${S.escHtml(stu ? stu.name : 'Unknown')}</span>
                              <span class="cell-sub">${S.escHtml(stu ? stu.studentId : '')}</span>
                            </td>
                            <td>${S.escHtml(pay.method)}</td>
                            <td>${S.escHtml(S.formatDate(pay.date))}</td>
                            <td style="text-align:right;color:var(--success);font-weight:700;">${S.escHtml(S.formatMoney(pay.amount))}</td>
                          </tr>`
                          )
                          .join('')
                      : '<tr><td colspan="5" style="text-align:center;padding:20px;color:#64748b;">No payments recorded yet.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Teacher Overview (${state.teachers.length})</h3>
              <p class="card-subtitle">Faculty members &amp; subjects</p>
            </div>
            <button class="btn btn-outline btn-xs" id="dash-view-teachers" type="button">View All</button>
          </div>
          <div class="card-body no-pad">
            <div class="table-responsive" style="max-height:270px;overflow-y:auto;">
              <table class="data-table light-head">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Subject</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    state.teachers.length
                      ? state.teachers
                          .map((t) => {
                            const subs = (t.subjects && t.subjects.length ? t.subjects : ['Not Specified']).join(', ');
                            return `
                              <tr>
                                <td>
                                  <span class="cell-primary">${S.escHtml(t.name)}</span>
                                  <span class="cell-sub">${S.escHtml(t.empId)}</span>
                                </td>
                                <td><span class="badge ${subs === 'Not Specified' ? 'badge-muted' : 'badge-sky'}">${S.escHtml(subs)}</span></td>
                                <td><span class="badge ${t.status === 'Active' ? 'badge-success' : 'badge-warning'}">${S.escHtml(t.status)}</span></td>
                              </tr>
                            `;
                          })
                          .join('')
                      : '<tr><td colspan="3" style="text-align:center;padding:20px;">No teachers added.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    const labels = [];
    const presentData = [];
    const lateData = [];
    const absentData = [];
    for (let i = -6; i <= 0; i++) {
      const dStr = S.shiftDateStr(i);
      const parts = dStr.split('-');
      const dObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      labels.push(dObj.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }));
      const st = getAttendanceStatsForDate(dStr);
      presentData.push(st.present);
      lateData.push(st.late);
      absentData.push(st.absent);
    }

    const barCanvas = document.getElementById('chart-weekly-attendance');
    const donutCanvas = document.getElementById('chart-today-doughnut');
    const drawAllCharts = () => {
      if (!document.body.contains(barCanvas)) return;
      window.SMS.charts.renderBarChart(barCanvas, {
        labels,
        datasets: [
          { label: 'Present', color: '#059669', data: presentData },
          { label: 'Late', color: '#d97706', data: lateData },
          { label: 'Absent', color: '#dc2626', data: absentData }
        ]
      });
      window.SMS.charts.renderDoughnutChart(donutCanvas, {
        centerTitle: 'Attended',
        centerValue: `${todayAtt.pct}%`,
        items: [
          { label: 'Present', value: todayAtt.present, color: '#059669' },
          { label: 'Late', value: todayAtt.late, color: '#d97706' },
          { label: 'Absent', value: todayAtt.absent, color: '#dc2626' }
        ]
      });
    };

    requestAnimationFrame(drawAllCharts);
    window.SMS.onResizeChart = drawAllCharts;

    document.getElementById('dash-go-attendance')?.addEventListener('click', () => window.SMS.navigate('attendance'));
    document.getElementById('dash-view-all-students')?.addEventListener('click', () => window.SMS.navigate('students'));
    document.getElementById('dash-view-classes')?.addEventListener('click', () => window.SMS.navigate('classes'));
    document.getElementById('dash-view-fees')?.addEventListener('click', () => window.SMS.navigate('fees'));
    document.getElementById('dash-view-teachers')?.addEventListener('click', () => window.SMS.navigate('teachers'));
    document.getElementById('qa-add-student')?.addEventListener('click', () => openStudentModal(null));
    document.getElementById('qa-mark-attendance')?.addEventListener('click', () => window.SMS.navigate('attendance'));
    document.getElementById('qa-collect-fee')?.addEventListener('click', () => window.SMS.navigate('fees'));
    document.getElementById('qa-exams')?.addEventListener('click', () => window.SMS.navigate('exams'));
    container.querySelectorAll('.dash-stu-view').forEach((btn) => {
      btn.addEventListener('click', () => openStudentProfile(btn.dataset.id));
    });
  }

  /* ========================================================================
     2. STUDENT MANAGEMENT
     ======================================================================== */
  function openStudentModal(studentId) {
    const state = S.getState();
    const existing = studentId ? state.students.find((s) => s.id === studentId) : null;
    if (!state.classes.length) {
      UI.toast('Please create at least one Class in Class Management before adding students.', 'warning');
      window.SMS.navigate('classes');
      return;
    }

    const defaultClassId = existing ? existing.classId : state.classes[0].id;
    const selectedClass = getClassById(defaultClassId) || state.classes[0];
    const defaultSection = existing ? existing.section : (selectedClass.sections[0] || 'A');
    const defaultRoll = existing ? (existing.rollNumber || S.generateRollNumber(defaultClassId, defaultSection)) : S.generateRollNumber(defaultClassId, defaultSection);
    let currentPhoto = existing ? existing.photo || '' : '';

    const classOptions = state.classes
      .map((c) => `<option value="${c.id}" ${c.id === defaultClassId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`)
      .join('');

    const sectionOptions = (selectedClass.sections || ['A'])
      .map((sec) => `<option value="${S.escHtml(sec)}" ${sec === defaultSection ? 'selected' : ''}>Section ${S.escHtml(sec)}</option>`)
      .join('');

    const bodyHtml = `
      <form id="student-form" novalidate>
        <div class="form-group full-span" style="margin-bottom:14px;">
          <label class="form-label">Student Photo</label>
          <div class="photo-upload-box">
            <img id="stu-photo-preview" class="photo-preview" src="${S.escHtml(currentPhoto || 'assets/avatar-student.svg')}" alt="Preview" />
            <div class="photo-upload-actions">
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                <span class="btn-icon" data-icon="upload"></span> Upload Photo
                <input id="stu-photo-input" type="file" accept="image/*" class="hidden" />
              </label>
              <button id="stu-photo-clear" type="button" class="btn btn-ghost btn-sm">Remove</button>
              <span class="form-help" style="width:100%;">JPG or PNG, automatically optimized for offline storage.</span>
            </div>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Student ID <span class="req">*</span></label>
            <div style="display:flex; gap:6px;">
              <input class="form-control" name="studentId" value="${S.escHtml(existing ? existing.studentId : S.generateStudentId())}" required />
              <button id="btn-regen-stuid" type="button" class="btn btn-outline btn-sm" title="Generate New ID">Auto</button>
            </div>
            <span class="form-error" data-err="studentId"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Roll Number <span class="req">*</span></label>
            <input class="form-control" name="rollNumber" placeholder="e.g. 9A-01" value="${S.escHtml(defaultRoll)}" required />
            <span class="form-error" data-err="rollNumber"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Student Full Name <span class="req">*</span></label>
            <input class="form-control" name="name" placeholder="e.g. Rafia" value="${S.escHtml(existing ? existing.name : '')}" required />
            <span class="form-error" data-err="name"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Father's Name <span class="req">*</span></label>
            <input class="form-control" name="fatherName" placeholder="e.g. Abdul Rasheed" value="${S.escHtml(existing ? existing.fatherName : '')}" required />
            <span class="form-error" data-err="fatherName"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Phone Number <span class="req">*</span></label>
            <input class="form-control" name="phone" placeholder="+92-300-0001001" value="${S.escHtml(existing ? existing.phone : '')}" required />
            <span class="form-error" data-err="phone"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-control" name="email" placeholder="student@demo.brightfuture.edu.pk" value="${S.escHtml(existing ? existing.email : '')}" />
            <span class="form-error" data-err="email"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Gender <span class="req">*</span></label>
            <select class="form-control" name="gender" required>
              <option value="Female" ${existing?.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Male" ${!existing || existing.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Other" ${existing?.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
            <span class="form-error" data-err="gender"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Date of Birth <span class="req">*</span></label>
            <input type="date" class="form-control" name="dob" value="${S.escHtml(existing ? existing.dob : '')}" required />
            <span class="form-error" data-err="dob"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Class <span class="req">*</span></label>
            <select class="form-control" name="classId" id="stu-form-class">${classOptions}</select>
            <span class="form-error" data-err="classId"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Section <span class="req">*</span></label>
            <select class="form-control" name="section" id="stu-form-section">${sectionOptions}</select>
            <span class="form-error" data-err="section"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Admission Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="admissionDate" value="${S.escHtml(existing ? existing.admissionDate : S.todayStr())}" required />
            <span class="form-error" data-err="admissionDate"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Student Status</label>
            <select class="form-control" name="status">
              <option value="Active" ${!existing || existing.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Inactive" ${existing?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
              <option value="Graduated" ${existing?.status === 'Graduated' ? 'selected' : ''}>Graduated</option>
            </select>
          </div>

          <div class="form-group full-span">
            <label class="form-label">Residential Address <span class="req">*</span></label>
            <input class="form-control" name="address" placeholder="House, Sector, City" value="${S.escHtml(existing ? existing.address : '')}" required />
            <span class="form-error" data-err="address"></span>
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-outline" id="stu-cancel-btn">Cancel</button>
      <button type="button" class="btn btn-primary" id="stu-save-btn">${existing ? 'Update Student' : 'Save Student'}</button>
    `;

    UI.openModal({
      title: existing ? `Edit Student — ${existing.name}` : 'Add New Student',
      subtitle: existing ? `Student ID: ${existing.studentId} | Roll: ${existing.rollNumber || '—'}` : `Enroll student at ${state.settings.instituteName}`,
      bodyHtml,
      footerHtml,
      size: 'lg',
      onMount: (dialog) => {
        const form = dialog.querySelector('#student-form');
        const classSel = dialog.querySelector('#stu-form-class');
        const secSel = dialog.querySelector('#stu-form-section');
        const photoInput = dialog.querySelector('#stu-photo-input');
        const photoPreview = dialog.querySelector('#stu-photo-preview');

        classSel.addEventListener('change', () => {
          const cls = getClassById(classSel.value);
          const secs = cls && cls.sections.length ? cls.sections : ['A'];
          secSel.innerHTML = secs.map((s) => `<option value="${S.escHtml(s)}">Section ${S.escHtml(s)}</option>`).join('');
          if (!existing) {
            form.rollNumber.value = S.generateRollNumber(classSel.value, secSel.value);
          }
        });

        secSel.addEventListener('change', () => {
          if (!existing) {
            form.rollNumber.value = S.generateRollNumber(classSel.value, secSel.value);
          }
        });

        dialog.querySelector('#btn-regen-stuid').addEventListener('click', () => {
          form.studentId.value = S.generateStudentId();
        });

        photoInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            currentPhoto = await S.fileToCompressedDataURL(file, 220, 0.8);
            photoPreview.src = currentPhoto;
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });

        dialog.querySelector('#stu-photo-clear').addEventListener('click', () => {
          currentPhoto = '';
          photoInput.value = '';
          photoPreview.src = 'assets/avatar-student.svg';
        });

        dialog.querySelector('#stu-cancel-btn').addEventListener('click', UI.closeModal);
        dialog.querySelector('#stu-save-btn').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const data = {
            studentId: form.studentId.value.trim(),
            rollNumber: form.rollNumber.value.trim(),
            name: form.name.value.trim(),
            fatherName: form.fatherName.value.trim(),
            phone: form.phone.value.trim(),
            email: form.email.value.trim(),
            gender: form.gender.value,
            dob: form.dob.value,
            classId: form.classId.value,
            section: form.section.value,
            admissionDate: form.admissionDate.value,
            status: form.status.value,
            address: form.address.value.trim()
          };

          let valid = true;
          if (!data.studentId) {
            UI.setFieldError(form, 'studentId', 'Student ID is required.');
            valid = false;
          } else {
            const dup = state.students.find((s) => s.studentId.toLowerCase() === data.studentId.toLowerCase() && s.id !== (existing ? existing.id : ''));
            if (dup) {
              UI.setFieldError(form, 'studentId', 'This Student ID is already assigned.');
              valid = false;
            }
          }
          if (!data.rollNumber) { UI.setFieldError(form, 'rollNumber', 'Roll number is required.'); valid = false; }
          if (!data.name) { UI.setFieldError(form, 'name', 'Student name is required.'); valid = false; }
          if (!data.fatherName) { UI.setFieldError(form, 'fatherName', "Father's name is required."); valid = false; }
          if (!data.phone || !UI.isValidPhone(data.phone)) { UI.setFieldError(form, 'phone', 'Enter a valid phone number.'); valid = false; }
          if (data.email && !UI.isValidEmail(data.email)) { UI.setFieldError(form, 'email', 'Enter a valid email address.'); valid = false; }
          if (!data.dob) { UI.setFieldError(form, 'dob', 'Date of birth is required.'); valid = false; }
          if (!data.admissionDate) { UI.setFieldError(form, 'admissionDate', 'Admission date is required.'); valid = false; }
          if (!data.address) { UI.setFieldError(form, 'address', 'Address is required.'); valid = false; }

          if (!valid) return;

          if (existing) {
            Object.assign(existing, data, { photo: currentPhoto });
            S.saveState();
            UI.toast(`Updated student ${existing.name}.`, 'success');
          } else {
            state.students.push({
              id: S.uid('stu'),
              ...data,
              photo: currentPhoto
            });
            S.saveState();
            UI.toast(`Enrolled ${data.name} (${data.studentId}).`, 'success');
          }
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function openStudentProfile(studentId) {
    const state = S.getState();
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return;
    const cls = getClassById(stu.classId);
    const att = getStudentAttendanceSummary(stu.id);
    const stuFees = state.fees.filter((f) => f.studentId === stu.id);
    let totalDue = 0;
    let totalPaid = 0;
    stuFees.forEach((f) => {
      const t = S.getFeeTotals(f);
      totalPaid += t.paid;
      totalDue += t.balance;
    });

    const stuExams = state.exams.filter((ex) => ex.classId === stu.classId && ex.marks && ex.marks[stu.id]);

    const bodyHtml = `
      <div class="profile-hero">
        <img class="profile-hero-photo" src="${S.escHtml(stu.photo || 'assets/avatar-student.svg')}" alt="${S.escHtml(stu.name)}" />
        <div style="flex:1;">
          <h3>${S.escHtml(stu.name)}</h3>
          <p>${S.escHtml(stu.studentId)} &bull; Roll No: ${S.escHtml(stu.rollNumber || '—')} &bull; ${S.escHtml(cls ? cls.name : 'Unassigned')} (Section ${S.escHtml(stu.section)})</p>
          <p style="margin-top:2px;font-size:11.5px;opacity:0.85;">${S.escHtml(state.settings.instituteName)}</p>
          <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
            <span class="badge ${stu.status === 'Active' ? 'badge-success' : 'badge-warning'}">${S.escHtml(stu.status)}</span>
            <span class="badge badge-sky">Attendance: ${att.pct}% (${att.total} days)</span>
            <span class="badge ${totalDue > 0 ? 'badge-warning' : 'badge-success'}">Fee Balance: ${S.escHtml(S.formatMoney(totalDue))}</span>
          </div>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-box"><label>Student ID</label><span>${S.escHtml(stu.studentId)}</span></div>
        <div class="info-box"><label>Roll Number</label><span>${S.escHtml(stu.rollNumber || '—')}</span></div>
        <div class="info-box"><label>Father's Name</label><span>${S.escHtml(stu.fatherName)}</span></div>
        <div class="info-box"><label>Gender</label><span>${S.escHtml(stu.gender)}</span></div>
        <div class="info-box"><label>Date of Birth</label><span>${S.escHtml(S.formatDate(stu.dob))}</span></div>
        <div class="info-box"><label>Admission Date</label><span>${S.escHtml(S.formatDate(stu.admissionDate))}</span></div>
        <div class="info-box"><label>Phone</label><span>${S.escHtml(stu.phone)}</span></div>
        <div class="info-box"><label>Email</label><span>${S.escHtml(stu.email || '—')}</span></div>
        <div class="info-box" style="grid-column: 1 / -1;"><label>Address</label><span>${S.escHtml(stu.address)}</span></div>
      </div>

      <div class="form-grid" style="margin-top:12px;">
        <div class="card">
          <div class="card-header"><h4 class="card-title">Fee Summary (${stuFees.length} invoices)</h4></div>
          <div class="card-body">
            <p style="margin:0 0 6px;">Total Paid: <strong style="color:var(--success);">${S.escHtml(S.formatMoney(totalPaid))}</strong></p>
            <p style="margin:0;">Pending Balance: <strong style="color:${totalDue > 0 ? 'var(--danger)' : 'var(--success)'};">${S.escHtml(S.formatMoney(totalDue))}</strong></p>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h4 class="card-title">Academic Exams (${stuExams.length})</h4></div>
          <div class="card-body">
            ${
              stuExams.length
                ? stuExams
                    .map((ex) => {
                      const subjects = cls ? cls.subjects || [] : [];
                      let maxT = 0;
                      let obtT = 0;
                      subjects.forEach((sub) => {
                        maxT += Number(sub.maxMarks) || 100;
                        obtT += Number(ex.marks[stu.id]?.[sub.id]) || 0;
                      });
                      const pct = maxT > 0 ? ((obtT / maxT) * 100).toFixed(1) : '0.0';
                      const g = S.calculateGrade(pct);
                      return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <span>${S.escHtml(ex.name)}</span>
                        <span class="badge ${g.badge}">${pct}% (${g.grade})</span>
                      </div>`;
                    })
                    .join('')
                : '<p style="margin:0;color:var(--text-muted);">No exam marks recorded yet.</p>'
            }
          </div>
        </div>
      </div>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-outline" id="prof-edit-btn">Edit Student</button>
      <button type="button" class="btn btn-primary" id="prof-close-btn">Close</button>
    `;

    UI.openModal({
      title: 'Student Profile',
      subtitle: `${state.settings.instituteName} — Student Record`,
      bodyHtml,
      footerHtml,
      size: 'lg',
      onMount: (dialog) => {
        dialog.querySelector('#prof-close-btn').addEventListener('click', UI.closeModal);
        dialog.querySelector('#prof-edit-btn').addEventListener('click', () => {
          UI.closeModal();
          openStudentModal(stu.id);
        });
      }
    });
  }

  function renderStudents(container) {
    const state = S.getState();
    const f = viewState.students;

    const uniqueClassNames = [...new Set(state.classes.map((c) => c.name))];
    const allSections = [...new Set(state.classes.flatMap((c) => c.sections || []))].sort();

    const filtered = state.students.filter((s) => {
      const cls = getClassById(s.classId);
      if (f.className && (!cls || cls.name !== f.className)) return false;
      if (f.section && s.section !== f.section) return false;
      if (f.gender && s.gender !== f.gender) return false;
      if (f.status && s.status !== f.status) return false;
      if (f.query) {
        const q = f.query.toLowerCase();
        const hay = `${s.name} ${s.studentId} ${s.rollNumber || ''} ${s.fatherName} ${s.phone} ${s.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Student Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — ${filtered.length} of ${state.students.length} students</p>
        </div>
        <div class="module-actions">
          <button id="btn-export-students-csv" class="btn btn-outline" type="button">
            <span class="btn-icon" data-icon="download"></span> Export CSV
          </button>
          <button id="btn-add-student" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="plus"></span> Add Student
          </button>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="filter-search">
            <span class="search-icon" data-icon="search"></span>
            <input id="stu-search" type="search" placeholder="Search by name, ID, roll no, father's name, phone..." value="${S.escHtml(f.query)}" />
          </div>
          <select id="stu-filter-class" class="filter-select">
            <option value="">All Classes</option>
            ${uniqueClassNames.map((cn) => `<option value="${S.escHtml(cn)}" ${f.className === cn ? 'selected' : ''}>${S.escHtml(cn)}</option>`).join('')}
          </select>
          <select id="stu-filter-section" class="filter-select">
            <option value="">All Sections</option>
            ${allSections.map((sec) => `<option value="${S.escHtml(sec)}" ${f.section === sec ? 'selected' : ''}>Section ${S.escHtml(sec)}</option>`).join('')}
          </select>
          <select id="stu-filter-gender" class="filter-select">
            <option value="">All Genders</option>
            <option value="Female" ${f.gender === 'Female' ? 'selected' : ''}>Female</option>
            <option value="Male" ${f.gender === 'Male' ? 'selected' : ''}>Male</option>
            <option value="Other" ${f.gender === 'Other' ? 'selected' : ''}>Other</option>
          </select>
          <select id="stu-filter-status" class="filter-select">
            <option value="">All Status</option>
            <option value="Active" ${f.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${f.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
            <option value="Graduated" ${f.status === 'Graduated' ? 'selected' : ''}>Graduated</option>
          </select>
          <button id="stu-clear-filters" class="btn btn-ghost btn-sm" type="button">Reset</button>
        </div>

        <div class="card-body no-pad">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Roll No</th>
                  <th>Student &amp; Father's Name</th>
                  <th>Class / Section</th>
                  <th>Gender</th>
                  <th>Contact</th>
                  <th>Admission Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filtered.length
                    ? filtered
                        .map((s) => {
                          const cls = getClassById(s.classId);
                          return `
                            <tr>
                              <td><span class="badge badge-navy">${S.escHtml(s.studentId)}</span></td>
                              <td><span class="badge badge-muted">${S.escHtml(s.rollNumber || '—')}</span></td>
                              <td>
                                <div class="avatar-cell">
                                  <img class="avatar-thumb" src="${S.escHtml(s.photo || 'assets/avatar-student.svg')}" alt="" />
                                  <div>
                                    <span class="cell-primary">${S.escHtml(s.name)}</span>
                                    <span class="cell-sub">Father: ${S.escHtml(s.fatherName)}</span>
                                  </div>
                                </div>
                              </td>
                              <td><strong>${S.escHtml(cls ? cls.name : 'Unassigned')}</strong> <span class="badge badge-sky">Sec ${S.escHtml(s.section)}</span></td>
                              <td>${S.escHtml(s.gender)}</td>
                              <td>
                                <span class="cell-primary" style="font-weight:500;">${S.escHtml(s.phone)}</span>
                                <span class="cell-sub">${S.escHtml(s.email || 'No email')}</span>
                              </td>
                              <td>${S.escHtml(S.formatDate(s.admissionDate))}</td>
                              <td><span class="badge ${s.status === 'Active' ? 'badge-success' : s.status === 'Graduated' ? 'badge-sky' : 'badge-warning'}">${S.escHtml(s.status)}</span></td>
                              <td>
                                <div class="row-actions">
                                  <button class="btn btn-outline btn-xs stu-view-btn" data-id="${s.id}" type="button" title="View Student Details">${window.SMS.icon('eye')}</button>
                                  <button class="btn btn-outline btn-xs stu-edit-btn" data-id="${s.id}" type="button" title="Edit Student">${window.SMS.icon('edit')}</button>
                                  <button class="btn btn-danger btn-xs stu-del-btn" data-id="${s.id}" type="button" title="Delete Student">${window.SMS.icon('trash')}</button>
                                </div>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')
                    : `<tr><td colspan="9"><div class="empty-state"><h3>No matching students</h3><p>Try adjusting your search or filters, or add a new student.</p></div></td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-add-student')?.addEventListener('click', () => openStudentModal(null));
    document.getElementById('btn-export-students-csv')?.addEventListener('click', () => {
      const headers = ['Student ID', 'Roll Number', 'Name', "Father's Name", 'Class', 'Section', 'Gender', 'DOB', 'Phone', 'Email', 'Admission Date', 'Status', 'Address'];
      const rows = filtered.map((s) => {
        const cls = getClassById(s.classId);
        return [s.studentId, s.rollNumber || '', s.name, s.fatherName, cls ? cls.name : '', s.section, s.gender, s.dob, s.phone, s.email, s.admissionDate, s.status, s.address];
      });
      S.downloadCsv(`bright-future-students-${S.todayStr()}.csv`, headers, rows);
      UI.toast('Exported students list as CSV.', 'success');
    });

    const searchInput = document.getElementById('stu-search');
    searchInput?.addEventListener('input', (e) => {
      viewState.students.query = e.target.value;
      renderStudents(container);
      const restored = document.getElementById('stu-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('stu-filter-class')?.addEventListener('change', (e) => {
      viewState.students.className = e.target.value;
      renderStudents(container);
    });
    document.getElementById('stu-filter-section')?.addEventListener('change', (e) => {
      viewState.students.section = e.target.value;
      renderStudents(container);
    });
    document.getElementById('stu-filter-gender')?.addEventListener('change', (e) => {
      viewState.students.gender = e.target.value;
      renderStudents(container);
    });
    document.getElementById('stu-filter-status')?.addEventListener('change', (e) => {
      viewState.students.status = e.target.value;
      renderStudents(container);
    });
    document.getElementById('stu-clear-filters')?.addEventListener('click', () => {
      viewState.students = { query: '', className: '', section: '', gender: '', status: '' };
      renderStudents(container);
    });

    container.querySelectorAll('.stu-view-btn').forEach((b) => b.addEventListener('click', () => openStudentProfile(b.dataset.id)));
    container.querySelectorAll('.stu-edit-btn').forEach((b) => b.addEventListener('click', () => openStudentModal(b.dataset.id)));
    container.querySelectorAll('.stu-del-btn').forEach((b) =>
      b.addEventListener('click', async () => {
        const stu = state.students.find((x) => x.id === b.dataset.id);
        if (!stu) return;
        const ok = await UI.confirmDialog({
          title: 'Delete Student Record',
          message: `Are you sure you want to delete ${stu.name} (${stu.studentId})? This will also remove their fee invoices.`,
          confirmText: 'Delete Student'
        });
        if (!ok) return;
        state.students = state.students.filter((x) => x.id !== stu.id);
        state.fees = state.fees.filter((fe) => fe.studentId !== stu.id);
        S.saveState();
        UI.toast(`Deleted student ${stu.name}.`, 'success');
        window.SMS.refreshUI();
      })
    );
    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     3. TEACHER MANAGEMENT
     ======================================================================== */
  function openTeacherModal(teacherId) {
    const state = S.getState();
    const existing = teacherId ? state.teachers.find((t) => t.id === teacherId) : null;
    let currentPhoto = existing ? existing.photo || '' : '';

    const assignedSet = new Set(existing ? existing.assignedClasses || [] : []);
    const classLabels = getAllClassSectionLabels();
    const classCheckboxes = classLabels.length
      ? classLabels
          .map(
            (lbl) => `
          <label class="chip-check">
            <input type="checkbox" name="assignedClasses" value="${S.escHtml(lbl)}" ${assignedSet.has(lbl) ? 'checked' : ''} />
            <span>${S.escHtml(lbl)}</span>
          </label>`
          )
          .join('')
      : '<span class="form-help">No classes created yet.</span>';

    const existingSubjectsText = existing
      ? (existing.subjects || []).join(', ')
      : '';

    const bodyHtml = `
      <form id="teacher-form" novalidate>
        <div class="form-group full-span" style="margin-bottom:14px;">
          <label class="form-label">Teacher Photo</label>
          <div class="photo-upload-box">
            <img id="tch-photo-preview" class="photo-preview" src="${S.escHtml(currentPhoto || 'assets/avatar-teacher.svg')}" alt="Preview" />
            <div class="photo-upload-actions">
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                <span class="btn-icon" data-icon="upload"></span> Upload Photo
                <input id="tch-photo-input" type="file" accept="image/*" class="hidden" />
              </label>
              <button id="tch-photo-clear" type="button" class="btn btn-ghost btn-sm">Remove</button>
            </div>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Teacher ID <span class="req">*</span></label>
            <input class="form-control" name="empId" value="${S.escHtml(existing ? existing.empId : S.generateTeacherEmpId())}" required />
            <span class="form-error" data-err="empId"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Teacher Name <span class="req">*</span></label>
            <input class="form-control" name="name" placeholder="e.g. Sir Abdullah" value="${S.escHtml(existing ? existing.name : '')}" required />
            <span class="form-error" data-err="name"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Designation <span class="req">*</span></label>
            <input class="form-control" name="designation" placeholder="e.g. Mathematics & Physics Teacher" value="${S.escHtml(existing ? existing.designation : 'Faculty Member')}" required />
            <span class="form-error" data-err="designation"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Qualification <span class="req">*</span></label>
            <input class="form-control" name="qualification" placeholder="e.g. M.Sc. Mathematics" value="${S.escHtml(existing ? existing.qualification : '')}" required />
            <span class="form-error" data-err="qualification"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Phone <span class="req">*</span></label>
            <input class="form-control" name="phone" placeholder="+92-300-0002001" value="${S.escHtml(existing ? existing.phone : '')}" required />
            <span class="form-error" data-err="phone"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Email <span class="req">*</span></label>
            <input type="email" class="form-control" name="email" placeholder="teacher@demo.brightfuture.edu.pk" value="${S.escHtml(existing ? existing.email : '')}" required />
            <span class="form-error" data-err="email"></span>
          </div>

          <div class="form-group">
            <label class="form-label">Gender</label>
            <select class="form-control" name="gender">
              <option value="Female" ${existing?.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Male" ${!existing || existing.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Other" ${existing?.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Joining Date</label>
            <input type="date" class="form-control" name="joiningDate" value="${S.escHtml(existing ? existing.joiningDate : S.todayStr())}" />
          </div>

          <div class="form-group">
            <label class="form-label">Monthly Salary (${S.escHtml(state.settings.currency)})</label>
            <input type="number" min="0" class="form-control" name="salary" value="${S.escHtml(existing ? existing.salary : 45000)}" />
          </div>

          <div class="form-group">
            <label class="form-label">Employment Status</label>
            <select class="form-control" name="status">
              <option value="Active" ${!existing || existing.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="On Leave" ${existing?.status === 'On Leave' ? 'selected' : ''}>On Leave</option>
              <option value="Inactive" ${existing?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>

          <div class="form-group full-span">
            <label class="form-label">Subjects (comma-separated, leave blank for "Not Specified")</label>
            <input class="form-control" name="subjects" placeholder="e.g. Computer, Mathematics (or Not Specified)" value="${S.escHtml(existingSubjectsText)}" />
            <span class="form-error" data-err="subjects"></span>
          </div>

          <div class="form-group full-span">
            <label class="form-label">Assigned Classes</label>
            <div class="chip-group">${classCheckboxes}</div>
          </div>

          <div class="form-group full-span">
            <label class="form-label">Address</label>
            <input class="form-control" name="address" value="${S.escHtml(existing ? existing.address : '')}" />
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-outline" id="tch-cancel-btn">Cancel</button>
      <button type="button" class="btn btn-primary" id="tch-save-btn">${existing ? 'Update Teacher' : 'Save Teacher'}</button>
    `;

    UI.openModal({
      title: existing ? `Edit Teacher — ${existing.name}` : 'Add New Teacher',
      subtitle: `${state.settings.instituteName} — Faculty Profile, Subjects & Class Assignment`,
      bodyHtml,
      footerHtml,
      size: 'lg',
      onMount: (dialog) => {
        const form = dialog.querySelector('#teacher-form');
        const photoInput = dialog.querySelector('#tch-photo-input');
        const photoPreview = dialog.querySelector('#tch-photo-preview');

        photoInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            currentPhoto = await S.fileToCompressedDataURL(file, 220, 0.8);
            photoPreview.src = currentPhoto;
          } catch (err) {
            UI.toast(err.message, 'error');
          }
        });

        dialog.querySelector('#tch-photo-clear').addEventListener('click', () => {
          currentPhoto = '';
          photoInput.value = '';
          photoPreview.src = 'assets/avatar-teacher.svg';
        });

        dialog.querySelector('#tch-cancel-btn').addEventListener('click', UI.closeModal);
        dialog.querySelector('#tch-save-btn').addEventListener('click', () => {
          UI.clearFormErrors(form);
          let subjectsList = form.subjects.value
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
          if (!subjectsList.length) subjectsList = ['Not Specified'];

          const assignedList = Array.from(form.querySelectorAll('input[name="assignedClasses"]:checked')).map((el) => el.value);

          const data = {
            empId: form.empId.value.trim(),
            name: form.name.value.trim(),
            designation: form.designation.value.trim(),
            qualification: form.qualification.value.trim(),
            phone: form.phone.value.trim(),
            email: form.email.value.trim(),
            gender: form.gender.value,
            joiningDate: form.joiningDate.value,
            salary: Number(form.salary.value) || 0,
            status: form.status.value,
            subjects: subjectsList,
            assignedClasses: assignedList,
            address: form.address.value.trim()
          };

          let valid = true;
          if (!data.empId) {
            UI.setFieldError(form, 'empId', 'Teacher ID is required.');
            valid = false;
          } else {
            const dup = state.teachers.find((t) => t.empId.toLowerCase() === data.empId.toLowerCase() && t.id !== (existing ? existing.id : ''));
            if (dup) {
              UI.setFieldError(form, 'empId', 'This Teacher ID is already assigned.');
              valid = false;
            }
          }
          if (!data.name) { UI.setFieldError(form, 'name', 'Teacher name is required.'); valid = false; }
          if (!data.designation) { UI.setFieldError(form, 'designation', 'Designation is required.'); valid = false; }
          if (!data.qualification) { UI.setFieldError(form, 'qualification', 'Qualification is required.'); valid = false; }
          if (!data.phone || !UI.isValidPhone(data.phone)) { UI.setFieldError(form, 'phone', 'Valid phone required.'); valid = false; }
          if (!data.email || !UI.isValidEmail(data.email)) { UI.setFieldError(form, 'email', 'Valid email required.'); valid = false; }
          if (!valid) return;

          if (existing) {
            Object.assign(existing, data, { photo: currentPhoto });
            S.saveState();
            UI.toast(`Updated teacher ${existing.name}.`, 'success');
          } else {
            state.teachers.push({ id: S.uid('tch'), ...data, photo: currentPhoto });
            S.saveState();
            UI.toast(`Added teacher ${data.name}.`, 'success');
          }
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function openTeacherProfile(teacherId) {
    const state = S.getState();
    const tch = state.teachers.find((t) => t.id === teacherId);
    if (!tch) return;
    const classTeacherOf = state.classes.filter((c) => c.classTeacherId === tch.id).map((c) => formatClassLabel(c));
    const subjectsList = tch.subjects && tch.subjects.length ? tch.subjects : ['Not Specified'];

    const bodyHtml = `
      <div class="profile-hero">
        <img class="profile-hero-photo" src="${S.escHtml(tch.photo || 'assets/avatar-teacher.svg')}" alt="" />
        <div>
          <h3>${S.escHtml(tch.name)}</h3>
          <p>${S.escHtml(tch.empId)} &bull; ${S.escHtml(tch.designation)} (${S.escHtml(tch.qualification)})</p>
          <p style="margin-top:2px;font-size:11.5px;opacity:0.85;">${S.escHtml(state.settings.instituteName)}</p>
          <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
            <span class="badge badge-success">${S.escHtml(tch.status)}</span>
            ${classTeacherOf.length ? `<span class="badge badge-sky">Class Teacher: ${S.escHtml(classTeacherOf.join(', '))}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-box"><label>Teacher ID</label><span>${S.escHtml(tch.empId)}</span></div>
        <div class="info-box"><label>Employment Status</label><span>${S.escHtml(tch.status)}</span></div>
        <div class="info-box"><label>Phone</label><span>${S.escHtml(tch.phone)}</span></div>
        <div class="info-box"><label>Email</label><span>${S.escHtml(tch.email)}</span></div>
        <div class="info-box"><label>Joining Date</label><span>${S.escHtml(S.formatDate(tch.joiningDate))}</span></div>
        <div class="info-box"><label>Monthly Salary</label><span>${S.escHtml(S.formatMoney(tch.salary))}</span></div>
        <div class="info-box" style="grid-column:1/-1;"><label>Subjects</label>
          <div class="chip-group" style="margin-top:4px;">${subjectsList.map((s) => `<span class="badge ${s === 'Not Specified' ? 'badge-muted' : 'badge-navy'}">${S.escHtml(s)}</span>`).join('')}</div>
        </div>
        <div class="info-box" style="grid-column:1/-1;"><label>Assigned Classes</label>
          <div class="chip-group" style="margin-top:4px;">${(tch.assignedClasses || []).map((c) => `<span class="badge badge-sky">${S.escHtml(c)}</span>`).join('') || '<span class="cell-sub">None assigned</span>'}</div>
        </div>
        <div class="info-box" style="grid-column:1/-1;"><label>Address</label><span>${S.escHtml(tch.address || '—')}</span></div>
      </div>
    `;

    UI.openModal({
      title: 'Teacher Details',
      subtitle: `${state.settings.instituteName} — Faculty Profile`,
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="tprof-edit">Edit / Assign Subjects &amp; Classes</button><button type="button" class="btn btn-primary" id="tprof-close">Close</button>`,
      size: 'md',
      onMount: (dialog) => {
        dialog.querySelector('#tprof-close').addEventListener('click', UI.closeModal);
        dialog.querySelector('#tprof-edit').addEventListener('click', () => {
          UI.closeModal();
          openTeacherModal(tch.id);
        });
      }
    });
  }

  function renderTeachers(container) {
    const state = S.getState();
    const f = viewState.teachers;

    const filtered = state.teachers.filter((t) => {
      if (f.status && t.status !== f.status) return false;
      if (f.query) {
        const q = f.query.toLowerCase();
        const hay = `${t.name} ${t.empId} ${t.designation} ${t.qualification} ${(t.subjects || []).join(' ')} ${(t.assignedClasses || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Teacher Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — ${filtered.length} of ${state.teachers.length} faculty members</p>
        </div>
        <div class="module-actions">
          <button id="btn-add-teacher" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="plus"></span> Add Teacher
          </button>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="filter-search">
            <span class="search-icon" data-icon="search"></span>
            <input id="tch-search" type="search" placeholder="Search by teacher name, ID, subject, assigned class..." value="${S.escHtml(f.query)}" />
          </div>
          <select id="tch-filter-status" class="filter-select">
            <option value="">All Status</option>
            <option value="Active" ${f.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="On Leave" ${f.status === 'On Leave' ? 'selected' : ''}>On Leave</option>
            <option value="Inactive" ${f.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>

        <div class="card-body no-pad">
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Teacher ID</th>
                  <th>Faculty Member</th>
                  <th>Subject</th>
                  <th>Qualification</th>
                  <th>Assigned Classes</th>
                  <th>Contact</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filtered.length
                    ? filtered
                        .map((t) => {
                          const subs = t.subjects && t.subjects.length ? t.subjects : ['Not Specified'];
                          return `
                        <tr>
                          <td><span class="badge badge-navy">${S.escHtml(t.empId)}</span></td>
                          <td>
                            <div class="avatar-cell">
                              <img class="avatar-thumb" src="${S.escHtml(t.photo || 'assets/avatar-teacher.svg')}" alt="" />
                              <div>
                                <span class="cell-primary">${S.escHtml(t.name)}</span>
                                <span class="cell-sub">${S.escHtml(t.designation)}</span>
                              </div>
                            </div>
                          </td>
                          <td>${subs.map((sub) => `<span class="badge ${sub === 'Not Specified' ? 'badge-muted' : 'badge-sky'}" style="margin:2px;">${S.escHtml(sub)}</span>`).join('')}</td>
                          <td>${S.escHtml(t.qualification)}</td>
                          <td>${(t.assignedClasses || []).map((c) => `<span class="badge badge-navy" style="margin:2px;">${S.escHtml(c)}</span>`).join('') || '<span class="cell-sub">None</span>'}</td>
                          <td>
                            <span class="cell-primary" style="font-weight:500;">${S.escHtml(t.phone)}</span>
                            <span class="cell-sub">${S.escHtml(t.email)}</span>
                          </td>
                          <td>${S.escHtml(S.formatDate(t.joiningDate))}</td>
                          <td><span class="badge ${t.status === 'Active' ? 'badge-success' : 'badge-warning'}">${S.escHtml(t.status)}</span></td>
                          <td>
                            <div class="row-actions">
                              <button class="btn btn-outline btn-xs tch-view-btn" data-id="${t.id}" type="button" title="View Teacher Details">${window.SMS.icon('eye')}</button>
                              <button class="btn btn-outline btn-xs tch-edit-btn" data-id="${t.id}" type="button" title="Edit / Assign Subjects & Classes">${window.SMS.icon('edit')}</button>
                              <button class="btn btn-danger btn-xs tch-del-btn" data-id="${t.id}" type="button" title="Delete Teacher">${window.SMS.icon('trash')}</button>
                            </div>
                          </td>
                        </tr>`;
                        })
                        .join('')
                    : '<tr><td colspan="9"><div class="empty-state"><h3>No teachers found</h3><p>Add faculty members to assign classes and timetables.</p></div></td></tr>'
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-add-teacher')?.addEventListener('click', () => openTeacherModal(null));
    document.getElementById('tch-search')?.addEventListener('input', (e) => {
      viewState.teachers.query = e.target.value;
      renderTeachers(container);
      const r = document.getElementById('tch-search');
      if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
    });
    document.getElementById('tch-filter-status')?.addEventListener('change', (e) => {
      viewState.teachers.status = e.target.value;
      renderTeachers(container);
    });

    container.querySelectorAll('.tch-view-btn').forEach((b) => b.addEventListener('click', () => openTeacherProfile(b.dataset.id)));
    container.querySelectorAll('.tch-edit-btn').forEach((b) => b.addEventListener('click', () => openTeacherModal(b.dataset.id)));
    container.querySelectorAll('.tch-del-btn').forEach((b) =>
      b.addEventListener('click', async () => {
        const tch = state.teachers.find((x) => x.id === b.dataset.id);
        if (!tch) return;
        const ok = await UI.confirmDialog({
          title: 'Delete Teacher',
          message: `Remove ${tch.name} (${tch.empId}) from faculty records?`,
          confirmText: 'Delete Teacher'
        });
        if (!ok) return;
        state.teachers = state.teachers.filter((x) => x.id !== tch.id);
        state.classes.forEach((c) => {
          if (c.classTeacherId === tch.id) c.classTeacherId = '';
          (c.subjects || []).forEach((s) => {
            if (s.teacherId === tch.id) s.teacherId = '';
          });
        });
        S.saveState();
        UI.toast(`Deleted teacher ${tch.name}.`, 'success');
        window.SMS.refreshUI();
      })
    );
    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     4. CLASS & SUBJECT MANAGEMENT
     ======================================================================== */
  function openClassModal(classId) {
    const state = S.getState();
    const existing = classId ? state.classes.find((c) => c.id === classId) : null;
    const teacherOpts = `<option value="">-- Select Class Teacher --</option>${state.teachers
      .map((t) => `<option value="${t.id}" ${existing?.classTeacherId === t.id ? 'selected' : ''}>${S.escHtml(t.name)} (${S.escHtml((t.subjects || ['Not Specified']).join(', '))})</option>`)
      .join('')}`;

    const bodyHtml = `
      <form id="class-form" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Class Name <span class="req">*</span></label>
            <input class="form-control" name="name" placeholder="e.g. Class 11" value="${S.escHtml(existing ? existing.name : '')}" required />
            <span class="form-error" data-err="name"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Section(s) (comma-separated) <span class="req">*</span></label>
            <input class="form-control" name="sections" placeholder="e.g. A" value="${S.escHtml(existing ? (existing.sections || []).join(', ') : 'A')}" required />
            <span class="form-error" data-err="sections"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Assign Class Teacher</label>
            <select class="form-control" name="classTeacherId">${teacherOpts}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Room Number</label>
            <input class="form-control" name="room" placeholder="e.g. Room 101" value="${S.escHtml(existing ? existing.room || '' : '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Academic Session</label>
            <input class="form-control" name="session" value="${S.escHtml(existing?.session || state.settings.session)}" />
          </div>
        </div>
      </form>
    `;

    UI.openModal({
      title: existing ? `Edit Class — ${formatClassLabel(existing)}` : 'Create New Class',
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="cls-cancel">Cancel</button><button type="button" class="btn btn-primary" id="cls-save">${existing ? 'Update Class' : 'Create Class'}</button>`,
      size: 'md',
      onMount: (dialog) => {
        const form = dialog.querySelector('#class-form');
        dialog.querySelector('#cls-cancel').addEventListener('click', UI.closeModal);
        dialog.querySelector('#cls-save').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const name = form.name.value.trim();
          const sections = [...new Set(form.sections.value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))];
          let valid = true;
          if (!name) { UI.setFieldError(form, 'name', 'Class name is required.'); valid = false; }
          if (!sections.length) { UI.setFieldError(form, 'sections', 'Enter at least one section (e.g. A).'); valid = false; }
          if (!valid) return;

          if (existing) {
            existing.name = name;
            existing.sections = sections;
            existing.classTeacherId = form.classTeacherId.value;
            existing.room = form.room.value.trim();
            existing.session = form.session.value.trim() || state.settings.session;
            S.saveState();
            UI.toast(`Updated class ${formatClassLabel(existing)}.`, 'success');
          } else {
            state.classes.push({
              id: S.uid('cls'),
              name,
              sections,
              classTeacherId: form.classTeacherId.value,
              room: form.room.value.trim(),
              session: form.session.value.trim() || state.settings.session,
              subjects: []
            });
            S.saveState();
            UI.toast(`Created class ${name}.`, 'success');
          }
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function openViewClassModal(classId) {
    const state = S.getState();
    const cls = getClassById(classId);
    if (!cls) return;
    const ct = getTeacherById(cls.classTeacherId);
    const studentsInClass = state.students.filter((s) => s.classId === cls.id);

    const bodyHtml = `
      <div class="info-grid">
        <div class="info-box"><label>Class &amp; Section</label><span>${S.escHtml(formatClassLabel(cls))}</span></div>
        <div class="info-box"><label>Class Teacher</label><span>${S.escHtml(ct ? ct.name : 'Not Assigned')}</span></div>
        <div class="info-box"><label>Room Number</label><span>${S.escHtml(cls.room || 'TBA')}</span></div>
        <div class="info-box"><label>Academic Session</label><span>${S.escHtml(cls.session || state.settings.session)}</span></div>
        <div class="info-box"><label>Total Students</label><span>${studentsInClass.length} Students</span></div>
        <div class="info-box"><label>Subjects Configured</label><span>${(cls.subjects || []).length} Subjects</span></div>
      </div>

      <h4 style="margin:12px 0 8px;color:var(--navy-900);">Subject Teachers</h4>
      <div class="table-responsive" style="margin-bottom:16px;">
        <table class="data-table light-head">
          <thead><tr><th>Subject</th><th>Code</th><th>Subject Teacher</th><th>Max / Pass</th></tr></thead>
          <tbody>
            ${
              (cls.subjects || []).length
                ? cls.subjects
                    .map((sub) => {
                      const st = getTeacherById(sub.teacherId);
                      return `<tr><td><strong>${S.escHtml(sub.name)}</strong></td><td>${S.escHtml(sub.code || '—')}</td><td>${S.escHtml(st ? st.name : 'Unassigned')}</td><td>${sub.maxMarks} / ${sub.passMarks}</td></tr>`;
                    })
                    .join('')
                : '<tr><td colspan="4" style="text-align:center;">No subjects assigned yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>

      <h4 style="margin:12px 0 8px;color:var(--navy-900);">Students in ${S.escHtml(formatClassLabel(cls))} (${studentsInClass.length})</h4>
      <div class="table-responsive" style="max-height:240px;overflow-y:auto;">
        <table class="data-table light-head">
          <thead><tr><th>Roll No</th><th>Student ID</th><th>Student Name</th><th>Father's Name</th><th>Gender</th><th>Status</th></tr></thead>
          <tbody>
            ${
              studentsInClass.length
                ? studentsInClass
                    .map(
                      (s) => `
                    <tr>
                      <td><strong>${S.escHtml(s.rollNumber || '—')}</strong></td>
                      <td><span class="badge badge-navy">${S.escHtml(s.studentId)}</span></td>
                      <td><strong>${S.escHtml(s.name)}</strong></td>
                      <td>${S.escHtml(s.fatherName)}</td>
                      <td>${S.escHtml(s.gender)}</td>
                      <td><span class="badge ${s.status === 'Active' ? 'badge-success' : 'badge-warning'}">${S.escHtml(s.status)}</span></td>
                    </tr>`
                    )
                    .join('')
                : '<tr><td colspan="6" style="text-align:center;">No students enrolled in this class.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;

    UI.openModal({
      title: `Class Details — ${formatClassLabel(cls)}`,
      subtitle: `${state.settings.instituteName} • ${studentsInClass.length} Students`,
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="vcls-edit">Edit / Assign Teacher</button><button type="button" class="btn btn-primary" id="vcls-close">Close</button>`,
      size: 'lg',
      onMount: (dialog) => {
        dialog.querySelector('#vcls-close').addEventListener('click', UI.closeModal);
        dialog.querySelector('#vcls-edit').addEventListener('click', () => {
          UI.closeModal();
          openClassModal(cls.id);
        });
      }
    });
  }

  function openManageSubjectsModal(classId) {
    const state = S.getState();
    const cls = state.classes.find((c) => c.id === classId);
    if (!cls) return;

    function renderModalBody() {
      const teacherOpts = `<option value="">-- Optional Teacher --</option>${state.teachers
        .map((t) => `<option value="${t.id}">${S.escHtml(t.name)} (${S.escHtml((t.subjects || ['Not Specified']).join(', '))})</option>`)
        .join('')}`;

      return `
        <form id="add-subject-form" style="background:var(--bg-subtle);padding:14px;border-radius:10px;border:1px solid var(--border-color);margin-bottom:16px;" novalidate>
          <div style="font-weight:700;color:var(--navy-900);margin-bottom:10px;">Add New Subject to ${S.escHtml(formatClassLabel(cls))}</div>
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Subject Name <span class="req">*</span></label>
              <input class="form-control" name="name" placeholder="e.g. Biology" required />
              <span class="form-error" data-err="name"></span>
            </div>
            <div class="form-group">
              <label class="form-label">Subject Code</label>
              <input class="form-control" name="code" placeholder="e.g. BIO-901" />
            </div>
            <div class="form-group">
              <label class="form-label">Subject Teacher</label>
              <select class="form-control" name="teacherId">${teacherOpts}</select>
            </div>
            <div class="form-group">
              <label class="form-label">Max Marks</label>
              <input type="number" min="10" max="500" class="form-control" name="maxMarks" value="100" />
            </div>
            <div class="form-group">
              <label class="form-label">Pass Marks</label>
              <input type="number" min="1" max="500" class="form-control" name="passMarks" value="40" />
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <button type="submit" class="btn btn-primary" style="margin-top:20px;">Add Subject</button>
            </div>
          </div>
        </form>

        <div class="table-responsive">
          <table class="data-table light-head">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Code</th>
                <th>Max / Pass</th>
                <th>Assigned Teacher</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                (cls.subjects || []).length
                  ? cls.subjects
                      .map((sub) => {
                        const tch = getTeacherById(sub.teacherId);
                        return `
                          <tr>
                            <td><strong>${S.escHtml(sub.name)}</strong></td>
                            <td><span class="badge badge-sky">${S.escHtml(sub.code || '—')}</span></td>
                            <td>${sub.maxMarks} / ${sub.passMarks}</td>
                            <td>${S.escHtml(tch ? tch.name : 'Unassigned')}</td>
                            <td>
                              <button class="btn btn-danger btn-xs del-sub-btn" data-sub="${sub.id}" type="button">Remove</button>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : '<tr><td colspan="5" style="text-align:center;padding:18px;color:var(--text-muted);">No subjects added yet.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      `;
    }

    function mount(dialog) {
      const form = dialog.querySelector('#add-subject-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        UI.clearFormErrors(form);
        const name = form.name.value.trim();
        if (!name) {
          UI.setFieldError(form, 'name', 'Subject name is required.');
          return;
        }
        const maxMarks = Math.max(10, Number(form.maxMarks.value) || 100);
        const passMarks = Math.min(maxMarks, Math.max(1, Number(form.passMarks.value) || 40));
        cls.subjects.push({
          id: S.uid('sub'),
          name,
          code: form.code.value.trim() || `${name.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
          maxMarks,
          passMarks,
          teacherId: form.teacherId.value
        });
        S.saveState();
        UI.toast(`Added subject ${name} to ${formatClassLabel(cls)}.`, 'success');
        dialog.querySelector('#modal-body').innerHTML = renderModalBody();
        mount(dialog);
        window.SMS.refreshUI();
      });

      dialog.querySelectorAll('.del-sub-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          cls.subjects = cls.subjects.filter((s) => s.id !== btn.dataset.sub);
          S.saveState();
          UI.toast('Subject removed.', 'info');
          dialog.querySelector('#modal-body').innerHTML = renderModalBody();
          mount(dialog);
          window.SMS.refreshUI();
        });
      });

      dialog.querySelector('#sub-done-btn')?.addEventListener('click', UI.closeModal);
    }

    UI.openModal({
      title: `Manage Subjects — ${formatClassLabel(cls)}`,
      subtitle: 'Configure curriculum subjects, marks weightage & subject teachers',
      bodyHtml: renderModalBody(),
      footerHtml: `<button type="button" class="btn btn-primary" id="sub-done-btn">Done</button>`,
      size: 'lg',
      onMount: mount
    });
  }

  function renderClasses(container) {
    const state = S.getState();

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Class &amp; Subject Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — ${state.classes.length} classes &amp; sections</p>
        </div>
        <div class="module-actions">
          <button id="btn-add-class" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="plus"></span> Add Class
          </button>
        </div>
      </div>

      ${
        state.classes.length
          ? `<div class="classes-grid">
              ${state.classes
                .map((cls) => {
                  const ct = getTeacherById(cls.classTeacherId);
                  const stuCount = state.students.filter((s) => s.classId === cls.id).length;
                  return `
                    <div class="class-card">
                      <div class="class-card-top">
                        <div>
                          <h3>${S.escHtml(formatClassLabel(cls))}</h3>
                          <p>${S.escHtml(cls.room || 'Room TBA')} &bull; Session ${S.escHtml(cls.session || state.settings.session)}</p>
                        </div>
                        <span class="badge badge-sky">${stuCount} Students</span>
                      </div>
                      <div class="class-card-body">
                        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                          <span style="color:var(--text-muted);">Class Teacher:</span>
                          <strong>${S.escHtml(ct ? ct.name : 'Not Assigned')}</strong>
                        </div>
                        <div>
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <strong style="font-size:12.5px;color:var(--navy-900);">Subject Teachers (${(cls.subjects || []).length})</strong>
                            <button class="btn btn-outline btn-xs cls-subjects-btn" data-id="${cls.id}" type="button">+ Manage Subjects</button>
                          </div>
                          <div class="subject-mini-list">
                            ${
                              (cls.subjects || []).length
                                ? cls.subjects
                                    .slice(0, 5)
                                    .map((sub) => {
                                      const st = getTeacherById(sub.teacherId);
                                      return `<div class="subject-mini-row">
                                        <span><strong>${S.escHtml(sub.name)}</strong> <span style="color:var(--text-muted);">(${S.escHtml(sub.code || '')})</span></span>
                                        <span style="color:var(--text-secondary);font-size:11.5px;">${S.escHtml(st ? st.name : 'No teacher')}</span>
                                      </div>`;
                                    })
                                    .join('') +
                                  (cls.subjects.length > 5 ? `<div class="cell-sub" style="text-align:center;">+${cls.subjects.length - 5} more subjects</div>` : '')
                                : '<div class="cell-sub">No subjects configured yet.</div>'
                            }
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;margin-top:auto;padding-top:8px;border-top:1px solid var(--border-color);flex-wrap:wrap;">
                          <button class="btn btn-primary btn-xs cls-view-btn" data-id="${cls.id}" style="flex:1;" type="button">View Students (${stuCount})</button>
                          <button class="btn btn-outline btn-xs cls-edit-btn" data-id="${cls.id}" type="button">Edit / Assign</button>
                          <button class="btn btn-danger btn-xs cls-del-btn" data-id="${cls.id}" type="button">Delete</button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : `<div class="card"><div class="empty-state"><h3>No classes configured</h3><p>Create your first class and sections to start enrolling students.</p></div></div>`
      }
    `;

    document.getElementById('btn-add-class')?.addEventListener('click', () => openClassModal(null));
    container.querySelectorAll('.cls-view-btn').forEach((b) => b.addEventListener('click', () => openViewClassModal(b.dataset.id)));
    container.querySelectorAll('.cls-edit-btn').forEach((b) => b.addEventListener('click', () => openClassModal(b.dataset.id)));
    container.querySelectorAll('.cls-subjects-btn').forEach((b) => b.addEventListener('click', () => openManageSubjectsModal(b.dataset.id)));
    container.querySelectorAll('.cls-del-btn').forEach((b) =>
      b.addEventListener('click', async () => {
        const cls = state.classes.find((x) => x.id === b.dataset.id);
        if (!cls) return;
        const stuCount = state.students.filter((s) => s.classId === cls.id).length;
        const ok = await UI.confirmDialog({
          title: 'Delete Class',
          message: `Delete ${formatClassLabel(cls)}? ${stuCount > 0 ? `Warning: ${stuCount} student(s) are currently assigned to this class.` : ''}`,
          confirmText: 'Delete Class'
        });
        if (!ok) return;
        state.classes = state.classes.filter((x) => x.id !== cls.id);
        S.saveState();
        UI.toast(`Deleted class ${formatClassLabel(cls)}.`, 'success');
        window.SMS.refreshUI();
      })
    );
    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     5. ATTENDANCE MODULE
     ======================================================================== */
  function renderAttendance(container) {
    const state = S.getState();
    const att = viewState.attendance;
    if (!att.classId && state.classes.length) {
      att.classId = state.classes[0].id;
      att.section = state.classes[0].sections[0] || 'A';
    }
    const cls = getClassById(att.classId);
    if (cls && (!att.section || !cls.sections.includes(att.section))) {
      att.section = cls.sections[0] || 'A';
    }

    const tabsHtml = `
      <div class="tabs-bar">
        <button class="tab-btn ${att.tab === 'mark' ? 'active' : ''}" data-tab="mark" type="button">Mark / Edit Attendance</button>
        <button class="tab-btn ${att.tab === 'history' ? 'active' : ''}" data-tab="history" type="button">Attendance History</button>
        <button class="tab-btn ${att.tab === 'daily' ? 'active' : ''}" data-tab="daily" type="button">Daily Report</button>
        <button class="tab-btn ${att.tab === 'monthly' ? 'active' : ''}" data-tab="monthly" type="button">Monthly Report &amp; %</button>
      </div>
    `;

    let bodyContent = '';

    if (att.tab === 'mark') {
      const studentsInClass = state.students.filter((s) => {
        if (s.classId !== att.classId || s.section !== att.section || s.status !== 'Active') return false;
        if (att.query) {
          const q = att.query.toLowerCase();
          return `${s.name} ${s.studentId} ${s.rollNumber || ''}`.toLowerCase().includes(q);
        }
        return true;
      });
      const key = `${att.date}__${att.classId}__${att.section}`;
      const existingMap = state.attendance[key] || {};

      let pCnt = 0, aCnt = 0, lCnt = 0;
      studentsInClass.forEach((stu) => {
        const st = (existingMap[stu.id] && existingMap[stu.id].status) || 'present';
        if (st === 'present') pCnt++;
        else if (st === 'absent') aCnt++;
        else if (st === 'late') lCnt++;
      });
      const markPct = studentsInClass.length ? Math.round(((pCnt + lCnt) / studentsInClass.length) * 100) : 0;

      bodyContent = `
        <div class="card">
          <div class="filter-bar">
            <div class="filter-search" style="min-width:190px;">
              <span class="search-icon" data-icon="search"></span>
              <input id="att-stu-search" type="search" placeholder="Search student name, ID, roll..." value="${S.escHtml(att.query)}" />
            </div>
            <select id="att-class" class="filter-select">
              ${state.classes.map((c) => `<option value="${c.id}" ${c.id === att.classId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
            <select id="att-section" class="filter-select">
              ${(cls ? cls.sections : ['A']).map((sec) => `<option value="${S.escHtml(sec)}" ${sec === att.section ? 'selected' : ''}>Section ${S.escHtml(sec)}</option>`).join('')}
            </select>
            <input id="att-date" type="date" class="filter-input" value="${S.escHtml(att.date)}" />
            <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;">
              <button id="att-all-present" class="btn btn-outline btn-sm" type="button">All Present</button>
              <button id="att-all-absent" class="btn btn-outline btn-sm" type="button">All Absent</button>
              <button id="att-save-btn" class="btn btn-primary btn-sm" type="button">Save Attendance</button>
            </div>
          </div>

          <div style="padding:10px 18px;background:var(--sky-50);border-bottom:1px solid var(--border-color);display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <strong style="font-size:12.5px;color:var(--navy-900);">${S.escHtml(formatClassLabel(cls, att.section))} &bull; ${S.escHtml(S.formatDate(att.date))}:</strong>
            <span class="badge badge-success" id="att-live-p">Present: ${pCnt}</span>
            <span class="badge badge-danger" id="att-live-a">Absent: ${aCnt}</span>
            <span class="badge badge-warning" id="att-live-l">Late: ${lCnt}</span>
            <span class="badge badge-navy" id="att-live-pct">Attendance: ${markPct}%</span>
          </div>

          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Attendance Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody id="att-mark-tbody">
                  ${
                    studentsInClass.length
                      ? studentsInClass
                          .map((stu) => {
                            const rec = existingMap[stu.id] || { status: 'present', note: '' };
                            return `
                              <tr data-stu-id="${stu.id}">
                                <td><span class="badge badge-muted">${S.escHtml(stu.rollNumber || '—')}</span></td>
                                <td><span class="badge badge-navy">${S.escHtml(stu.studentId)}</span></td>
                                <td>
                                  <div class="avatar-cell">
                                    <img class="avatar-thumb" src="${S.escHtml(stu.photo || 'assets/avatar-student.svg')}" alt="" />
                                    <div>
                                      <span class="cell-primary">${S.escHtml(stu.name)}</span>
                                      <span class="cell-sub">${S.escHtml(stu.fatherName)}</span>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div class="att-toggle-group">
                                    <button type="button" class="att-pill present ${rec.status === 'present' ? 'active' : ''}" data-status="present">Present</button>
                                    <button type="button" class="att-pill absent ${rec.status === 'absent' ? 'active' : ''}" data-status="absent">Absent</button>
                                    <button type="button" class="att-pill late ${rec.status === 'late' ? 'active' : ''}" data-status="late">Late</button>
                                  </div>
                                </td>
                                <td>
                                  <input type="text" class="form-control att-note-input" placeholder="Optional note..." value="${S.escHtml(rec.note || '')}" />
                                </td>
                              </tr>
                            `;
                          })
                          .join('')
                      : '<tr><td colspan="5"><div class="empty-state"><h3>No matching students</h3><p>Adjust search or choose another class/section.</p></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else if (att.tab === 'history') {
      const historyRows = [];
      Object.keys(state.attendance)
        .sort((a, b) => b.localeCompare(a))
        .forEach((key) => {
          const [dateStr, cId, sec] = key.split('__');
          if (att.historyClassId && cId !== att.historyClassId) return;
          const cObj = getClassById(cId);
          const dayMap = state.attendance[key] || {};
          Object.keys(dayMap).forEach((stuId) => {
            const stu = state.students.find((s) => s.id === stuId);
            if (!stu) return;
            if (att.historyQuery) {
              const q = att.historyQuery.toLowerCase();
              const hay = `${stu.name} ${stu.studentId} ${stu.rollNumber || ''} ${dateStr}`.toLowerCase();
              if (!hay.includes(q)) return;
            }
            historyRows.push({ dateStr, stu, className: cObj ? cObj.name : '—', section: sec, ...dayMap[stuId] });
          });
        });

      const hPresent = historyRows.filter((r) => r.status === 'present').length;
      const hLate = historyRows.filter((r) => r.status === 'late').length;
      const hAbsent = historyRows.filter((r) => r.status === 'absent').length;
      const hPct = historyRows.length ? Math.round(((hPresent + hLate) / historyRows.length) * 100) : 0;

      bodyContent = `
        <div class="card">
          <div class="filter-bar">
            <div class="filter-search">
              <span class="search-icon" data-icon="search"></span>
              <input id="att-hist-search" type="search" placeholder="Search student name, ID, roll no, or YYYY-MM-DD..." value="${S.escHtml(att.historyQuery)}" />
            </div>
            <select id="att-hist-class" class="filter-select">
              <option value="">All Classes</option>
              ${state.classes.map((c) => `<option value="${c.id}" ${c.id === att.historyClassId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
            <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-success">Present: ${hPresent}</span>
              <span class="badge badge-warning">Late: ${hLate}</span>
              <span class="badge badge-danger">Absent: ${hAbsent}</span>
              <span class="badge badge-navy">Overall: ${hPct}%</span>
            </div>
          </div>

          <div class="card-body no-pad">
            <div class="table-responsive" style="max-height:520px;overflow-y:auto;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Roll No</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Class / Section</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    historyRows.length
                      ? historyRows
                          .slice(0, 150)
                          .map(
                            (r) => `
                          <tr>
                            <td>${S.escHtml(S.formatDate(r.dateStr))}</td>
                            <td><span class="badge badge-muted">${S.escHtml(r.stu.rollNumber || '—')}</span></td>
                            <td><span class="badge badge-navy">${S.escHtml(r.stu.studentId)}</span></td>
                            <td><strong>${S.escHtml(r.stu.name)}</strong></td>
                            <td>${S.escHtml(r.className)} (Sec ${S.escHtml(r.section)})</td>
                            <td><span class="badge ${r.status === 'present' ? 'badge-success' : r.status === 'late' ? 'badge-warning' : 'badge-danger'}">${r.status.toUpperCase()}</span></td>
                            <td>${S.escHtml(r.note || '—')}</td>
                          </tr>`
                          )
                          .join('')
                      : '<tr><td colspan="7"><div class="empty-state"><h3>No matching attendance history</h3></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else if (att.tab === 'daily') {
      const rows = [];
      Object.keys(state.attendance).forEach((key) => {
        if (!key.startsWith(`${att.date}__`)) return;
        const [, cId, sec] = key.split('__');
        if (att.reportClassId && cId !== att.reportClassId) return;
        const cObj = getClassById(cId);
        const dayMap = state.attendance[key] || {};
        Object.keys(dayMap).forEach((stuId) => {
          const stu = state.students.find((s) => s.id === stuId);
          if (!stu) return;
          if (att.query) {
            const q = att.query.toLowerCase();
            if (!`${stu.name} ${stu.studentId} ${stu.rollNumber || ''}`.toLowerCase().includes(q)) return;
          }
          rows.push({ stu, className: cObj ? cObj.name : '—', section: sec, ...dayMap[stuId] });
        });
      });

      const pCount = rows.filter((r) => r.status === 'present').length;
      const lCount = rows.filter((r) => r.status === 'late').length;
      const aCount = rows.filter((r) => r.status === 'absent').length;
      const pct = rows.length ? Math.round(((pCount + lCount) / rows.length) * 100) : 0;

      bodyContent = `
        <div class="card">
          <div class="filter-bar">
            <div class="filter-search" style="min-width:190px;">
              <span class="search-icon" data-icon="search"></span>
              <input id="att-daily-search" type="search" placeholder="Search student..." value="${S.escHtml(att.query)}" />
            </div>
            <input id="att-daily-date" type="date" class="filter-input" value="${S.escHtml(att.date)}" />
            <select id="att-daily-class" class="filter-select">
              <option value="">All Classes</option>
              ${state.classes.map((c) => `<option value="${c.id}" ${c.id === att.reportClassId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
            <div style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-success">Present: ${pCount}</span>
              <span class="badge badge-warning">Late: ${lCount}</span>
              <span class="badge badge-danger">Absent: ${aCount}</span>
              <span class="badge badge-navy">Rate: ${pct}%</span>
              <button id="att-daily-print" class="btn btn-outline btn-sm" type="button">
                <span class="btn-icon" data-icon="print"></span> Print
              </button>
            </div>
          </div>

          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table" id="att-daily-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Class / Section</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    rows.length
                      ? rows
                          .map(
                            (r) => `
                          <tr>
                            <td><span class="badge badge-muted">${S.escHtml(r.stu.rollNumber || '—')}</span></td>
                            <td><span class="badge badge-navy">${S.escHtml(r.stu.studentId)}</span></td>
                            <td><strong>${S.escHtml(r.stu.name)}</strong></td>
                            <td>${S.escHtml(r.className)} (Sec ${S.escHtml(r.section)})</td>
                            <td><span class="badge ${r.status === 'present' ? 'badge-success' : r.status === 'late' ? 'badge-warning' : 'badge-danger'}">${r.status.toUpperCase()}</span></td>
                            <td>${S.escHtml(r.note || '—')}</td>
                          </tr>`
                          )
                          .join('')
                      : '<tr><td colspan="6"><div class="empty-state"><h3>No attendance recorded on this date</h3><p>Switch to "Mark / Edit Attendance" to record attendance.</p></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else {
      const studentsInClass = state.students.filter((s) => s.classId === att.classId && s.section === att.section);
      const targetPct = state.settings.attendanceTarget || 75;

      const summaryRows = studentsInClass.map((stu) => {
        let p = 0, a = 0, l = 0;
        Object.keys(state.attendance).forEach((key) => {
          if (!key.startsWith(`${att.month}-`) || !key.endsWith(`__${att.classId}__${att.section}`)) return;
          const rec = state.attendance[key]?.[stu.id];
          if (!rec) return;
          if (rec.status === 'present') p++;
          else if (rec.status === 'absent') a++;
          else if (rec.status === 'late') l++;
        });
        const total = p + a + l;
        const pct = total > 0 ? Math.round(((p + l) / total) * 100) : 0;
        return { stu, p, a, l, total, pct };
      });

      bodyContent = `
        <div class="card">
          <div class="filter-bar">
            <select id="att-m-class" class="filter-select">
              ${state.classes.map((c) => `<option value="${c.id}" ${c.id === att.classId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
            <select id="att-m-section" class="filter-select">
              ${(cls ? cls.sections : ['A']).map((sec) => `<option value="${S.escHtml(sec)}" ${sec === att.section ? 'selected' : ''}>Section ${S.escHtml(sec)}</option>`).join('')}
            </select>
            <input id="att-m-month" type="month" class="filter-input" value="${S.escHtml(att.month)}" />
            <div style="margin-left:auto;display:flex;gap:8px;">
              <button id="att-m-print" class="btn btn-outline btn-sm" type="button">
                <span class="btn-icon" data-icon="print"></span> Print Monthly Report
              </button>
            </div>
          </div>

          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th style="text-align:center;">Present</th>
                    <th style="text-align:center;">Late</th>
                    <th style="text-align:center;">Absent</th>
                    <th style="text-align:center;">Marked Days</th>
                    <th style="text-align:center;">Attendance %</th>
                    <th>Standing</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    summaryRows.length
                      ? summaryRows
                          .map(
                            (r) => `
                          <tr>
                            <td><span class="badge badge-muted">${S.escHtml(r.stu.rollNumber || '—')}</span></td>
                            <td><span class="badge badge-navy">${S.escHtml(r.stu.studentId)}</span></td>
                            <td><strong>${S.escHtml(r.stu.name)}</strong></td>
                            <td style="text-align:center;color:var(--success);font-weight:700;">${r.p}</td>
                            <td style="text-align:center;color:var(--warning);font-weight:700;">${r.l}</td>
                            <td style="text-align:center;color:var(--danger);font-weight:700;">${r.a}</td>
                            <td style="text-align:center;">${r.total}</td>
                            <td style="text-align:center;"><strong>${r.pct}%</strong></td>
                            <td>
                              ${
                                r.total === 0
                                  ? '<span class="badge badge-muted">No Data</span>'
                                  : r.pct >= targetPct
                                  ? '<span class="badge badge-success">Good Standing</span>'
                                  : `<span class="badge badge-danger">Below ${targetPct}%</span>`
                              }
                            </td>
                          </tr>`
                          )
                          .join('')
                      : '<tr><td colspan="9"><div class="empty-state"><h3>No students in this class/section</h3></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Attendance Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — Mark, edit, search &amp; report attendance across all ${state.students.length} students</p>
        </div>
      </div>
      ${tabsHtml}
      ${bodyContent}
    `;

    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        att.tab = btn.dataset.tab;
        renderAttendance(container);
      });
    });

    if (att.tab === 'mark') {
      const searchEl = document.getElementById('att-stu-search');
      searchEl?.addEventListener('input', (e) => {
        att.query = e.target.value;
        renderAttendance(container);
        const r = document.getElementById('att-stu-search');
        if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
      });

      document.getElementById('att-class')?.addEventListener('change', (e) => {
        att.classId = e.target.value;
        const nc = getClassById(att.classId);
        att.section = nc && nc.sections.length ? nc.sections[0] : 'A';
        renderAttendance(container);
      });
      document.getElementById('att-section')?.addEventListener('change', (e) => {
        att.section = e.target.value;
        renderAttendance(container);
      });
      document.getElementById('att-date')?.addEventListener('change', (e) => {
        att.date = e.target.value || S.todayStr();
        renderAttendance(container);
      });

      const tbody = document.getElementById('att-mark-tbody');
      function updateLiveAttendanceCounts() {
        const rows = tbody?.querySelectorAll('tr[data-stu-id]') || [];
        let p = 0, a = 0, l = 0;
        rows.forEach((row) => {
          const st = row.querySelector('.att-pill.active')?.dataset.status || 'present';
          if (st === 'present') p++;
          else if (st === 'absent') a++;
          else if (st === 'late') l++;
        });
        const total = p + a + l;
        const pct = total ? Math.round(((p + l) / total) * 100) : 0;
        const elP = document.getElementById('att-live-p');
        const elA = document.getElementById('att-live-a');
        const elL = document.getElementById('att-live-l');
        const elPct = document.getElementById('att-live-pct');
        if (elP) elP.textContent = `Present: ${p}`;
        if (elA) elA.textContent = `Absent: ${a}`;
        if (elL) elL.textContent = `Late: ${l}`;
        if (elPct) elPct.textContent = `Attendance: ${pct}%`;
      }

      tbody?.querySelectorAll('.att-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          const group = pill.closest('.att-toggle-group');
          group.querySelectorAll('.att-pill').forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          updateLiveAttendanceCounts();
        });
      });

      document.getElementById('att-all-present')?.addEventListener('click', () => {
        tbody?.querySelectorAll('tr[data-stu-id]').forEach((row) => {
          row.querySelectorAll('.att-pill').forEach((p) => p.classList.toggle('active', p.dataset.status === 'present'));
        });
        updateLiveAttendanceCounts();
      });
      document.getElementById('att-all-absent')?.addEventListener('click', () => {
        tbody?.querySelectorAll('tr[data-stu-id]').forEach((row) => {
          row.querySelectorAll('.att-pill').forEach((p) => p.classList.toggle('active', p.dataset.status === 'absent'));
        });
        updateLiveAttendanceCounts();
      });

      document.getElementById('att-save-btn')?.addEventListener('click', () => {
        const rows = tbody?.querySelectorAll('tr[data-stu-id]');
        if (!rows || !rows.length) {
          UI.toast('No students to save attendance for.', 'warning');
          return;
        }
        const key = `${att.date}__${att.classId}__${att.section}`;
        const existingRec = state.attendance[key] || {};
        rows.forEach((row) => {
          const stuId = row.dataset.stuId;
          const activePill = row.querySelector('.att-pill.active');
          const note = row.querySelector('.att-note-input')?.value.trim() || '';
          existingRec[stuId] = {
            status: activePill ? activePill.dataset.status : 'present',
            note
          };
        });
        state.attendance[key] = existingRec;
        S.saveState();
        UI.toast(`Saved attendance for ${formatClassLabel(cls, att.section)} on ${S.formatDate(att.date)}.`, 'success');
      });
    } else if (att.tab === 'history') {
      document.getElementById('att-hist-search')?.addEventListener('input', (e) => {
        att.historyQuery = e.target.value;
        renderAttendance(container);
        const r = document.getElementById('att-hist-search');
        if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
      });
      document.getElementById('att-hist-class')?.addEventListener('change', (e) => {
        att.historyClassId = e.target.value;
        renderAttendance(container);
      });
    } else if (att.tab === 'daily') {
      document.getElementById('att-daily-search')?.addEventListener('input', (e) => {
        att.query = e.target.value;
        renderAttendance(container);
        const r = document.getElementById('att-daily-search');
        if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
      });
      document.getElementById('att-daily-date')?.addEventListener('change', (e) => {
        att.date = e.target.value || S.todayStr();
        renderAttendance(container);
      });
      document.getElementById('att-daily-class')?.addEventListener('change', (e) => {
        att.reportClassId = e.target.value;
        renderAttendance(container);
      });
      document.getElementById('att-daily-print')?.addEventListener('click', () => {
        const tbl = document.getElementById('att-daily-table')?.outerHTML || '';
        const html = window.SMS.print.buildReportPrintHtml('Daily Attendance Report', `Date: ${S.formatDate(att.date)}`, tbl);
        window.SMS.print.printHtml(html);
      });
    } else {
      document.getElementById('att-m-class')?.addEventListener('change', (e) => {
        att.classId = e.target.value;
        const nc = getClassById(att.classId);
        att.section = nc && nc.sections.length ? nc.sections[0] : 'A';
        renderAttendance(container);
      });
      document.getElementById('att-m-section')?.addEventListener('change', (e) => {
        att.section = e.target.value;
        renderAttendance(container);
      });
      document.getElementById('att-m-month')?.addEventListener('change', (e) => {
        att.month = e.target.value || S.todayStr().slice(0, 7);
        renderAttendance(container);
      });
      document.getElementById('att-m-print')?.addEventListener('click', () => {
        const tbl = container.querySelector('.data-table')?.outerHTML || '';
        const html = window.SMS.print.buildReportPrintHtml(
          'Monthly Attendance Report',
          `${formatClassLabel(cls, att.section)} — Month: ${att.month}`,
          tbl
        );
        window.SMS.print.printHtml(html);
      });
    }

    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     8. TIMETABLE MODULE
     ======================================================================== */
  function openManagePeriodsModal(onSave) {
    const state = S.getState();
    const tt = state.timetable;

    function buildHtml() {
      return `
        <form id="add-period-form" style="background:var(--bg-subtle);padding:12px;border-radius:10px;border:1px solid var(--border-color);margin-bottom:14px;">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Period Label <span class="req">*</span></label>
              <input class="form-control" name="label" placeholder="e.g. Period 7" required />
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <label class="chip-check" style="margin-top:20px;">
                <input type="checkbox" name="isBreak" /> <span>Break / Recess</span>
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">Starting Time <span class="req">*</span></label>
              <input type="time" class="form-control" name="startTime" value="12:50" required />
            </div>
            <div class="form-group">
              <label class="form-label">Ending Time <span class="req">*</span></label>
              <input type="time" class="form-control" name="endTime" value="13:35" required />
            </div>
            <div class="form-group full-span" style="align-items:flex-end;">
              <button type="submit" class="btn btn-primary btn-sm">Add Period Slot</button>
            </div>
          </div>
        </form>
        <div class="table-responsive">
          <table class="data-table light-head">
            <thead><tr><th>Label</th><th>Start Time</th><th>End Time</th><th>Type</th><th>Action</th></tr></thead>
            <tbody>
              ${tt.periods
                .map(
                  (p) => `
                <tr>
                  <td><strong>${S.escHtml(p.label)}</strong></td>
                  <td>${S.escHtml(p.startTime || '—')}</td>
                  <td>${S.escHtml(p.endTime || '—')}</td>
                  <td><span class="badge ${p.isBreak ? 'badge-warning' : 'badge-sky'}">${p.isBreak ? 'Break' : 'Class Period'}</span></td>
                  <td><button type="button" class="btn btn-danger btn-xs del-per-btn" data-id="${p.id}">Remove</button></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function mount(dialog) {
      dialog.querySelector('#add-period-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target;
        const label = f.label.value.trim();
        const startTime = f.startTime.value;
        const endTime = f.endTime.value;
        if (!label || !startTime || !endTime) {
          UI.toast('Please enter period label, starting time, and ending time.', 'warning');
          return;
        }
        tt.periods.push({
          id: S.uid('per'),
          label,
          startTime,
          endTime,
          time: `${startTime} - ${endTime}`,
          isBreak: f.isBreak.checked
        });
        S.saveState();
        UI.toast('Added period slot.', 'success');
        dialog.querySelector('#modal-body').innerHTML = buildHtml();
        mount(dialog);
        onSave();
      });

      dialog.querySelectorAll('.del-per-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          tt.periods = tt.periods.filter((p) => p.id !== btn.dataset.id);
          S.saveState();
          dialog.querySelector('#modal-body').innerHTML = buildHtml();
          mount(dialog);
          onSave();
        });
      });

      dialog.querySelector('#per-done-btn')?.addEventListener('click', UI.closeModal);
    }

    UI.openModal({
      title: 'Manage Class Periods',
      subtitle: 'Configure starting times, ending times, and recess breaks',
      bodyHtml: buildHtml(),
      footerHtml: `<button type="button" class="btn btn-primary" id="per-done-btn">Done</button>`,
      size: 'md',
      onMount: mount
    });
  }

  function openTimetableSlotModal(classId, section, day, periodId, onSave) {
    const state = S.getState();
    const cls = getClassById(classId);
    const period = state.timetable.periods.find((p) => p.id === periodId);
    const entryKey = `${classId}__${section}__${day}__${periodId}`;
    const existing = state.timetable.entries[entryKey] || null;
    const subjects = cls ? cls.subjects || [] : [];

    const bodyHtml = `
      <form id="tt-slot-form">
        <div class="form-grid">
          <div class="form-group full-span">
            <label class="form-label">Subject</label>
            <select class="form-control" name="subjectId" id="tt-sub-select">
              <option value="">-- Select Subject --</option>
              ${subjects.map((s) => `<option value="${s.id}" ${existing?.subjectId === s.id ? 'selected' : ''}>${S.escHtml(s.name)} (${S.escHtml(s.code)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Teacher</label>
            <select class="form-control" name="teacherId" id="tt-tch-select">
              <option value="">-- Select Teacher --</option>
              ${state.teachers.map((t) => `<option value="${t.id}" ${existing?.teacherId === t.id ? 'selected' : ''}>${S.escHtml(t.name)} (${S.escHtml((t.subjects || ['Not Specified']).join(', '))})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Classroom</label>
            <input class="form-control" name="room" value="${S.escHtml(existing?.room || cls?.room || '')}" placeholder="e.g. Room 101" />
          </div>
        </div>
        <div id="tt-clash-warning" class="badge badge-warning hidden" style="margin-top:12px;white-space:normal;padding:8px 12px;border-radius:8px;"></div>
      </form>
    `;

    const footerHtml = `
      ${existing ? '<button type="button" class="btn btn-danger" id="tt-clear-slot" style="margin-right:auto;">Clear Slot</button>' : ''}
      <button type="button" class="btn btn-outline" id="tt-cancel-slot">Cancel</button>
      <button type="button" class="btn btn-primary" id="tt-save-slot">Save Slot</button>
    `;

    UI.openModal({
      title: `${formatClassLabel(cls, section)} — ${day}`,
      subtitle: `${period ? period.label + ' (' + (period.startTime || '') + ' - ' + (period.endTime || '') + ')' : ''}`,
      bodyHtml,
      footerHtml,
      size: 'sm',
      onMount: (dialog) => {
        const subSel = dialog.querySelector('#tt-sub-select');
        const tchSel = dialog.querySelector('#tt-tch-select');
        const warnEl = dialog.querySelector('#tt-clash-warning');

        function checkTeacherClash() {
          const tid = tchSel.value;
          if (!tid) {
            warnEl.classList.add('hidden');
            return;
          }
          const clashKey = Object.keys(state.timetable.entries).find((k) => {
            if (k === entryKey) return false;
            const [, , kDay, kPer] = k.split('__');
            return kDay === day && kPer === periodId && state.timetable.entries[k]?.teacherId === tid;
          });
          if (clashKey) {
            const [cId, sec] = clashKey.split('__');
            const cObj = getClassById(cId);
            warnEl.textContent = `Schedule Notice: This teacher is already assigned to ${formatClassLabel(cObj, sec)} during this period.`;
            warnEl.classList.remove('hidden');
          } else {
            warnEl.classList.add('hidden');
          }
        }

        subSel.addEventListener('change', () => {
          const sub = subjects.find((s) => s.id === subSel.value);
          if (sub && sub.teacherId) {
            tchSel.value = sub.teacherId;
            checkTeacherClash();
          }
        });
        tchSel.addEventListener('change', checkTeacherClash);
        checkTeacherClash();

        dialog.querySelector('#tt-cancel-slot').addEventListener('click', UI.closeModal);
        dialog.querySelector('#tt-clear-slot')?.addEventListener('click', () => {
          delete state.timetable.entries[entryKey];
          S.saveState();
          UI.toast('Cleared timetable slot.', 'info');
          UI.closeModal();
          onSave();
        });
        dialog.querySelector('#tt-save-slot').addEventListener('click', () => {
          const form = dialog.querySelector('#tt-slot-form');
          if (!form.subjectId.value) {
            UI.toast('Please select a subject.', 'warning');
            return;
          }
          state.timetable.entries[entryKey] = {
            subjectId: form.subjectId.value,
            teacherId: form.teacherId.value,
            room: form.room.value.trim()
          };
          S.saveState();
          UI.toast('Updated timetable slot.', 'success');
          UI.closeModal();
          onSave();
        });
      }
    });
  }

  function renderTimetable(container) {
    const state = S.getState();
    const ttState = viewState.timetable;
    if (!ttState.classId && state.classes.length) {
      ttState.classId = state.classes[0].id;
      ttState.section = state.classes[0].sections[0] || 'A';
    }
    const cls = getClassById(ttState.classId);
    if (cls && (!ttState.section || !cls.sections.includes(ttState.section))) {
      ttState.section = cls.sections[0] || 'A';
    }

    const days = state.timetable.days;
    const periods = state.timetable.periods;

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Timetable Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — Weekly schedule with starting/ending times &amp; classrooms</p>
        </div>
        <div class="module-actions">
          <button id="btn-manage-periods" class="btn btn-outline" type="button">
            <span class="btn-icon" data-icon="clock"></span> Manage Periods
          </button>
          <button id="btn-print-timetable" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="print"></span> Print Timetable
          </button>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div style="display:flex;align-items:center;gap:8px;">
            <label class="form-label" style="margin:0;">Class:</label>
            <select id="tt-class" class="filter-select">
              ${state.classes.map((c) => `<option value="${c.id}" ${c.id === ttState.classId ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <label class="form-label" style="margin:0;">Section:</label>
            <select id="tt-section" class="filter-select">
              ${(cls ? cls.sections : ['A']).map((sec) => `<option value="${S.escHtml(sec)}" ${sec === ttState.section ? 'selected' : ''}>Section ${S.escHtml(sec)}</option>`).join('')}
            </select>
          </div>
          <span class="badge badge-sky" style="margin-left:auto;">${cls ? (cls.subjects || []).length : 0} Subjects &bull; ${S.escHtml(cls?.room || 'Classroom TBA')}</span>
        </div>

        <div class="card-body no-pad">
          <div class="table-responsive">
            <table class="timetable-table" id="timetable-grid-table">
              <thead>
                <tr>
                  <th>Period (Start - End)</th>
                  ${days.map((d) => `<th>${S.escHtml(d)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${periods
                  .map((per) => {
                    const timeStr = per.startTime && per.endTime ? `${per.startTime} - ${per.endTime}` : (per.time || '');
                    if (per.isBreak) {
                      return `<tr class="timetable-break-row"><td colspan="${days.length + 1}">${S.escHtml(per.label)} (${S.escHtml(timeStr)})</td></tr>`;
                    }
                    return `
                      <tr>
                        <td class="timetable-period-cell">
                          <strong style="color:var(--navy-900);display:block;">${S.escHtml(per.label)}</strong>
                          <span style="font-size:11.5px;color:var(--text-muted);">${S.escHtml(timeStr)}</span>
                        </td>
                        ${days
                          .map((day) => {
                            const key = `${ttState.classId}__${ttState.section}__${day}__${per.id}`;
                            const entry = state.timetable.entries[key];
                            const sub = entry && cls ? (cls.subjects || []).find((s) => s.id === entry.subjectId) : null;
                            const tch = entry ? getTeacherById(entry.teacherId) : null;
                            if (entry && sub) {
                              return `<td>
                                <div class="tt-slot filled" data-day="${day}" data-per="${per.id}">
                                  <span class="tt-slot-subject">${S.escHtml(sub.name)}</span>
                                  <span class="tt-slot-teacher">${S.escHtml(tch ? tch.name : 'TBA')}</span>
                                  <span class="tt-slot-room">${S.escHtml(entry.room || cls?.room || '')}</span>
                                </div>
                              </td>`;
                            }
                            return `<td>
                              <div class="tt-slot" data-day="${day}" data-per="${per.id}">
                                <span class="tt-slot-empty">+ Assign</span>
                              </div>
                            </td>`;
                          })
                          .join('')}
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('tt-class')?.addEventListener('change', (e) => {
      ttState.classId = e.target.value;
      const nc = getClassById(ttState.classId);
      ttState.section = nc && nc.sections.length ? nc.sections[0] : 'A';
      renderTimetable(container);
    });
    document.getElementById('tt-section')?.addEventListener('change', (e) => {
      ttState.section = e.target.value;
      renderTimetable(container);
    });

    document.getElementById('btn-manage-periods')?.addEventListener('click', () => openManagePeriodsModal(() => renderTimetable(container)));
    document.getElementById('btn-print-timetable')?.addEventListener('click', () => {
      const tbl = document.getElementById('timetable-grid-table')?.outerHTML || '';
      const html = window.SMS.print.buildReportPrintHtml('Weekly Class Timetable', `${formatClassLabel(cls, ttState.section)}`, tbl);
      window.SMS.print.printHtml(html);
    });

    container.querySelectorAll('.tt-slot').forEach((slot) => {
      slot.addEventListener('click', () => {
        if (!cls) {
          UI.toast('Please create a class first.', 'warning');
          return;
        }
        openTimetableSlotModal(ttState.classId, ttState.section, slot.dataset.day, slot.dataset.per, () => renderTimetable(container));
      });
    });

    window.SMS.hydrateIcons(container);
  }

  window.SMS.modulesAcademics = {
    renderDashboard,
    renderStudents,
    renderTeachers,
    renderClasses,
    renderAttendance,
    renderTimetable,
    openStudentModal,
    openStudentProfile,
    openTeacherProfile
  };
})();
