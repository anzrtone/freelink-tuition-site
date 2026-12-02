// 1080x1350 Instagram card, drawn on a <canvas> (layout and colours from the board demo).
import { tk } from '../lib/format.js';

const W = 1080, H = 1350;

// Card colours in one place. Keep in step with assets/css/tokens.css (ADR-0004).
// Canvas drawing can't read CSS variables reliably, so they are repeated here.
export const CARD_COLOURS = {
  bg: '#1B2A63',          // FreeLink blue (--brand)
  ruling: 'rgba(255,255,255,.035)',
  white: '#FFFFFF',
  accent: '#6FA8FF',      // "TUTOR": 5.60 on navy (the old #141c4d was 1.20, almost invisible)
  panel: '#FFFFFF',
  pillFill: '#EAEDF7',    // --brand-tint
  pillStroke: '#1B2A63',
  label: '#1B2A63',       // 13.48 on white
  text: '#2B3350',
  muted: '#535F76',       // --ink-faint
  divider: '#E6E3DC',
};
const C = CARD_COLOURS;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrapText(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  words.forEach((w) => {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  });
  if (cur) lines.push(cur);
  return lines;
}

function paint(ctx, l) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.ruling; ctx.lineWidth = 2;
  for (let y = 40; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = C.white; ctx.font = '700 34px Poppins'; ctx.textAlign = 'right'; ctx.fillText('TUTORS PAY NOTHING', W - 80, 130);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.accent; ctx.font = '800 132px Poppins'; ctx.fillText('TUTOR', 92, 320);
  ctx.fillStyle = C.white; ctx.font = '800 148px Poppins'; ctx.fillText('WANTED', 88, 470);
  ctx.fillStyle = C.panel; roundRect(ctx, 60, 540, 960, 700, 44); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = C.pillStroke; ctx.fillStyle = C.pillFill; roundRect(ctx, 110, 590, 860, 96, 48); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = C.label; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(172, 632, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(187, 647); ctx.lineTo(204, 664); ctx.stroke();
  ctx.fillStyle = C.label; ctx.font = '700 42px Poppins'; ctx.fillText(l.code, 234, 652);
  ctx.fillStyle = C.muted; ctx.font = '400 30px Poppins'; ctx.textAlign = 'right';
  ctx.fillText(l.mode === 'Online' ? 'online' : 'home tuition', 930, 650); ctx.textAlign = 'left';

  const cur = l.curriculum;
  const gradeSuffix = cur.indexOf('English Medium') === 0 ? ' (' + cur.replace('English Medium ', '').replace(/[()]/g, '') + ')' : cur === 'English Version' ? ' (EV)' : '';
  const rows = [
    ['Grade', l.grade + gradeSuffix],
    ['Subject(s)', l.subjects.join(', ')],
    ['Location', l.area],
    ['Days', l.days + ' days/week · ' + (l.gender === 'Any' ? 'any tutor' : l.gender.toLowerCase())],
    ['Fees', tk(l.fee) + '/month'],
  ];
  let y = 760; const x = 110; const maxW = 860;
  rows.forEach((r, i) => {
    ctx.font = '700 40px Poppins'; const lw = ctx.measureText(r[0] + ': ').width;
    ctx.font = '400 40px Poppins'; let lines = wrapText(ctx, r[1], maxW - lw);
    if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] = lines[1].replace(/.{0,3}$/, '…'); }
    ctx.fillStyle = C.label; ctx.font = '700 40px Poppins'; ctx.fillText(r[0] + ':', x, y);
    ctx.fillStyle = C.text; ctx.font = '400 40px Poppins';
    lines.forEach((t, j) => ctx.fillText(t, x + lw, y + j * 50));
    y += lines.length * 50;
    if (i < rows.length - 1) { ctx.strokeStyle = C.divider; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(970, y - 14); ctx.stroke(); y += 44; }
  });
  ctx.fillStyle = C.white; ctx.font = '600 32px Poppins'; ctx.textAlign = 'center';
  ctx.fillText('Apply at freelinktuition.com · code ' + l.code, W / 2, 1302); ctx.textAlign = 'left';
}

/** l = { code, grade, curriculum, subjects[], area, days, fee, gender, mode } */
export function drawCard(canvas, l) {
  const ctx = canvas.getContext('2d');
  const go = () => paint(ctx, l);
  if (document.fonts && document.fonts.load) {
    return Promise.all([
      document.fonts.load('800 100px Poppins'), document.fonts.load('700 40px Poppins'),
      document.fonts.load('400 40px Poppins'), document.fonts.load('600 32px Poppins'),
    ]).then(go, go);
  }
  go();
  return Promise.resolve();
}

export function downloadCard(canvas, code) {
  const a = document.createElement('a');
  a.download = 'freelink-' + code + '.png';
  a.href = canvas.toDataURL('image/png');
  document.body.appendChild(a); a.click(); a.remove();
}
