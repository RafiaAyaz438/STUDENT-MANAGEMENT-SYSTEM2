/* ==========================================================================
   Administrative Modules: Fees, Examinations & Results, Reports, Settings
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  const S = window.SMS.store;
  const UI = window.SMS.ui;

  const adminState = {
    fees: { tab: 'invoices', query: '', classId: '', status: '' },
    exams: { tab: 'list', selectedExamId: '' },
    reports: { tab: 'students', classId: '', status: '', feeFilter: 'all', examId: '', month: S.todayStr().slice(0, 7) }
  };

  function getClassById(id) {
    return S.getState().classes.find((c) => c.id === id) || null;
  }

  function formatClassLabel(cls, secOverride) {
    if (!cls) return 'Unassigned';
    const sec = secOverride || (cls.sections && cls.sections[0]) || '';
    return sec ? `${cls.name} – Section ${sec}` : cls.name;
  }

  function getStudentById(id) {
    return S.getState().students.find((s) => s.id === id) || null;
  }

  /* ========================================================================
     6. FEE MANAGEMENT
     ======================================================================== */
  function openFeeInvoiceModal(feeId) {
    const state = S.getState();
    const existing = feeId ? state.fees.find((f) => f.id === feeId) : null;
    if (!state.students.length) {
      UI.toast('Please enroll at least one student before creating a fee invoice.', 'warning');
      return;
    }

    const stuOpts = state.students
      .map((s) => {
        const cls = getClassById(s.classId);
        return `<option value="${s.id}" ${existing?.studentId === s.id ? 'selected' : ''}>${S.escHtml(s.name)} (${S.escHtml(s.studentId)} - ${S.escHtml(formatClassLabel(cls, s.section))})</option>`;
      })
      .join('');

    const bodyHtml = `
      <form id="fee-invoice-form" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Invoice No <span class="req">*</span></label>
            <input class="form-control" name="invoiceNo" value="${S.escHtml(existing ? existing.invoiceNo : S.generateInvoiceNo())}" required />
            <span class="form-error" data-err="invoiceNo"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Student <span class="req">*</span></label>
            <select class="form-control" name="studentId" ${existing ? 'disabled' : ''}>${stuOpts}</select>
          </div>
          <div class="form-group full-span">
            <label class="form-label">Fee Title / Description <span class="req">*</span></label>
            <input class="form-control" name="title" placeholder="e.g. Monthly Tuition Fee" value="${S.escHtml(existing ? existing.title : 'Monthly Tuition Fee')}" required />
            <span class="form-error" data-err="title"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-control" name="category">
              ${['Tuition Fee', 'Admission Fee', 'Exam Fee', 'Transport Fee', 'Lab / Library Fee', 'Annual Charges', 'Other']
                .map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Billing Month</label>
            <input type="month" class="form-control" name="month" value="${S.escHtml(existing ? existing.month : S.todayStr().slice(0, 7))}" />
          </div>
          <div class="form-group">
            <label class="form-label">Amount (${S.escHtml(state.settings.currency)}) <span class="req">*</span></label>
            <input type="number" min="1" step="any" class="form-control" name="amount" value="${S.escHtml(existing ? existing.amount : 450)}" required />
            <span class="form-error" data-err="amount"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Discount (${S.escHtml(state.settings.currency)})</label>
            <input type="number" min="0" step="any" class="form-control" name="discount" value="${S.escHtml(existing ? existing.discount : 0)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Due Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="dueDate" value="${S.escHtml(existing ? existing.dueDate : S.shiftDateStr(10))}" required />
            <span class="form-error" data-err="dueDate"></span>
          </div>
        </div>
      </form>
    `;

    UI.openModal({
      title: existing ? `Edit Invoice — ${existing.invoiceNo}` : 'Create Student Fee Invoice',
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="fee-cancel">Cancel</button><button type="button" class="btn btn-primary" id="fee-save">${existing ? 'Update Invoice' : 'Create Invoice'}</button>`,
      size: 'md',
      onMount: (dialog) => {
        const form = dialog.querySelector('#fee-invoice-form');
        dialog.querySelector('#fee-cancel').addEventListener('click', UI.closeModal);
        dialog.querySelector('#fee-save').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const invoiceNo = form.invoiceNo.value.trim();
          const title = form.title.value.trim();
          const amount = Number(form.amount.value);
          const discount = Math.max(0, Number(form.discount.value) || 0);
          const dueDate = form.dueDate.value;

          let valid = true;
          if (!invoiceNo) { UI.setFieldError(form, 'invoiceNo', 'Invoice number is required.'); valid = false; }
          if (!title) { UI.setFieldError(form, 'title', 'Fee title is required.'); valid = false; }
          if (!amount || amount <= 0) { UI.setFieldError(form, 'amount', 'Enter a valid amount > 0.'); valid = false; }
          if (!dueDate) { UI.setFieldError(form, 'dueDate', 'Due date is required.'); valid = false; }
          if (!valid) return;

          if (existing) {
            existing.invoiceNo = invoiceNo;
            existing.title = title;
            existing.category = form.category.value;
            existing.month = form.month.value;
            existing.amount = amount;
            existing.discount = Math.min(amount, discount);
            existing.dueDate = dueDate;
            S.saveState();
            UI.toast(`Updated invoice ${invoiceNo}.`, 'success');
          } else {
            state.fees.unshift({
              id: S.uid('fee'),
              invoiceNo,
              studentId: form.studentId.value,
              title,
              category: form.category.value,
              month: form.month.value,
              amount,
              discount: Math.min(amount, discount),
              dueDate,
              createdAt: S.todayStr(),
              payments: []
            });
            S.saveState();
            UI.toast(`Created invoice ${invoiceNo}.`, 'success');
          }
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function openBulkFeeModal() {
    const state = S.getState();
    if (!state.classes.length) {
      UI.toast('Create a class first.', 'warning');
      return;
    }

    const bodyHtml = `
      <form id="bulk-fee-form" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Target Class <span class="req">*</span></label>
            <select class="form-control" name="classId">
              <option value="ALL">All Active Students (${state.students.filter((s) => s.status === 'Active').length})</option>
              ${state.classes.map((c) => `<option value="${c.id}">${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-control" name="category">
              <option value="Tuition Fee">Tuition Fee</option>
              <option value="Exam Fee">Exam Fee</option>
              <option value="Annual Charges">Annual Charges</option>
              <option value="Lab / Library Fee">Lab / Library Fee</option>
            </select>
          </div>
          <div class="form-group full-span">
            <label class="form-label">Invoice Title <span class="req">*</span></label>
            <input class="form-control" name="title" value="Monthly Tuition Fee" required />
            <span class="form-error" data-err="title"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Billing Month</label>
            <input type="month" class="form-control" name="month" value="${S.todayStr().slice(0, 7)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Amount Per Student (${S.escHtml(state.settings.currency)}) <span class="req">*</span></label>
            <input type="number" min="1" step="any" class="form-control" name="amount" value="450" required />
            <span class="form-error" data-err="amount"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Due Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="dueDate" value="${S.shiftDateStr(10)}" required />
          </div>
        </div>
      </form>
    `;

    UI.openModal({
      title: 'Bulk Generate Class Fees',
      subtitle: 'Issue fee invoices for every active student in the selected class',
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="bf-cancel">Cancel</button><button type="button" class="btn btn-primary" id="bf-save">Generate Invoices</button>`,
      size: 'md',
      onMount: (dialog) => {
        const form = dialog.querySelector('#bulk-fee-form');
        dialog.querySelector('#bf-cancel').addEventListener('click', UI.closeModal);
        dialog.querySelector('#bf-save').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const title = form.title.value.trim();
          const amount = Number(form.amount.value);
          if (!title) { UI.setFieldError(form, 'title', 'Title required.'); return; }
          if (!amount || amount <= 0) { UI.setFieldError(form, 'amount', 'Valid amount required.'); return; }

          const targetClassId = form.classId.value;
          const targets = state.students.filter((s) => s.status === 'Active' && (targetClassId === 'ALL' || s.classId === targetClassId));
          if (!targets.length) {
            UI.toast('No active students found in the selected target.', 'warning');
            return;
          }

          targets.forEach((stu) => {
            state.fees.unshift({
              id: S.uid('fee'),
              invoiceNo: S.generateInvoiceNo(),
              studentId: stu.id,
              title,
              category: form.category.value,
              month: form.month.value,
              amount,
              discount: 0,
              dueDate: form.dueDate.value || S.shiftDateStr(10),
              createdAt: S.todayStr(),
              payments: []
            });
          });
          S.saveState();
          UI.toast(`Generated ${targets.length} fee invoice(s).`, 'success');
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function openRecordPaymentModal(feeId) {
    const state = S.getState();
    const fee = state.fees.find((f) => f.id === feeId);
    if (!fee) return;
    const stu = getStudentById(fee.studentId);
    const totals = S.getFeeTotals(fee);
    if (totals.balance <= 0) {
      openReceiptModal(fee.id);
      return;
    }

    const bodyHtml = `
      <div class="info-grid" style="margin-bottom:14px;">
        <div class="info-box"><label>Student</label><span>${S.escHtml(stu ? stu.name : 'Unknown')} (${S.escHtml(stu ? stu.studentId : '')})</span></div>
        <div class="info-box"><label>Invoice</label><span>${S.escHtml(fee.invoiceNo)} &bull; ${S.escHtml(fee.title)}</span></div>
        <div class="info-box"><label>Net Payable</label><span>${S.escHtml(S.formatMoney(totals.netAmount))}</span></div>
        <div class="info-box"><label>Remaining Balance</label><span style="color:var(--danger);">${S.escHtml(S.formatMoney(totals.balance))}</span></div>
      </div>

      <form id="record-pay-form" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Payment Amount (${S.escHtml(state.settings.currency)}) <span class="req">*</span></label>
            <input type="number" min="0.01" max="${totals.balance}" step="any" class="form-control" name="amount" value="${totals.balance}" required />
            <span class="form-error" data-err="amount"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Payment Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="date" value="${S.todayStr()}" required />
            <span class="form-error" data-err="date"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Payment Method</label>
            <select class="form-control" name="method">
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Debit / Credit Card</option>
              <option value="Cheque">Cheque</option>
              <option value="Online Wallet">Online Wallet</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Reference / Transaction #</label>
            <input class="form-control" name="reference" placeholder="Optional ref number" />
          </div>
          <div class="form-group full-span">
            <label class="form-label">Remarks</label>
            <input class="form-control" name="note" placeholder="Optional payment note" />
          </div>
        </div>
      </form>
    `;

    UI.openModal({
      title: 'Record Fee Payment',
      subtitle: `Receipt will be auto-generated upon saving`,
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="pay-cancel">Cancel</button><button type="button" class="btn btn-success" id="pay-save">Save Payment &amp; View Receipt</button>`,
      size: 'md',
      onMount: (dialog) => {
        const form = dialog.querySelector('#record-pay-form');
        dialog.querySelector('#pay-cancel').addEventListener('click', UI.closeModal);
        dialog.querySelector('#pay-save').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const amt = Number(form.amount.value);
          if (!amt || amt <= 0) {
            UI.setFieldError(form, 'amount', 'Enter a valid amount > 0.');
            return;
          }
          if (amt > totals.balance + 0.001) {
            UI.setFieldError(form, 'amount', `Amount cannot exceed balance (${S.formatMoney(totals.balance)}).`);
            return;
          }
          if (!form.date.value) {
            UI.setFieldError(form, 'date', 'Date is required.');
            return;
          }

          const payRec = {
            id: S.uid('pay'),
            receiptNo: S.generateReceiptNo(),
            amount: amt,
            date: form.date.value,
            method: form.method.value,
            reference: form.reference.value.trim(),
            note: form.note.value.trim()
          };
          fee.payments = fee.payments || [];
          fee.payments.push(payRec);
          S.saveState();
          UI.toast(`Payment of ${S.formatMoney(amt)} recorded (${payRec.receiptNo}).`, 'success');
          UI.closeModal();
          window.SMS.refreshUI();
          openReceiptModal(fee.id, payRec.id);
        });
      }
    });
  }

  function openReceiptModal(feeId, paymentId) {
    const html = window.SMS.print.buildFeeReceiptHtml(feeId, paymentId);
    UI.openModal({
      title: 'Printable Fee Receipt',
      subtitle: 'Preview and print official receipt',
      bodyHtml: html,
      footerHtml: `<button type="button" class="btn btn-outline" id="rcp-close">Close</button><button type="button" class="btn btn-primary" id="rcp-print"><span class="btn-icon" data-icon="print"></span> Print Receipt</button>`,
      size: 'lg',
      onMount: (dialog) => {
        dialog.querySelector('#rcp-close').addEventListener('click', UI.closeModal);
        dialog.querySelector('#rcp-print').addEventListener('click', () => window.SMS.print.printHtml(html));
      }
    });
  }

  function renderFees(container) {
    const state = S.getState();
    const fState = adminState.fees;

    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    state.fees.forEach((f) => {
      const t = S.getFeeTotals(f);
      totalBilled += t.netAmount;
      totalCollected += t.paid;
      totalPending += t.balance;
    });
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

    const filteredInvoices = state.fees.filter((f) => {
      const stu = getStudentById(f.studentId);
      const t = S.getFeeTotals(f);
      if (fState.classId && (!stu || stu.classId !== fState.classId)) return false;
      if (fState.status === 'UNPAID') {
        if (t.balance <= 0) return false;
      } else if (fState.status && t.status !== fState.status) {
        return false;
      }
      if (fState.query) {
        const q = fState.query.toLowerCase();
        const hay = `${f.invoiceNo} ${f.title} ${f.category} ${stu ? stu.name + ' ' + stu.studentId + ' ' + (stu.rollNumber || '') : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const allPayments = [];
    state.fees.forEach((f) => {
      const stu = getStudentById(f.studentId);
      (f.payments || []).forEach((p) => {
        allPayments.push({ fee: f, stu, pay: p });
      });
    });
    allPayments.sort((a, b) => String(b.pay.date).localeCompare(String(a.pay.date)));

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Fee Management</h2>
          <p>${S.escHtml(state.settings.instituteName)} — Collect fees, track pending dues in PKR (Rs.), and generate receipts</p>
        </div>
        <div class="module-actions">
          <button id="btn-view-pending-fees" class="btn btn-outline" type="button">
            <span class="btn-icon" data-icon="wallet"></span> View Pending Fees
          </button>
          <button id="btn-bulk-fee" class="btn btn-outline" type="button">
            <span class="btn-icon" data-icon="classes"></span> Bulk Class Fee
          </button>
          <button id="btn-add-fee" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="plus"></span> Collect / Add Fee
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card navy">
          <div><div class="kpi-label">Total Billed</div><div class="kpi-value">${S.escHtml(S.formatMoney(totalBilled))}</div><div class="kpi-meta">${state.fees.length} fee records</div></div>
          <div class="kpi-icon-box">${window.SMS.icon('fees')}</div>
        </div>
        <div class="kpi-card success">
          <div><div class="kpi-label">Fees Collected</div><div class="kpi-value">${S.escHtml(S.formatMoney(totalCollected))}</div><div class="kpi-meta">${collectionRate}% collection rate</div></div>
          <div class="kpi-icon-box">${window.SMS.icon('check')}</div>
        </div>
        <div class="kpi-card ${totalPending > 0 ? 'danger' : 'sky'}">
          <div><div class="kpi-label">Pending Fees</div><div class="kpi-value">${S.escHtml(S.formatMoney(totalPending))}</div><div class="kpi-meta">${state.fees.filter((f) => S.getFeeTotals(f).balance > 0).length} pending / partially paid</div></div>
          <div class="kpi-icon-box">${window.SMS.icon('wallet')}</div>
        </div>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${fState.tab === 'invoices' ? 'active' : ''}" data-tab="invoices" type="button">Fee Records (${state.fees.length})</button>
        <button class="tab-btn ${fState.tab === 'history' ? 'active' : ''}" data-tab="history" type="button">Payment History (${allPayments.length})</button>
      </div>

      ${
        fState.tab === 'invoices'
          ? `
        <div class="card">
          <div class="filter-bar">
            <div class="filter-search">
              <span class="search-icon" data-icon="search"></span>
              <input id="fee-search" type="search" placeholder="Search invoice #, student name, ID, roll no..." value="${S.escHtml(fState.query)}" />
            </div>
            <select id="fee-filter-class" class="filter-select">
              <option value="">All Classes</option>
              ${state.classes.map((c) => `<option value="${c.id}" ${fState.classId === c.id ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
            </select>
            <select id="fee-filter-status" class="filter-select">
              <option value="">All Payment Status</option>
              <option value="Paid" ${fState.status === 'Paid' ? 'selected' : ''}>Paid</option>
              <option value="Partially Paid" ${fState.status === 'Partially Paid' ? 'selected' : ''}>Partially Paid</option>
              <option value="Pending" ${fState.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="UNPAID" ${fState.status === 'UNPAID' ? 'selected' : ''}>Pending + Partially Paid</option>
            </select>
          </div>
          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Fee Title</th>
                    <th>Total Fee</th>
                    <th>Paid Amount</th>
                    <th>Remaining</th>
                    <th>Payment Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    filteredInvoices.length
                      ? filteredInvoices
                          .map((f) => {
                            const stu = getStudentById(f.studentId);
                            const cls = stu ? getClassById(stu.classId) : null;
                            const t = S.getFeeTotals(f);
                            const lastPay = (f.payments && f.payments.length) ? f.payments[f.payments.length - 1] : null;
                            const stBadge = t.status === 'Paid' ? 'badge-success' : t.status === 'Partially Paid' ? 'badge-warning' : 'badge-danger';
                            return `
                              <tr>
                                <td><span class="badge badge-navy">${S.escHtml(f.invoiceNo)}</span></td>
                                <td>
                                  <span class="cell-primary">${S.escHtml(stu ? stu.name : 'Deleted Student')}</span>
                                  <span class="cell-sub">${S.escHtml(stu ? stu.studentId : '')}</span>
                                </td>
                                <td>${S.escHtml(cls ? formatClassLabel(cls, stu?.section) : '—')}</td>
                                <td>
                                  <span class="cell-primary" style="font-weight:500;">${S.escHtml(f.title)}</span>
                                  <span class="cell-sub">${S.escHtml(f.category)} ${f.month ? '(' + S.escHtml(f.month) + ')' : ''}</span>
                                </td>
                                <td><strong>${S.escHtml(S.formatMoney(t.netAmount))}</strong></td>
                                <td style="color:var(--success);font-weight:600;">${S.escHtml(S.formatMoney(t.paid))}</td>
                                <td style="color:${t.balance > 0 ? 'var(--danger)' : 'var(--text-muted)'};font-weight:600;">${S.escHtml(S.formatMoney(t.balance))}</td>
                                <td>${lastPay ? S.escHtml(S.formatDate(lastPay.date)) : `<span class="cell-sub">Due: ${S.escHtml(S.formatDate(f.dueDate))}</span>`}</td>
                                <td><span class="badge ${stBadge}">${S.escHtml(t.status)}</span></td>
                                <td>
                                  <div class="row-actions">
                                    ${t.balance > 0 ? `<button class="btn btn-success btn-xs fee-pay-btn" data-id="${f.id}" type="button">Collect</button>` : ''}
                                    <button class="btn btn-outline btn-xs fee-rcp-btn" data-id="${f.id}" type="button" title="Generate Fee Receipt">${window.SMS.icon('print')}</button>
                                    <button class="btn btn-outline btn-xs fee-edit-btn" data-id="${f.id}" type="button" title="Edit Fee Details">${window.SMS.icon('edit')}</button>
                                    <button class="btn btn-danger btn-xs fee-del-btn" data-id="${f.id}" type="button" title="Delete Fee Record">${window.SMS.icon('trash')}</button>
                                  </div>
                                </td>
                              </tr>
                            `;
                          })
                          .join('')
                      : '<tr><td colspan="10"><div class="empty-state"><h3>No matching fee records</h3><p>Add an invoice or adjust your filters.</p></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
        `
          : `
        <div class="card">
          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Date</th>
                    <th>Student</th>
                    <th>Invoice &amp; Title</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Amount Paid</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    allPayments.length
                      ? allPayments
                          .map(
                            ({ fee, stu, pay }) => `
                          <tr>
                            <td><span class="badge badge-sky">${S.escHtml(pay.receiptNo)}</span></td>
                            <td>${S.escHtml(S.formatDate(pay.date))}</td>
                            <td>
                              <span class="cell-primary">${S.escHtml(stu ? stu.name : 'Unknown')}</span>
                              <span class="cell-sub">${S.escHtml(stu ? stu.studentId : '')}</span>
                            </td>
                            <td>${S.escHtml(fee.invoiceNo)} &bull; ${S.escHtml(fee.title)}</td>
                            <td>${S.escHtml(pay.method)}</td>
                            <td>${S.escHtml(pay.reference || '—')}</td>
                            <td style="color:var(--success);font-weight:700;">${S.escHtml(S.formatMoney(pay.amount))}</td>
                            <td>
                              <button class="btn btn-outline btn-xs pay-rcp-btn" data-fee="${fee.id}" data-pay="${pay.id}" type="button">
                                ${window.SMS.icon('print')} Receipt
                              </button>
                            </td>
                          </tr>`
                          )
                          .join('')
                      : '<tr><td colspan="8"><div class="empty-state"><h3>No payments recorded yet</h3></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
        `
      }
    `;

    container.querySelectorAll('.tab-btn').forEach((b) =>
      b.addEventListener('click', () => {
        fState.tab = b.dataset.tab;
        renderFees(container);
      })
    );

    document.getElementById('btn-view-pending-fees')?.addEventListener('click', () => {
      fState.tab = 'invoices';
      fState.status = fState.status === 'UNPAID' ? '' : 'UNPAID';
      renderFees(container);
    });
    document.getElementById('btn-add-fee')?.addEventListener('click', () => openFeeInvoiceModal(null));
    document.getElementById('btn-bulk-fee')?.addEventListener('click', openBulkFeeModal);

    if (fState.tab === 'invoices') {
      document.getElementById('fee-search')?.addEventListener('input', (e) => {
        fState.query = e.target.value;
        renderFees(container);
        const r = document.getElementById('fee-search');
        if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
      });
      document.getElementById('fee-filter-class')?.addEventListener('change', (e) => {
        fState.classId = e.target.value;
        renderFees(container);
      });
      document.getElementById('fee-filter-status')?.addEventListener('change', (e) => {
        fState.status = e.target.value;
        renderFees(container);
      });

      container.querySelectorAll('.fee-pay-btn').forEach((b) => b.addEventListener('click', () => openRecordPaymentModal(b.dataset.id)));
      container.querySelectorAll('.fee-rcp-btn').forEach((b) => b.addEventListener('click', () => openReceiptModal(b.dataset.id)));
      container.querySelectorAll('.fee-edit-btn').forEach((b) => b.addEventListener('click', () => openFeeInvoiceModal(b.dataset.id)));
      container.querySelectorAll('.fee-del-btn').forEach((b) =>
        b.addEventListener('click', async () => {
          const fee = state.fees.find((x) => x.id === b.dataset.id);
          if (!fee) return;
          const ok = await UI.confirmDialog({
            title: 'Delete Fee Invoice',
            message: `Delete invoice ${fee.invoiceNo} (${fee.title}) and its payment records?`,
            confirmText: 'Delete Invoice'
          });
          if (!ok) return;
          state.fees = state.fees.filter((x) => x.id !== fee.id);
          S.saveState();
          UI.toast(`Deleted invoice ${fee.invoiceNo}.`, 'success');
          window.SMS.refreshUI();
        })
      );
    } else {
      container.querySelectorAll('.pay-rcp-btn').forEach((b) =>
        b.addEventListener('click', () => openReceiptModal(b.dataset.fee, b.dataset.pay))
      );
    }

    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     7. EXAMINATION & RESULTS MODULE
     ======================================================================== */
  function openExamModal(examId) {
    const state = S.getState();
    const existing = examId ? state.exams.find((e) => e.id === examId) : null;
    if (!state.classes.length) {
      UI.toast('Create a class with subjects first.', 'warning');
      return;
    }

    const bodyHtml = `
      <form id="exam-form" novalidate>
        <div class="form-grid">
          <div class="form-group full-span">
            <label class="form-label">Examination Name <span class="req">*</span></label>
            <input class="form-control" name="name" placeholder="e.g. Final Term Examination 2026" value="${S.escHtml(existing ? existing.name : '')}" required />
            <span class="form-error" data-err="name"></span>
          </div>
          <div class="form-group">
            <label class="form-label">Term / Type</label>
            <select class="form-control" name="term">
              ${['Unit Test', 'Mid-Term', 'Final Term', 'Annual Exam', 'Quiz']
                .map((t) => `<option value="${t}" ${existing?.term === t ? 'selected' : ''}>${t}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Class <span class="req">*</span></label>
            <select class="form-control" name="classId" ${existing ? 'disabled' : ''}>
              ${state.classes.map((c) => `<option value="${c.id}" ${existing?.classId === c.id ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))} (${(c.subjects || []).length} subjects)</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Start Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="startDate" value="${S.escHtml(existing ? existing.startDate : S.todayStr())}" required />
          </div>
          <div class="form-group">
            <label class="form-label">End Date <span class="req">*</span></label>
            <input type="date" class="form-control" name="endDate" value="${S.escHtml(existing ? existing.endDate : S.shiftDateStr(7))}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" name="status">
              <option value="Draft" ${existing?.status === 'Draft' ? 'selected' : ''}>Draft</option>
              <option value="Published" ${!existing || existing.status === 'Published' ? 'selected' : ''}>Published</option>
            </select>
          </div>
        </div>
      </form>
    `;

    UI.openModal({
      title: existing ? `Edit Exam — ${existing.name}` : 'Create New Examination',
      bodyHtml,
      footerHtml: `<button type="button" class="btn btn-outline" id="exm-cancel">Cancel</button><button type="button" class="btn btn-primary" id="exm-save">${existing ? 'Update Exam' : 'Create Exam'}</button>`,
      size: 'md',
      onMount: (dialog) => {
        const form = dialog.querySelector('#exam-form');
        dialog.querySelector('#exm-cancel').addEventListener('click', UI.closeModal);
        dialog.querySelector('#exm-save').addEventListener('click', () => {
          UI.clearFormErrors(form);
          const name = form.name.value.trim();
          if (!name) { UI.setFieldError(form, 'name', 'Exam name is required.'); return; }

          if (existing) {
            existing.name = name;
            existing.term = form.term.value;
            existing.startDate = form.startDate.value;
            existing.endDate = form.endDate.value;
            existing.status = form.status.value;
            S.saveState();
            UI.toast(`Updated exam ${name}.`, 'success');
          } else {
            const newId = S.uid('exm');
            state.exams.unshift({
              id: newId,
              name,
              term: form.term.value,
              classId: form.classId.value,
              startDate: form.startDate.value,
              endDate: form.endDate.value,
              status: form.status.value,
              marks: {}
            });
            adminState.exams.selectedExamId = newId;
            S.saveState();
            UI.toast(`Created exam ${name}.`, 'success');
          }
          UI.closeModal();
          window.SMS.refreshUI();
        });
      }
    });
  }

  function computeExamResults(exam) {
    const state = S.getState();
    const cls = getClassById(exam.classId);
    const subjects = cls ? cls.subjects || [] : [];
    const students = state.students.filter((s) => s.classId === exam.classId);
    const passPctThreshold = state.settings.passPercentage || 40;

    const rows = students.map((stu) => {
      const stuMarks = (exam.marks && exam.marks[stu.id]) || {};
      let totalMax = 0;
      let totalObt = 0;
      let failedAny = false;
      subjects.forEach((sub) => {
        const maxM = Number(sub.maxMarks) || 100;
        const passM = Number(sub.passMarks) || Math.round((maxM * passPctThreshold) / 100);
        const obt = stuMarks[sub.id] !== undefined && stuMarks[sub.id] !== '' ? Number(stuMarks[sub.id]) : 0;
        if (obt < passM) failedAny = true;
        totalMax += maxM;
        totalObt += obt;
      });
      const pct = totalMax > 0 ? (totalObt / totalMax) * 100 : 0;
      const g = S.calculateGrade(pct);
      const passed = !failedAny && pct >= passPctThreshold && subjects.length > 0;
      return { stu, totalObt, totalMax, pct, grade: g, passed };
    });

    rows.sort((a, b) => b.pct - a.pct);
    rows.forEach((r, idx) => {
      r.rank = idx + 1;
    });
    return { cls, subjects, rows };
  }

  function openResultCardModal(examId, studentId) {
    const html = window.SMS.print.buildResultCardHtml(examId, studentId);
    UI.openModal({
      title: 'Official Student Result Card',
      subtitle: 'Academic transcript & grade breakdown',
      bodyHtml: html,
      footerHtml: `<button type="button" class="btn btn-outline" id="rc-close">Close</button><button type="button" class="btn btn-primary" id="rc-print"><span class="btn-icon" data-icon="print"></span> Print Result Card</button>`,
      size: 'lg',
      onMount: (dialog) => {
        dialog.querySelector('#rc-close').addEventListener('click', UI.closeModal);
        dialog.querySelector('#rc-print').addEventListener('click', () => window.SMS.print.printHtml(html));
      }
    });
  }

  function renderExams(container) {
    const state = S.getState();
    const exState = adminState.exams;
    if (!exState.selectedExamId && state.exams.length) {
      exState.selectedExamId = state.exams[0].id;
    }
    const selectedExam = state.exams.find((e) => e.id === exState.selectedExamId) || state.exams[0] || null;
    if (selectedExam) exState.selectedExamId = selectedExam.id;

    let tabBody = '';

    if (exState.tab === 'list') {
      tabBody = `
        <div class="card">
          <div class="card-body no-pad">
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Exam Name</th>
                    <th>Term</th>
                    <th>Class</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    state.exams.length
                      ? state.exams
                          .map((ex) => {
                            const cls = getClassById(ex.classId);
                            return `
                              <tr>
                                <td><strong>${S.escHtml(ex.name)}</strong></td>
                                <td><span class="badge badge-sky">${S.escHtml(ex.term)}</span></td>
                                <td>${S.escHtml(cls ? cls.name : '—')} (${cls ? (cls.subjects || []).length : 0} subjects)</td>
                                <td>${S.escHtml(S.formatDate(ex.startDate))} - ${S.escHtml(S.formatDate(ex.endDate))}</td>
                                <td><span class="badge ${ex.status === 'Published' ? 'badge-success' : 'badge-warning'}">${S.escHtml(ex.status)}</span></td>
                                <td>
                                  <div class="row-actions">
                                    <button class="btn btn-primary btn-xs ex-marks-btn" data-id="${ex.id}" type="button">Enter Marks</button>
                                    <button class="btn btn-outline btn-xs ex-res-btn" data-id="${ex.id}" type="button">Results</button>
                                    <button class="btn btn-outline btn-xs ex-edit-btn" data-id="${ex.id}" type="button">${window.SMS.icon('edit')}</button>
                                    <button class="btn btn-danger btn-xs ex-del-btn" data-id="${ex.id}" type="button">${window.SMS.icon('trash')}</button>
                                  </div>
                                </td>
                              </tr>
                            `;
                          })
                          .join('')
                      : '<tr><td colspan="6"><div class="empty-state"><h3>No examinations created</h3><p>Click "Create Exam" to schedule an exam and enter subject marks.</p></div></td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else if (exState.tab === 'marks') {
      if (!selectedExam) {
        tabBody = '<div class="card"><div class="empty-state"><h3>Create an exam first</h3></div></div>';
      } else {
        const cls = getClassById(selectedExam.classId);
        const subjects = cls ? cls.subjects || [] : [];
        const students = state.students.filter((s) => s.classId === selectedExam.classId);

        tabBody = `
          <div class="card">
            <div class="filter-bar">
              <div style="display:flex;align-items:center;gap:8px;">
                <label class="form-label" style="margin:0;">Select Exam:</label>
                <select id="marks-exam-select" class="filter-select">
                  ${state.exams.map((ex) => `<option value="${ex.id}" ${ex.id === selectedExam.id ? 'selected' : ''}>${S.escHtml(ex.name)} (${S.escHtml(getClassById(ex.classId)?.name || '')})</option>`).join('')}
                </select>
              </div>
              <span class="badge badge-sky">${students.length} Students &bull; ${subjects.length} Subjects</span>
              <button id="btn-save-marks" class="btn btn-primary btn-sm" style="margin-left:auto;" type="button">Save All Marks</button>
            </div>
            <div class="card-body no-pad">
              <div class="table-responsive">
                <table class="data-table" id="marks-entry-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      ${subjects.map((sub) => `<th style="text-align:center;">${S.escHtml(sub.name)}<br/><span style="font-weight:400;opacity:0.8;">(Max ${sub.maxMarks})</span></th>`).join('')}
                      <th style="text-align:center;">Total</th>
                      <th style="text-align:center;">%</th>
                      <th style="text-align:center;">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${
                      students.length && subjects.length
                        ? students
                            .map((stu) => {
                              const stuMarks = (selectedExam.marks && selectedExam.marks[stu.id]) || {};
                              let maxT = 0;
                              let obtT = 0;
                              const cells = subjects
                                .map((sub) => {
                                  const maxM = Number(sub.maxMarks) || 100;
                                  const val = stuMarks[sub.id] !== undefined ? stuMarks[sub.id] : 0;
                                  maxT += maxM;
                                  obtT += Number(val) || 0;
                                  return `<td style="text-align:center;min-width:95px;">
                                    <input type="number" min="0" max="${maxM}" class="form-control mark-input" data-stu="${stu.id}" data-sub="${sub.id}" data-max="${maxM}" value="${val}" style="text-align:center;padding:6px 8px;" />
                                  </td>`;
                                })
                                .join('');
                              const pct = maxT > 0 ? ((obtT / maxT) * 100).toFixed(1) : '0.0';
                              const g = S.calculateGrade(pct);
                              return `
                                <tr data-stu-row="${stu.id}">
                                  <td>
                                    <span class="cell-primary">${S.escHtml(stu.name)}</span>
                                    <span class="cell-sub">${S.escHtml(stu.studentId)} (${S.escHtml(stu.section)})</span>
                                  </td>
                                  ${cells}
                                  <td style="text-align:center;"><strong class="row-total">${obtT} / ${maxT}</strong></td>
                                  <td style="text-align:center;"><strong class="row-pct">${pct}%</strong></td>
                                  <td style="text-align:center;"><span class="badge ${g.badge} row-grade">${g.grade}</span></td>
                                </tr>
                              `;
                            })
                            .join('')
                        : `<tr><td colspan="${subjects.length + 4}"><div class="empty-state"><h3>No students or subjects found</h3><p>Ensure ${cls ? cls.name : 'this class'} has subjects and enrolled students.</p></div></td></tr>`
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }
    } else {
      // Results & Report Cards
      if (!selectedExam) {
        tabBody = '<div class="card"><div class="empty-state"><h3>Create an exam first</h3></div></div>';
      } else {
        const { cls, rows } = computeExamResults(selectedExam);
        tabBody = `
          <div class="card">
            <div class="filter-bar">
              <div style="display:flex;align-items:center;gap:8px;">
                <label class="form-label" style="margin:0;">Select Exam:</label>
                <select id="res-exam-select" class="filter-select">
                  ${state.exams.map((ex) => `<option value="${ex.id}" ${ex.id === selectedExam.id ? 'selected' : ''}>${S.escHtml(ex.name)} (${S.escHtml(getClassById(ex.classId)?.name || '')})</option>`).join('')}
                </select>
              </div>
              <span class="badge badge-navy">${cls ? cls.name : ''} &bull; ${rows.filter((r) => r.passed).length} Passed / ${rows.length} Total</span>
            </div>
            <div class="card-body no-pad">
              <div class="table-responsive">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Section</th>
                      <th>Total Marks</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Result</th>
                      <th>Result Card</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${
                      rows.length
                        ? rows
                            .map(
                              (r) => `
                            <tr>
                              <td><strong>#${r.rank}</strong></td>
                              <td><span class="badge badge-navy">${S.escHtml(r.stu.studentId)}</span></td>
                              <td><strong>${S.escHtml(r.stu.name)}</strong></td>
                              <td>${S.escHtml(r.stu.section)}</td>
                              <td>${r.totalObt} / ${r.totalMax}</td>
                              <td><strong>${r.pct.toFixed(2)}%</strong></td>
                              <td><span class="badge ${r.grade.badge}">${r.grade.grade}</span></td>
                              <td><span class="badge ${r.passed ? 'badge-success' : 'badge-danger'}">${r.passed ? 'PASS' : 'FAIL'}</span></td>
                              <td>
                                <button class="btn btn-outline btn-xs btn-view-rc" data-stu="${r.stu.id}" type="button">
                                  ${window.SMS.icon('print')} Result Card
                                </button>
                              </td>
                            </tr>`
                            )
                            .join('')
                        : '<tr><td colspan="9"><div class="empty-state"><h3>No students in this class</h3></div></td></tr>'
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }
    }

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Examination &amp; Results</h2>
          <p>Create exams, record subject marks, compute grades, and generate printable result cards</p>
        </div>
        <div class="module-actions">
          <button id="btn-create-exam" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="plus"></span> Create Exam
          </button>
        </div>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${exState.tab === 'list' ? 'active' : ''}" data-tab="list" type="button">Examinations (${state.exams.length})</button>
        <button class="tab-btn ${exState.tab === 'marks' ? 'active' : ''}" data-tab="marks" type="button">Enter Subject Marks</button>
        <button class="tab-btn ${exState.tab === 'results' ? 'active' : ''}" data-tab="results" type="button">Results &amp; Report Cards</button>
      </div>
      ${tabBody}
    `;

    document.getElementById('btn-create-exam')?.addEventListener('click', () => openExamModal(null));
    container.querySelectorAll('.tab-btn').forEach((b) =>
      b.addEventListener('click', () => {
        exState.tab = b.dataset.tab;
        renderExams(container);
      })
    );

    if (exState.tab === 'list') {
      container.querySelectorAll('.ex-marks-btn').forEach((b) =>
        b.addEventListener('click', () => {
          exState.selectedExamId = b.dataset.id;
          exState.tab = 'marks';
          renderExams(container);
        })
      );
      container.querySelectorAll('.ex-res-btn').forEach((b) =>
        b.addEventListener('click', () => {
          exState.selectedExamId = b.dataset.id;
          exState.tab = 'results';
          renderExams(container);
        })
      );
      container.querySelectorAll('.ex-edit-btn').forEach((b) => b.addEventListener('click', () => openExamModal(b.dataset.id)));
      container.querySelectorAll('.ex-del-btn').forEach((b) =>
        b.addEventListener('click', async () => {
          const ex = state.exams.find((x) => x.id === b.dataset.id);
          if (!ex) return;
          const ok = await UI.confirmDialog({
            title: 'Delete Examination',
            message: `Delete "${ex.name}" and all recorded marks for it?`,
            confirmText: 'Delete Exam'
          });
          if (!ok) return;
          state.exams = state.exams.filter((x) => x.id !== ex.id);
          if (exState.selectedExamId === ex.id) exState.selectedExamId = '';
          S.saveState();
          UI.toast(`Deleted exam ${ex.name}.`, 'success');
          window.SMS.refreshUI();
        })
      );
    } else if (exState.tab === 'marks' && selectedExam) {
      document.getElementById('marks-exam-select')?.addEventListener('change', (e) => {
        exState.selectedExamId = e.target.value;
        renderExams(container);
      });

      const table = document.getElementById('marks-entry-table');
      table?.querySelectorAll('.mark-input').forEach((inp) => {
        inp.addEventListener('input', () => {
          const maxM = Number(inp.dataset.max) || 100;
          let v = Number(inp.value);
          if (v < 0) inp.value = 0;
          if (v > maxM) inp.value = maxM;

          const row = inp.closest('tr');
          let sumObt = 0;
          let sumMax = 0;
          row.querySelectorAll('.mark-input').forEach((cellInp) => {
            sumMax += Number(cellInp.dataset.max) || 100;
            sumObt += Math.max(0, Number(cellInp.value) || 0);
          });
          const pct = sumMax > 0 ? (sumObt / sumMax) * 100 : 0;
          const g = S.calculateGrade(pct);
          row.querySelector('.row-total').textContent = `${sumObt} / ${sumMax}`;
          row.querySelector('.row-pct').textContent = `${pct.toFixed(1)}%`;
          const badge = row.querySelector('.row-grade');
          badge.textContent = g.grade;
          badge.className = `badge ${g.badge} row-grade`;
        });
      });

      document.getElementById('btn-save-marks')?.addEventListener('click', () => {
        selectedExam.marks = selectedExam.marks || {};
        table?.querySelectorAll('.mark-input').forEach((inp) => {
          const stuId = inp.dataset.stu;
          const subId = inp.dataset.sub;
          const maxM = Number(inp.dataset.max) || 100;
          const val = Math.min(maxM, Math.max(0, Number(inp.value) || 0));
          if (!selectedExam.marks[stuId]) selectedExam.marks[stuId] = {};
          selectedExam.marks[stuId][subId] = val;
        });
        S.saveState();
        UI.toast(`Saved all marks for ${selectedExam.name}.`, 'success');
      });
    } else if (exState.tab === 'results' && selectedExam) {
      document.getElementById('res-exam-select')?.addEventListener('change', (e) => {
        exState.selectedExamId = e.target.value;
        renderExams(container);
      });
      container.querySelectorAll('.btn-view-rc').forEach((b) =>
        b.addEventListener('click', () => openResultCardModal(selectedExam.id, b.dataset.stu))
      );
    }

    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     9. REPORTS MODULE
     ======================================================================== */
  function renderReports(container) {
    const state = S.getState();
    const r = adminState.reports;
    if (!r.examId && state.exams.length) r.examId = state.exams[0].id;

    let reportControls = '';
    let reportSummary = '';
    let reportTableHtml = '';
    let reportTitle = '';
    let reportSubtitle = '';
    let csvExportFn = null;

    if (r.tab === 'students') {
      reportTitle = 'Student Directory Report';
      const rows = state.students.filter((s) => {
        if (r.classId && s.classId !== r.classId) return false;
        if (r.status && s.status !== r.status) return false;
        return true;
      });
      const males = rows.filter((s) => s.gender === 'Male').length;
      const females = rows.filter((s) => s.gender === 'Female').length;
      reportSubtitle = `Total Students: ${rows.length} (Male: ${males}, Female: ${females})`;

      reportControls = `
        <select id="rep-stu-class" class="filter-select">
          <option value="">All Classes</option>
          ${state.classes.map((c) => `<option value="${c.id}" ${r.classId === c.id ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
        </select>
        <select id="rep-stu-status" class="filter-select">
          <option value="">All Status</option>
          <option value="Active" ${r.status === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Inactive" ${r.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
          <option value="Graduated" ${r.status === 'Graduated' ? 'selected' : ''}>Graduated</option>
        </select>
      `;

      reportTableHtml = `
        <table class="data-table light-head" id="rep-active-table">
          <thead><tr><th>ID</th><th>Student Name</th><th>Father Name</th><th>Class / Sec</th><th>Gender</th><th>Phone</th><th>Admitted</th><th>Status</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((s) => {
                      const c = getClassById(s.classId);
                      return `<tr>
                        <td><strong>${S.escHtml(s.studentId)}</strong></td>
                        <td>${S.escHtml(s.name)}</td>
                        <td>${S.escHtml(s.fatherName)}</td>
                        <td>${S.escHtml(c ? c.name : '—')} (${S.escHtml(s.section)})</td>
                        <td>${S.escHtml(s.gender)}</td>
                        <td>${S.escHtml(s.phone)}</td>
                        <td>${S.escHtml(S.formatDate(s.admissionDate))}</td>
                        <td>${S.escHtml(s.status)}</td>
                      </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="8" style="text-align:center;padding:24px;">No matching records.</td></tr>'
            }
          </tbody>
        </table>
      `;
      csvExportFn = () => {
        S.downloadCsv(
          `student-report-${S.todayStr()}.csv`,
          ['Student ID', 'Name', 'Father Name', 'Class', 'Section', 'Gender', 'Phone', 'Admission Date', 'Status'],
          rows.map((s) => [s.studentId, s.name, s.fatherName, getClassById(s.classId)?.name || '', s.section, s.gender, s.phone, s.admissionDate, s.status])
        );
      };
    } else if (r.tab === 'attendance') {
      reportTitle = 'Attendance Summary Report';
      reportSubtitle = `Month: ${r.month}`;
      const students = state.students.filter((s) => !r.classId || s.classId === r.classId);
      const rows = students.map((stu) => {
        let p = 0, l = 0, a = 0;
        Object.keys(state.attendance).forEach((key) => {
          if (!key.startsWith(`${r.month}-`)) return;
          const rec = state.attendance[key]?.[stu.id];
          if (!rec) return;
          if (rec.status === 'present') p++;
          else if (rec.status === 'late') l++;
          else if (rec.status === 'absent') a++;
        });
        const total = p + l + a;
        const pct = total > 0 ? Math.round(((p + l) / total) * 100) : 0;
        return { stu, p, l, a, total, pct };
      });

      reportControls = `
        <select id="rep-att-class" class="filter-select">
          <option value="">All Classes</option>
          ${state.classes.map((c) => `<option value="${c.id}" ${r.classId === c.id ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
        </select>
        <input id="rep-att-month" type="month" class="filter-input" value="${S.escHtml(r.month)}" />
      `;

      reportTableHtml = `
        <table class="data-table light-head" id="rep-active-table">
          <thead><tr><th>Student ID</th><th>Student Name</th><th>Class</th><th>Present</th><th>Late</th><th>Absent</th><th>Marked Days</th><th>Attendance %</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((row) => {
                      const c = getClassById(row.stu.classId);
                      return `<tr>
                        <td><strong>${S.escHtml(row.stu.studentId)}</strong></td>
                        <td>${S.escHtml(row.stu.name)}</td>
                        <td>${S.escHtml(c ? c.name : '—')} (${S.escHtml(row.stu.section)})</td>
                        <td style="color:var(--success);font-weight:700;">${row.p}</td>
                        <td style="color:var(--warning);font-weight:700;">${row.l}</td>
                        <td style="color:var(--danger);font-weight:700;">${row.a}</td>
                        <td>${row.total}</td>
                        <td><strong>${row.pct}%</strong></td>
                      </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="8" style="text-align:center;padding:24px;">No students found.</td></tr>'
            }
          </tbody>
        </table>
      `;
      csvExportFn = () => {
        S.downloadCsv(
          `attendance-report-${r.month}.csv`,
          ['Student ID', 'Name', 'Class', 'Section', 'Present', 'Late', 'Absent', 'Marked Days', 'Attendance %'],
          rows.map((x) => [x.stu.studentId, x.stu.name, getClassById(x.stu.classId)?.name || '', x.stu.section, x.p, x.l, x.a, x.total, `${x.pct}%`])
        );
      };
    } else if (r.tab === 'fees') {
      reportTitle = 'Fee Collection & Dues Report';
      const rows = state.fees.filter((f) => {
        const stu = getStudentById(f.studentId);
        if (r.classId && (!stu || stu.classId !== r.classId)) return false;
        const t = S.getFeeTotals(f);
        if (r.feeFilter === 'pending' && t.balance <= 0) return false;
        if (r.feeFilter === 'paid' && t.balance > 0) return false;
        return true;
      });
      let sumNet = 0, sumPaid = 0, sumBal = 0;
      rows.forEach((f) => {
        const t = S.getFeeTotals(f);
        sumNet += t.netAmount;
        sumPaid += t.paid;
        sumBal += t.balance;
      });
      reportSubtitle = `Net Billed: ${S.formatMoney(sumNet)} | Collected: ${S.formatMoney(sumPaid)} | Pending Dues: ${S.formatMoney(sumBal)}`;

      reportControls = `
        <select id="rep-fee-class" class="filter-select">
          <option value="">All Classes</option>
          ${state.classes.map((c) => `<option value="${c.id}" ${r.classId === c.id ? 'selected' : ''}>${S.escHtml(formatClassLabel(c))}</option>`).join('')}
        </select>
        <select id="rep-fee-status" class="filter-select">
          <option value="all" ${r.feeFilter === 'all' ? 'selected' : ''}>All Invoices</option>
          <option value="pending" ${r.feeFilter === 'pending' ? 'selected' : ''}>Pending Dues Only</option>
          <option value="paid" ${r.feeFilter === 'paid' ? 'selected' : ''}>Fully Paid Only</option>
        </select>
      `;

      reportTableHtml = `
        <table class="data-table light-head" id="rep-active-table">
          <thead><tr><th>Invoice #</th><th>Student</th><th>Class</th><th>Title</th><th>Net Amount</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((f) => {
                      const stu = getStudentById(f.studentId);
                      const c = stu ? getClassById(stu.classId) : null;
                      const t = S.getFeeTotals(f);
                      return `<tr>
                        <td><strong>${S.escHtml(f.invoiceNo)}</strong></td>
                        <td>${S.escHtml(stu ? stu.name : '—')} (${S.escHtml(stu ? stu.studentId : '')})</td>
                        <td>${S.escHtml(c ? formatClassLabel(c, stu?.section) : '—')}</td>
                        <td>${S.escHtml(f.title)}</td>
                        <td>${S.escHtml(S.formatMoney(t.netAmount))}</td>
                        <td style="color:var(--success);font-weight:600;">${S.escHtml(S.formatMoney(t.paid))}</td>
                        <td style="color:${t.balance > 0 ? 'var(--danger)' : 'var(--text-muted)'};font-weight:600;">${S.escHtml(S.formatMoney(t.balance))}</td>
                        <td>${t.status}</td>
                      </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="8" style="text-align:center;padding:24px;">No fee records match filter.</td></tr>'
            }
          </tbody>
        </table>
      `;
      csvExportFn = () => {
        S.downloadCsv(
          `fee-report-${S.todayStr()}.csv`,
          ['Invoice #', 'Student ID', 'Student Name', 'Title', 'Net Amount', 'Paid', 'Pending Balance', 'Status'],
          rows.map((f) => {
            const stu = getStudentById(f.studentId);
            const t = S.getFeeTotals(f);
            return [f.invoiceNo, stu?.studentId || '', stu?.name || '', f.title, t.netAmount, t.paid, t.balance, t.status];
          })
        );
      };
    } else {
      // Examination Report
      reportTitle = 'Examination Merit & Performance Report';
      const exam = state.exams.find((e) => e.id === r.examId) || state.exams[0] || null;
      reportControls = `
        <select id="rep-exam-select" class="filter-select">
          ${state.exams.map((ex) => `<option value="${ex.id}" ${exam && ex.id === exam.id ? 'selected' : ''}>${S.escHtml(ex.name)} (${S.escHtml(getClassById(ex.classId)?.name || '')})</option>`).join('')}
        </select>
      `;

      if (exam) {
        const { cls, rows } = computeExamResults(exam);
        const passed = rows.filter((x) => x.passed).length;
        const avgPct = rows.length ? (rows.reduce((s, x) => s + x.pct, 0) / rows.length).toFixed(1) : '0.0';
        reportSubtitle = `${exam.name} (${cls ? cls.name : ''}) | Appeared: ${rows.length} | Passed: ${passed} | Class Avg: ${avgPct}%`;
        reportTableHtml = `
          <table class="data-table light-head" id="rep-active-table">
            <thead><tr><th>Rank</th><th>Student ID</th><th>Student Name</th><th>Section</th><th>Obtained</th><th>Total</th><th>%</th><th>Grade</th><th>Status</th></tr></thead>
            <tbody>
              ${rows
                .map(
                  (x) => `
                <tr>
                  <td><strong>#${x.rank}</strong></td>
                  <td>${S.escHtml(x.stu.studentId)}</td>
                  <td><strong>${S.escHtml(x.stu.name)}</strong></td>
                  <td>${S.escHtml(x.stu.section)}</td>
                  <td>${x.totalObt}</td>
                  <td>${x.totalMax}</td>
                  <td><strong>${x.pct.toFixed(2)}%</strong></td>
                  <td><strong>${x.grade.grade}</strong></td>
                  <td style="color:${x.passed ? 'var(--success)' : 'var(--danger)'};font-weight:700;">${x.passed ? 'PASS' : 'FAIL'}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        `;
        csvExportFn = () => {
          S.downloadCsv(
            `exam-report-${exam.name.replace(/\s+/g, '-')}.csv`,
            ['Rank', 'Student ID', 'Name', 'Section', 'Obtained', 'Max Marks', 'Percentage', 'Grade', 'Result'],
            rows.map((x) => [x.rank, x.stu.studentId, x.stu.name, x.stu.section, x.totalObt, x.totalMax, `${x.pct.toFixed(2)}%`, x.grade.grade, x.passed ? 'PASS' : 'FAIL'])
          );
        };
      } else {
        reportTableHtml = '<div class="empty-state"><h3>No exams available</h3></div>';
      }
    }

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Reports Center</h2>
          <p>Generate, export CSV, and print official student, attendance, fee, and examination reports</p>
        </div>
        <div class="module-actions">
          <button id="btn-rep-csv" class="btn btn-outline" type="button">
            <span class="btn-icon" data-icon="download"></span> Export CSV
          </button>
          <button id="btn-rep-print" class="btn btn-primary" type="button">
            <span class="btn-icon" data-icon="print"></span> Print Report
          </button>
        </div>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${r.tab === 'students' ? 'active' : ''}" data-tab="students" type="button">Student Reports</button>
        <button class="tab-btn ${r.tab === 'attendance' ? 'active' : ''}" data-tab="attendance" type="button">Attendance Reports</button>
        <button class="tab-btn ${r.tab === 'fees' ? 'active' : ''}" data-tab="fees" type="button">Fee Reports</button>
        <button class="tab-btn ${r.tab === 'exams' ? 'active' : ''}" data-tab="exams" type="button">Examination Reports</button>
      </div>

      <div class="card">
        <div class="filter-bar">
          ${reportControls}
          <span class="badge badge-sky" style="margin-left:auto;">${S.escHtml(reportSubtitle)}</span>
        </div>
        <div class="card-body no-pad">
          <div class="table-responsive">
            ${reportTableHtml}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('.tab-btn').forEach((b) =>
      b.addEventListener('click', () => {
        r.tab = b.dataset.tab;
        renderReports(container);
      })
    );

    document.getElementById('rep-stu-class')?.addEventListener('change', (e) => { r.classId = e.target.value; renderReports(container); });
    document.getElementById('rep-stu-status')?.addEventListener('change', (e) => { r.status = e.target.value; renderReports(container); });
    document.getElementById('rep-att-class')?.addEventListener('change', (e) => { r.classId = e.target.value; renderReports(container); });
    document.getElementById('rep-att-month')?.addEventListener('change', (e) => { r.month = e.target.value || S.todayStr().slice(0, 7); renderReports(container); });
    document.getElementById('rep-fee-class')?.addEventListener('change', (e) => { r.classId = e.target.value; renderReports(container); });
    document.getElementById('rep-fee-status')?.addEventListener('change', (e) => { r.feeFilter = e.target.value; renderReports(container); });
    document.getElementById('rep-exam-select')?.addEventListener('change', (e) => { r.examId = e.target.value; renderReports(container); });

    document.getElementById('btn-rep-csv')?.addEventListener('click', () => {
      if (csvExportFn) {
        csvExportFn();
        UI.toast('Report exported to CSV.', 'success');
      }
    });
    document.getElementById('btn-rep-print')?.addEventListener('click', () => {
      const tbl = document.getElementById('rep-active-table')?.outerHTML || '';
      const html = window.SMS.print.buildReportPrintHtml(reportTitle, reportSubtitle, tbl, reportSummary);
      window.SMS.print.printHtml(html);
    });

    window.SMS.hydrateIcons(container);
  }

  /* ========================================================================
     10. SETTINGS & BACKUP MODULE
     ======================================================================== */
  function renderSettings(container) {
    const state = S.getState();
    const st = state.settings;
    let currentLogo = st.logo || '';
    const storageBytes = new Blob([localStorage.getItem(S.STORAGE_KEY) || '']).size;
    const storageKb = (storageBytes / 1024).toFixed(1);

    container.innerHTML = `
      <div class="module-header">
        <div class="module-header-left">
          <h2>Settings &amp; Data Backup</h2>
          <p>Configure institute branding, academic session, software thresholds, and JSON backup/restore</p>
        </div>
      </div>

      <div class="settings-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Institute &amp; Software Settings</h3>
              <p class="card-subtitle">Displayed across dashboard, receipts, report cards, and printed reports</p>
            </div>
          </div>
          <div class="card-body">
            <form id="settings-form" novalidate>
              <div class="form-group" style="margin-bottom:16px;">
                <label class="form-label">Institute Logo</label>
                <div class="photo-upload-box">
                  <img id="set-logo-preview" class="photo-preview" src="${S.escHtml(currentLogo || 'assets/logo.svg')}" alt="Logo" style="border-radius:12px;" />
                  <div class="photo-upload-actions">
                    <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                      <span class="btn-icon" data-icon="upload"></span> Upload Logo
                      <input id="set-logo-input" type="file" accept="image/*" class="hidden" />
                    </label>
                    <button id="set-logo-reset" type="button" class="btn btn-ghost btn-sm">Use Default Crest</button>
                  </div>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-group full-span">
                  <label class="form-label">Institute Name <span class="req">*</span></label>
                  <input class="form-control" name="instituteName" value="${S.escHtml(st.instituteName)}" required />
                  <span class="form-error" data-err="instituteName"></span>
                </div>
                <div class="form-group full-span">
                  <label class="form-label">Tagline / Motto</label>
                  <input class="form-control" name="tagline" value="${S.escHtml(st.tagline)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Academic Session <span class="req">*</span></label>
                  <input class="form-control" name="session" placeholder="e.g. 2026-2027" value="${S.escHtml(st.session)}" required />
                  <span class="form-error" data-err="session"></span>
                </div>
                <div class="form-group">
                  <label class="form-label">Student ID Prefix</label>
                  <input class="form-control" name="studentIdPrefix" value="${S.escHtml(st.studentIdPrefix)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Currency Symbol (PKR / Rs.)</label>
                  <input class="form-control" name="currency" value="${S.escHtml(st.currency)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Phone Number</label>
                  <input class="form-control" name="phone" value="${S.escHtml(st.phone)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Official Email</label>
                  <input type="email" class="form-control" name="email" value="${S.escHtml(st.email)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Pass Percentage (%)</label>
                  <input type="number" min="1" max="95" class="form-control" name="passPercentage" value="${S.escHtml(st.passPercentage)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Attendance Target (%)</label>
                  <input type="number" min="1" max="100" class="form-control" name="attendanceTarget" value="${S.escHtml(st.attendanceTarget)}" />
                </div>
                <div class="form-group full-span">
                  <label class="form-label">Institute Address</label>
                  <input class="form-control" name="address" value="${S.escHtml(st.address)}" />
                </div>
              </div>

              <div style="margin-top:18px;display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">Save Settings</button>
              </div>
            </form>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Backup &amp; Restore (JSON)</h3>
                <p class="card-subtitle">All data is stored locally in your browser (${storageKb} KB used)</p>
              </div>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
              <p style="margin:0;font-size:13px;color:var(--text-secondary);">
                Export a complete JSON backup file to move data between computers or safeguard records before clearing browser data.
              </p>
              <button id="btn-export-json" class="btn btn-primary" type="button">
                <span class="btn-icon" data-icon="download"></span> Export Full JSON Backup
              </button>
              <label class="btn btn-outline" style="cursor:pointer;">
                <span class="btn-icon" data-icon="upload"></span> Import / Restore from JSON File
                <input id="input-import-json" type="file" accept=".json,application/json" class="hidden" />
              </label>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Demo Data &amp; Reset</h3>
                <p class="card-subtitle">Manage sample school records</p>
              </div>
            </div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
              <button id="btn-load-demo" class="btn btn-sky" type="button">
                <span class="btn-icon" data-icon="refresh"></span> Load Sample Demo Records
              </button>
              <button id="btn-clear-all" class="btn btn-danger" type="button">
                <span class="btn-icon" data-icon="trash"></span> Clear All School Records
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const logoInput = document.getElementById('set-logo-input');
    const logoPrev = document.getElementById('set-logo-preview');
    logoInput?.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        currentLogo = await S.fileToCompressedDataURL(file, 220, 0.85);
        logoPrev.src = currentLogo;
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });
    document.getElementById('set-logo-reset')?.addEventListener('click', () => {
      currentLogo = '';
      if (logoInput) logoInput.value = '';
      logoPrev.src = 'assets/logo.svg';
    });

    const form = document.getElementById('settings-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      UI.clearFormErrors(form);
      const instituteName = form.instituteName.value.trim();
      const session = form.session.value.trim();
      let valid = true;
      if (!instituteName) { UI.setFieldError(form, 'instituteName', 'Institute name is required.'); valid = false; }
      if (!session) { UI.setFieldError(form, 'session', 'Academic session is required.'); valid = false; }
      if (!valid) return;

      const rawCurr = form.currency.value.trim();
      const safeCurrency = !rawCurr || rawCurr === '$' ? 'Rs. ' : (rawCurr.endsWith(' ') ? rawCurr : rawCurr + ' ');
      Object.assign(state.settings, {
        instituteName,
        tagline: form.tagline.value.trim(),
        session,
        studentIdPrefix: form.studentIdPrefix.value.trim().toUpperCase() || 'BFIS',
        currency: safeCurrency,
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        passPercentage: Math.min(95, Math.max(1, Number(form.passPercentage.value) || 40)),
        attendanceTarget: Math.min(100, Math.max(1, Number(form.attendanceTarget.value) || 75)),
        address: form.address.value.trim(),
        logo: currentLogo
      });
      S.saveState();
      UI.toast('Saved software and institute settings.', 'success');
      window.SMS.refreshUI();
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      S.exportJsonBackup();
      UI.toast('Exported complete JSON backup.', 'success');
    });

    document.getElementById('input-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students) || !Array.isArray(parsed.classes)) {
            throw new Error('Invalid backup file structure.');
          }
          const ok = await UI.confirmDialog({
            title: 'Restore Backup Data',
            message: `Restore backup containing ${parsed.students.length} students, ${parsed.teachers?.length || 0} teachers, and ${parsed.classes.length} classes? Current data will be replaced.`,
            confirmText: 'Restore Now',
            confirmClass: 'btn-primary',
            tone: 'warning'
          });
          if (!ok) return;
          S.replaceState(parsed);
          UI.toast('Backup restored successfully!', 'success');
          window.SMS.refreshUI();
        } catch (err) {
          UI.toast(`Restore failed: ${err.message}`, 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-load-demo')?.addEventListener('click', async () => {
      const ok = await UI.confirmDialog({
        title: 'Load Sample Demo Records',
        message: 'Replace current records with realistic sample students, teachers, classes, attendance, fees, exams, and timetable?',
        confirmText: 'Load Demo Data',
        confirmClass: 'btn-primary',
        tone: 'warning'
      });
      if (!ok) return;
      S.replaceState(window.SMS.buildDemoData());
      UI.toast('Sample demo records loaded.', 'success');
      window.SMS.refreshUI();
    });

    document.getElementById('btn-clear-all')?.addEventListener('click', async () => {
      const ok = await UI.confirmDialog({
        title: 'Clear All School Data',
        message: 'This will permanently delete all students, teachers, classes, attendance, fees, exams, and timetables from LocalStorage. Export a backup first if needed.',
        confirmText: 'Clear Everything'
      });
      if (!ok) return;
      const clean = S.createEmptyState();
      clean.settings = { ...state.settings };
      S.replaceState(clean);
      UI.toast('All school records cleared.', 'info');
      window.SMS.refreshUI();
    });

    window.SMS.hydrateIcons(container);
  }

  window.SMS.modulesAdmin = {
    renderFees,
    renderExams,
    renderReports,
    renderSettings
  };
})();
