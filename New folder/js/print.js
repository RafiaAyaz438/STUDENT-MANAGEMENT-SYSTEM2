/* ==========================================================================
   Printable Documents Engine (Receipts, Result Cards, Timetables, Reports)
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  function headerHtml(docTitle, docRef) {
    const S = window.SMS.store;
    const settings = S.getState().settings;
    const logoSrc = settings.logo || 'assets/logo.svg';
    return `
      <div class="print-doc-header">
        <div class="print-doc-brand">
          <img src="${S.escHtml(logoSrc)}" alt="Institute Logo" />
          <div>
            <h2>${S.escHtml(settings.instituteName)}</h2>
            <p>${S.escHtml(settings.tagline || '')}</p>
            <p>${S.escHtml(settings.address || '')}${settings.phone ? ' &bull; ' + S.escHtml(settings.phone) : ''}</p>
          </div>
        </div>
        <div class="print-doc-badge">
          <span class="doc-type">${S.escHtml(docTitle)}</span>
          <p><strong>Ref:</strong> ${S.escHtml(docRef)}<br/><strong>Session:</strong> ${S.escHtml(settings.session)}</p>
        </div>
      </div>
    `;
  }

  function printHtml(html) {
    const area = document.getElementById('print-area');
    if (!area) return;
    area.innerHTML = html;
    setTimeout(() => {
      window.print();
    }, 80);
  }

  function buildFeeReceiptHtml(feeId, paymentId) {
    const S = window.SMS.store;
    const state = S.getState();
    const fee = state.fees.find((f) => f.id === feeId);
    if (!fee) return '<p>Invoice not found.</p>';

    const student = state.students.find((s) => s.id === fee.studentId) || {};
    const cls = state.classes.find((c) => c.id === student.classId);
    const totals = S.getFeeTotals(fee);
    const payment = paymentId ? (fee.payments || []).find((p) => p.id === paymentId) : (fee.payments || [])[fee.payments.length - 1];
    const refNo = payment ? payment.receiptNo : fee.invoiceNo;

    return `
      <div class="print-doc">
        ${headerHtml('Official Fee Receipt', refNo)}
        <div class="print-meta-grid">
          <div><strong>Student Name:</strong> ${S.escHtml(student.name || 'Unknown')}</div>
          <div><strong>Student ID:</strong> ${S.escHtml(student.studentId || '—')}</div>
          <div><strong>Father Name:</strong> ${S.escHtml(student.fatherName || '—')}</div>
          <div><strong>Class &amp; Section:</strong> ${S.escHtml(cls ? cls.name : '—')} (${S.escHtml(student.section || '—')})</div>
          <div><strong>Invoice No:</strong> ${S.escHtml(fee.invoiceNo)}</div>
          <div><strong>Receipt Date:</strong> ${S.escHtml(S.formatDate(payment ? payment.date : S.todayStr()))}</div>
        </div>

        <table class="data-table light-head" style="margin-bottom:16px;">
          <thead>
            <tr>
              <th>Description</th>
              <th>Category</th>
              <th>Billing Month</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${S.escHtml(fee.title)}</strong></td>
              <td>${S.escHtml(fee.category)}</td>
              <td>${S.escHtml(fee.month || '—')}</td>
              <td style="text-align:right;">${S.escHtml(S.formatMoney(fee.amount))}</td>
            </tr>
            ${Number(fee.discount) > 0 ? `
            <tr>
              <td colspan="3" style="text-align:right;">Scholarship / Discount</td>
              <td style="text-align:right; color:#059669;">-${S.escHtml(S.formatMoney(fee.discount))}</td>
            </tr>` : ''}
            <tr>
              <td colspan="3" style="text-align:right;"><strong>Net Payable</strong></td>
              <td style="text-align:right;"><strong>${S.escHtml(S.formatMoney(totals.netAmount))}</strong></td>
            </tr>
            ${payment ? `
            <tr>
              <td colspan="3" style="text-align:right;">This Payment (${S.escHtml(payment.method)}${payment.reference ? ' - ' + S.escHtml(payment.reference) : ''})</td>
              <td style="text-align:right;"><strong>${S.escHtml(S.formatMoney(payment.amount))}</strong></td>
            </tr>` : ''}
            <tr>
              <td colspan="3" style="text-align:right;">Total Paid to Date</td>
              <td style="text-align:right; color:#059669;"><strong>${S.escHtml(S.formatMoney(totals.paid))}</strong></td>
            </tr>
            <tr>
              <td colspan="3" style="text-align:right;"><strong>Remaining Balance</strong></td>
              <td style="text-align:right; color:${totals.balance > 0 ? '#dc2626' : '#059669'};"><strong>${S.escHtml(S.formatMoney(totals.balance))}</strong></td>
            </tr>
          </tbody>
        </table>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:12.5px; color:#475569;">
          <div><strong>Payment Status:</strong> ${S.escHtml(totals.status)}</div>
          <div>Generated on ${S.escHtml(S.formatDate(S.todayStr()))}</div>
        </div>

        <div class="print-signatures">
          <div class="sig-line">Parent / Student Signature</div>
          <div class="sig-line">Accounts Officer</div>
        </div>
      </div>
    `;
  }

  function buildResultCardHtml(examId, studentId) {
    const S = window.SMS.store;
    const state = S.getState();
    const exam = state.exams.find((e) => e.id === examId);
    const student = state.students.find((s) => s.id === studentId);
    if (!exam || !student) return '<p>Result record not found.</p>';

    const cls = state.classes.find((c) => c.id === exam.classId);
    const subjects = cls ? cls.subjects || [] : [];
    const stuMarks = (exam.marks && exam.marks[studentId]) || {};
    const passPctThreshold = state.settings.passPercentage || 40;

    let totalMax = 0;
    let totalObtained = 0;
    let failedAny = false;

    const rowsHtml = subjects.map((sub, idx) => {
      const maxM = Number(sub.maxMarks) || 100;
      const passM = Number(sub.passMarks) || Math.round((maxM * passPctThreshold) / 100);
      const obt = stuMarks[sub.id] !== undefined && stuMarks[sub.id] !== '' ? Number(stuMarks[sub.id]) : 0;
      const subPct = maxM > 0 ? (obt / maxM) * 100 : 0;
      const g = S.calculateGrade(subPct);
      const passed = obt >= passM;
      if (!passed) failedAny = true;
      totalMax += maxM;
      totalObtained += obt;
      return `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${S.escHtml(sub.name)}</strong> <span style="color:#64748b;font-size:11px;">(${S.escHtml(sub.code || '')})</span></td>
          <td style="text-align:center;">${maxM}</td>
          <td style="text-align:center;">${passM}</td>
          <td style="text-align:center;"><strong>${obt}</strong></td>
          <td style="text-align:center;">${subPct.toFixed(1)}%</td>
          <td style="text-align:center;"><strong>${g.grade}</strong></td>
          <td style="text-align:center; color:${passed ? '#059669' : '#dc2626'}; font-weight:700;">${passed ? 'PASS' : 'FAIL'}</td>
        </tr>
      `;
    }).join('');

    const overallPct = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const overallGrade = S.calculateGrade(overallPct);
    const finalPass = !failedAny && overallPct >= passPctThreshold;

    return `
      <div class="print-doc">
        ${headerHtml('Academic Result Card', exam.name)}
        <div class="print-meta-grid">
          <div><strong>Student Name:</strong> ${S.escHtml(student.name)}</div>
          <div><strong>Student ID:</strong> ${S.escHtml(student.studentId)}</div>
          <div><strong>Father Name:</strong> ${S.escHtml(student.fatherName)}</div>
          <div><strong>Class &amp; Section:</strong> ${S.escHtml(cls ? cls.name : '—')} (${S.escHtml(student.section)})</div>
          <div><strong>Examination:</strong> ${S.escHtml(exam.name)} (${S.escHtml(exam.term)})</div>
          <div><strong>Exam Dates:</strong> ${S.escHtml(S.formatDate(exam.startDate))} - ${S.escHtml(S.formatDate(exam.endDate))}</div>
        </div>

        <table class="data-table light-head" style="margin-bottom:16px;">
          <thead>
            <tr>
              <th>#</th>
              <th>Subject</th>
              <th style="text-align:center;">Max</th>
              <th style="text-align:center;">Pass</th>
              <th style="text-align:center;">Obtained</th>
              <th style="text-align:center;">%</th>
              <th style="text-align:center;">Grade</th>
              <th style="text-align:center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="8" style="text-align:center;">No subjects configured for this class.</td></tr>'}
          </tbody>
        </table>

        <div class="print-meta-grid" style="background:#f0f9ff; border-color:#bae6fd;">
          <div><strong>Total Marks:</strong> ${totalObtained} / ${totalMax}</div>
          <div><strong>Overall Percentage:</strong> ${overallPct.toFixed(2)}%</div>
          <div><strong>Final Grade:</strong> ${overallGrade.grade} (${overallGrade.remark})</div>
          <div><strong>Final Result:</strong> <span style="color:${finalPass ? '#059669' : '#dc2626'}; font-weight:800;">${finalPass ? 'PASSED' : 'FAILED'}</span></div>
        </div>

        <div class="print-signatures">
          <div class="sig-line">Class Teacher</div>
          <div class="sig-line">Controller of Examinations</div>
          <div class="sig-line">Principal</div>
        </div>
      </div>
    `;
  }

  function buildReportPrintHtml(title, subtitle, tableHtml, summaryHtml) {
    const S = window.SMS.store;
    return `
      <div class="print-doc">
        ${headerHtml(title, S.formatDate(S.todayStr()))}
        ${subtitle ? `<p style="margin:0 0 14px; color:#475569; font-size:13px;">${S.escHtml(subtitle)}</p>` : ''}
        ${summaryHtml || ''}
        ${tableHtml}
        <div class="print-signatures">
          <div class="sig-line">Prepared By</div>
          <div class="sig-line">Principal / Administrator</div>
        </div>
      </div>
    `;
  }

  window.SMS.print = {
    printHtml,
    buildFeeReceiptHtml,
    buildResultCardHtml,
    buildReportPrintHtml
  };
})();
