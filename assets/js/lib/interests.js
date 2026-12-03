// "I'm interested" submit. Live behaviour = what index.html did:
//   1) insert { post_id, tutor_name, tutor_phone } into post_interests
//   2) POST form=interest to the Apps Script (email notification; failure here doesn't undo step 1)
// Mock mode: logs both and only touches the local mock store.
import { isMock } from '../mode.js';
import { INTERESTS_TABLE } from '../config.js';
import { insertInterest } from './supabase.js';
import { sendToAppsScript } from './apps-script.js';
import * as mock from './mock-store.js';

export async function submitInterest({ postId, subjectText, name, phone, tutorProfileId = null }) {
  const row = { post_id: postId, tutor_name: name, tutor_phone: phone };
  if (tutorProfileId) row.tutor_profile_id = tutorProfileId; // logged-in tutor (accounts); never sent while ACCOUNTS_LIVE is off
  if (isMock) {
    console.info('[mock] Supabase insert NOT sent', { table: INTERESTS_TABLE, row });
    await mock.addInterest(row);
  } else {
    await insertInterest(row);
  }
  try {
    await sendToAppsScript({ form: 'interest', 'Tutor name': name, 'Tutor phone': phone, 'Post subject': subjectText, 'Post ID': postId });
  } catch (err) {
    console.warn('Interest saved, but the email notification failed', err);
  }
}
