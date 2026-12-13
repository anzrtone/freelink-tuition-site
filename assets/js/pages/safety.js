import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { safetyHtml } from '../lib/safety.js';

document.getElementById('safety').innerHTML = safetyHtml();
