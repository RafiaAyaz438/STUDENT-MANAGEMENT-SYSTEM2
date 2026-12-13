/* ==========================================================================
   Zero-Dependency HiDPI Canvas Charting Engine (100% Offline)
   ========================================================================== */
window.SMS = window.SMS || {};

(function () {
  function setupCanvas(canvas) {
    const parent = canvas.parentElement;
    const width = Math.max(260, parent ? parent.clientWidth : 400);
    const height = Math.max(200, parent ? parent.clientHeight : 260);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function ensureTooltip(container) {
    let tip = container.querySelector('.chart-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tooltip';
      Object.assign(tip.style, {
        position: 'absolute',
        pointerEvents: 'none',
        background: '#0a192f',
        color: '#ffffff',
        padding: '6px 10px',
        borderRadius: '6px',
        fontSize: '12px',
        lineHeight: '1.35',
        boxShadow: '0 6px 16px rgba(6,19,37,0.28)',
        border: '1px solid rgba(56,189,248,0.35)',
        opacity: '0',
        transition: 'opacity 0.12s ease',
        zIndex: '20',
        whiteSpace: 'nowrap'
      });
      container.appendChild(tip);
    }
    return tip;
  }

  function roundRectTop(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Renders a grouped bar chart for multi-series categorical data.
   * config: { labels: [], datasets: [{ label, color, data: [] }] }
   */
  function renderBarChart(canvas, config) {
    if (!canvas) return;
    const container = canvas.parentElement;
    const tip = ensureTooltip(container);
    const { ctx, width, height } = setupCanvas(canvas);

    const pad = { top: 34, right: 16, bottom: 36, left: 38 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const labels = config.labels || [];
    const datasets = config.datasets || [];
    const allVals = datasets.flatMap((d) => d.data);
    const maxVal = Math.max(4, ...allVals);
    const stepCount = 4;
    const yCeiling = Math.ceil(maxVal / stepCount) * stepCount;

    const hitBoxes = [];

    function draw(hoverIdx) {
      ctx.clearRect(0, 0, width, height);

      // Legend at top right
      let legX = width - pad.right;
      ctx.font = '600 11.5px Segoe UI, sans-serif';
      for (let i = datasets.length - 1; i >= 0; i--) {
        const ds = datasets[i];
        const textW = ctx.measureText(ds.label).width;
        legX -= textW + 18;
        ctx.fillStyle = ds.color;
        ctx.beginPath();
        ctx.arc(legX + 5, 13, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillText(ds.label, legX + 14, 17);
        legX -= 12;
      }

      // Horizontal grid lines & Y axis labels
      ctx.font = '11px Segoe UI, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= stepCount; i++) {
        const val = Math.round((yCeiling / stepCount) * i);
        const y = pad.top + plotH - (plotH * i) / stepCount;
        ctx.strokeStyle = i === 0 ? '#cbd5e1' : '#f1f5f9';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.fillText(String(val), pad.left - 8, y);
      }

      if (!labels.length) {
        ctx.fillStyle = '#64748b';
        ctx.textAlign = 'center';
        ctx.fillText('No attendance records yet', width / 2, height / 2);
        return;
      }

      hitBoxes.length = 0;
      const groupW = plotW / labels.length;
      const barGap = 4;
      const maxBarW = 20;
      const dsCount = Math.max(1, datasets.length);
      const barW = Math.min(maxBarW, Math.max(6, (groupW * 0.68 - barGap * (dsCount - 1)) / dsCount));
      const totalGroupBarsW = barW * dsCount + barGap * (dsCount - 1);

      labels.forEach((lbl, gIdx) => {
        const groupStartX = pad.left + gIdx * groupW + (groupW - totalGroupBarsW) / 2;

        if (hoverIdx === gIdx) {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
          ctx.fillRect(pad.left + gIdx * groupW + 2, pad.top, groupW - 4, plotH);
        }

        datasets.forEach((ds, dIdx) => {
          const v = Number(ds.data[gIdx]) || 0;
          const barH = (v / yCeiling) * plotH;
          const x = groupStartX + dIdx * (barW + barGap);
          const y = pad.top + plotH - barH;
          ctx.fillStyle = ds.color;
          roundRectTop(ctx, x, y, barW, barH, 4);
        });

        hitBoxes.push({
          idx: gIdx,
          x1: pad.left + gIdx * groupW,
          x2: pad.left + (gIdx + 1) * groupW,
          label: lbl
        });

        // X Axis label
        ctx.fillStyle = hoverIdx === gIdx ? '#0a192f' : '#475569';
        ctx.font = hoverIdx === gIdx ? '700 11.5px Segoe UI, sans-serif' : '11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(lbl, pad.left + gIdx * groupW + groupW / 2, pad.top + plotH + 10);
      });
    }

    draw(-1);

    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (my < pad.top || my > pad.top + plotH) {
        tip.style.opacity = '0';
        draw(-1);
        return;
      }
      const hit = hitBoxes.find((b) => mx >= b.x1 && mx <= b.x2);
      if (!hit) {
        tip.style.opacity = '0';
        draw(-1);
        return;
      }
      draw(hit.idx);
      const lines = datasets.map(
        (ds) =>
          `<div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:${ds.color};display:inline-block;"></span>${ds.label}: <strong>${ds.data[hit.idx] || 0}</strong></div>`
      );
      tip.innerHTML = `<div style="font-weight:700;margin-bottom:3px;color:#7dd3fc;">${hit.label}</div>${lines.join('')}`;
      tip.style.opacity = '1';
      const tipX = Math.min(width - tip.offsetWidth - 8, Math.max(8, mx + 12));
      const tipY = Math.max(8, my - tip.offsetHeight - 10);
      tip.style.left = `${tipX}px`;
      tip.style.top = `${tipY}px`;
    };

    canvas.onmouseleave = () => {
      tip.style.opacity = '0';
      draw(-1);
    };
  }

  /**
   * Renders a clean Doughnut chart with center metric & legend.
   * config: { items: [{ label, value, color }], centerTitle, centerValue }
   */
  function renderDoughnutChart(canvas, config) {
    if (!canvas) return;
    const container = canvas.parentElement;
    const tip = ensureTooltip(container);
    const { ctx, width, height } = setupCanvas(canvas);

    const items = (config.items || []).filter((i) => i.value > 0);
    const total = items.reduce((s, i) => s + i.value, 0);

    const cx = Math.min(width * 0.36, 130);
    const cy = height / 2;
    const outerR = Math.min(cx - 14, cy - 16, 86);
    const innerR = outerR * 0.62;

    const slices = [];

    function draw(hoverIdx) {
      ctx.clearRect(0, 0, width, height);

      if (total === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
      } else {
        slices.length = 0;
        let startAngle = -Math.PI / 2;
        items.forEach((item, idx) => {
          const angle = (item.value / total) * Math.PI * 2;
          const endAngle = startAngle + angle;
          const rOut = hoverIdx === idx ? outerR + 5 : outerR;

          ctx.beginPath();
          ctx.arc(cx, cy, rOut, startAngle, endAngle);
          ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
          ctx.closePath();
          ctx.fillStyle = item.color;
          ctx.fill();

          // White slice separator
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

          slices.push({ idx, startAngle, endAngle, item });
          startAngle = endAngle;
        });
      }

      // Center Label
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0a192f';
      ctx.font = '800 20px Segoe UI, sans-serif';
      ctx.fillText(config.centerValue || '0%', cx, cy - 6);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.fillText(config.centerTitle || 'Rate', cx, cy + 14);

      // Right-hand Legend
      const legItems = config.items || [];
      const legX = cx + outerR + 28;
      let legY = Math.max(28, cy - (legItems.length * 36) / 2);

      ctx.textAlign = 'left';
      legItems.forEach((item) => {
        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(legX, legY, 12, 12, 3) : ctx.fillRect(legX, legY, 12, 12);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = '600 12.5px Segoe UI, sans-serif';
        ctx.fillText(item.label, legX + 18, legY + 6);

        ctx.fillStyle = '#64748b';
        ctx.font = '11.5px Segoe UI, sans-serif';
        ctx.fillText(`${item.value} (${pct}%)`, legX + 18, legY + 22);
        legY += 40;
      });
    }

    draw(-1);

    canvas.onmousemove = (e) => {
      if (total === 0) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < innerR || dist > outerR + 8) {
        tip.style.opacity = '0';
        draw(-1);
        return;
      }
      let ang = Math.atan2(dy, dx);
      if (ang < -Math.PI / 2) ang += Math.PI * 2;
      const found = slices.find((s) => ang >= s.startAngle && ang <= s.endAngle);
      if (!found) {
        tip.style.opacity = '0';
        draw(-1);
        return;
      }
      draw(found.idx);
      const pct = Math.round((found.item.value / total) * 100);
      tip.innerHTML = `<strong>${found.item.label}</strong>: ${found.item.value} (${pct}%)`;
      tip.style.opacity = '1';
      tip.style.left = `${Math.min(width - tip.offsetWidth - 8, mx + 12)}px`;
      tip.style.top = `${Math.max(8, my - 30)}px`;
    };

    canvas.onmouseleave = () => {
      tip.style.opacity = '0';
      draw(-1);
    };
  }

  window.SMS.charts = {
    renderBarChart,
    renderDoughnutChart
  };
})();
