import type { ChartSlice } from "../services/chart-data.js";
import { chartColor } from "../services/chart-data.js";

export function renderBarChart(
  labels: string[],
  values: number[],
  options?: { title?: string; valuePrefix?: string }
): string {
  const max = Math.max(...values, 1);
  const w = 420;
  const h = 220;
  const padL = 40;
  const padB = 36;
  const padT = 16;
  const chartW = w - padL - 16;
  const chartH = h - padB - padT;
  const barGap = 8;
  const barW = Math.max(12, (chartW - barGap * (labels.length + 1)) / Math.max(labels.length, 1));

  const bars = labels
    .map((label, i) => {
      const v = values[i] ?? 0;
      const barH = (v / max) * chartH;
      const x = padL + barGap + i * (barW + barGap);
      const y = padT + chartH - barH;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="#0FA4AF" class="chart-bar">
          <title>${escapeXml(label)}: ${options?.valuePrefix ?? ""}${v}</title>
        </rect>
        <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" class="chart-label">${escapeXml(label)}</text>
      `;
    })
    .join("");

  const empty =
    values.every((v) => v === 0)
      ? `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" class="chart-empty">No data yet</text>`
      : "";

  return `
    <div class="chart-wrap">
      ${options?.title ? `<p class="chart-subtitle">${escapeXml(options.title)}</p>` : ""}
      <svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="Bar chart">
        ${bars}
        ${empty}
        <line x1="${padL}" y1="${padT + chartH}" x2="${w - 8}" y2="${padT + chartH}" stroke="#024950" />
      </svg>
    </div>
  `;
}

export function renderPieChart(slices: ChartSlice[], options?: { title?: string }): string {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) {
    return `
      <div class="chart-wrap">
        ${options?.title ? `<p class="chart-subtitle">${escapeXml(options.title)}</p>` : ""}
        <p class="chart-empty">No data yet</p>
      </div>
    `;
  }

  const cx = 100;
  const cy = 100;
  const r = 72;
  let angle = -Math.PI / 2;
  const paths: string[] = [];

  slices.forEach((slice, i) => {
    const portion = slice.value / total;
    const sweep = portion * Math.PI * 2;
    const x1 = cx + r * Math.cos(angle);
    const y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle);
    const y2 = cy + r * Math.sin(angle);
    const large = sweep > Math.PI ? 1 : 0;
    const color = slice.color ?? chartColor(i);
    paths.push(
      `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z" fill="${color}">
        <title>${escapeXml(slice.label)}: ${slice.value}</title>
      </path>`
    );
  });

  const legend = slices
    .map((slice, i) => {
      const pct = ((slice.value / total) * 100).toFixed(1);
      const color = slice.color ?? chartColor(i);
      return `<li><span class="chart-legend-dot" style="background:${color}"></span>${escapeXml(slice.label)} <span class="chart-legend-val">${pct}%</span></li>`;
    })
    .join("");

  return `
    <div class="chart-wrap chart-wrap-pie">
      ${options?.title ? `<p class="chart-subtitle">${escapeXml(options.title)}</p>` : ""}
      <div class="chart-pie-row">
        <svg viewBox="0 0 200 200" class="chart-svg chart-svg-pie" role="img" aria-label="Pie chart">
          ${paths.join("")}
        </svg>
        <ul class="chart-legend">${legend}</ul>
      </div>
    </div>
  `;
}

export function renderChartsSection(html: string): string {
  return `<div class="charts-grid">${html}</div>`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
