/* ==========================================================================
   Modal, Confirmation Dialog & Toast UI Helpers
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  let confirmResolver = null;

  function toast(message, type = 'info', duration = 3400) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <span>${window.SMS.store.escHtml(message)}</span>
      <button type="button" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:16px;line-height:1;" aria-label="Dismiss">&times;</button>
    `;
    const closeBtn = el.querySelector('button');
    const dismiss = () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
    closeBtn.addEventListener('click', dismiss);
    container.appendChild(el);
    setTimeout(dismiss, duration);
  }

  function openModal({ title, subtitle = '', bodyHtml = '', footerHtml = '', size = 'md', onMount = null }) {
    const overlay = document.getElementById('modal-overlay');
    const dialog = document.getElementById('modal-dialog');
    const titleEl = document.getElementById('modal-title');
    const subEl = document.getElementById('modal-subtitle');
    const bodyEl = document.getElementById('modal-body');
    const footerEl = document.getElementById('modal-footer');

    dialog.className = `modal-dialog modal-${size}`;
    titleEl.textContent = title;
    if (subtitle) {
      subEl.textContent = subtitle;
      subEl.classList.remove('hidden');
    } else {
      subEl.classList.add('hidden');
    }

    bodyEl.innerHTML = bodyHtml;
    if (footerHtml) {
      footerEl.innerHTML = footerHtml;
      footerEl.classList.remove('hidden');
    } else {
      footerEl.innerHTML = '';
      footerEl.classList.add('hidden');
    }

    overlay.classList.remove('hidden');
    window.SMS.hydrateIcons(dialog);
    if (typeof onMount === 'function') {
      onMount(dialog);
    }
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.add('hidden');
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    if (body) body.innerHTML = '';
    if (footer) {
      footer.innerHTML = '';
      footer.classList.add('hidden');
    }
  }

  function confirmDialog({ title = 'Confirm Delete', message = 'Are you sure?', confirmText = 'Delete', confirmClass = 'btn-danger', tone = 'danger' }) {
    return new Promise((resolve) => {
      confirmResolver = resolve;
      const overlay = document.getElementById('confirm-overlay');
      const iconWrap = document.getElementById('confirm-icon-wrap');
      const okBtn = document.getElementById('confirm-ok-btn');
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      okBtn.textContent = confirmText;
      okBtn.className = `btn ${confirmClass}`;
      iconWrap.className = `confirm-icon ${tone}`;
      overlay.classList.remove('hidden');
    });
  }

  function resolveConfirm(result) {
    const overlay = document.getElementById('confirm-overlay');
    overlay.classList.add('hidden');
    if (confirmResolver) {
      confirmResolver(result);
      confirmResolver = null;
    }
  }

  function bindGlobalModalEvents() {
    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
    document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    });
    document.getElementById('confirm-cancel-btn')?.addEventListener('click', () => resolveConfirm(false));
    document.getElementById('confirm-ok-btn')?.addEventListener('click', () => resolveConfirm(true));
    document.getElementById('confirm-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'confirm-overlay') resolveConfirm(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const confirmOv = document.getElementById('confirm-overlay');
        if (confirmOv && !confirmOv.classList.contains('hidden')) {
          resolveConfirm(false);
          return;
        }
        closeModal();
      }
    });
  }

  function setFieldError(form, fieldName, msg) {
    const input = form.querySelector(`[name="${fieldName}"]`);
    const errEl = form.querySelector(`[data-err="${fieldName}"]`);
    if (input) input.classList.toggle('invalid', Boolean(msg));
    if (errEl) errEl.textContent = msg || '';
  }

  function clearFormErrors(form) {
    form.querySelectorAll('.form-control.invalid').forEach((el) => el.classList.remove('invalid'));
    form.querySelectorAll('.form-error').forEach((el) => {
      el.textContent = '';
    });
  }

  function isValidEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }

  function isValidPhone(val) {
    return /^[+\d\s().-]{7,20}$/.test(val);
  }

  window.SMS.ui = {
    toast,
    openModal,
    closeModal,
    confirmDialog,
    bindGlobalModalEvents,
    setFieldError,
    clearFormErrors,
    isValidEmail,
    isValidPhone
  };
  window.SMS.toast = toast;
})();
