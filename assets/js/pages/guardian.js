import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { wireRegistrationForm } from '../lib/registration-form.js';

document.querySelectorAll('.join-form').forEach(wireRegistrationForm);
