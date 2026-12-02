// Instagram and Facebook captions (text unchanged from the board demo).
import { tk } from '../lib/format.js';

function hashtag(s) {
  return '#' + s.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
}

export function captionIG(l) {
  const areaTags = l.area.split(',').map((s) => s.trim()).filter(Boolean).map(hashtag).join(' ');
  return '📌 TUTOR WANTED · ' + l.code + '\n\n' +
    '🎓 ' + l.grade + ' · ' + l.curriculum + '\n' +
    '📚 ' + l.subjects.join(', ') + '\n' +
    '📍 ' + l.area + (l.mode === 'Online' ? ' (online)' : '') + '\n' +
    '🗓 ' + l.days + ' days/week\n' +
    '💰 ' + tk(l.fee) + '/month\n' +
    '👤 Tutor: ' + l.gender + '\n' +
    (l.notes ? '📝 ' + l.notes + '\n' : '') +
    '\nInterested? Apply on the board at freelinktuition.com with code ' + l.code + ', or DM us the code.\n\n' +
    'Tutors pay 0% commission and no media fee. You keep every taka you earn.\n\n' +
    '#FreeLinkTuition #NoMediaFee #TuitionDhaka #HomeTutor #TutorWanted ' + areaTags;
}

export function captionFB(l) {
  return 'TUTOR WANTED · ' + l.code + '\n\n' +
    'Class: ' + l.grade + ' · ' + l.curriculum + '\n' +
    'Subjects: ' + l.subjects.join(', ') + '\n' +
    'Area: ' + l.area + (l.mode === 'Online' ? ' (online)' : '') + '\n' +
    'Days: ' + l.days + ' per week\n' +
    'Salary: ' + tk(l.fee) + ' per month\n' +
    'Tutor preference: ' + l.gender + '\n' +
    (l.notes ? 'Note: ' + l.notes + '\n' : '') +
    '\nHow to apply: comment "' + l.code + '" below or apply at freelinktuition.com. We’ll call shortlisted tutors.\n\n' +
    'Tutors: no media fee, no commission, ever. 🙌';
}
