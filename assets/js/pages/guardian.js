import '../mode.js';
import '../components/site-header.js';
import '../components/site-footer.js';
import { initReveal } from '../lib/reveal.js';
import { wireRegistrationForm } from '../lib/registration-form.js';

initReveal();

document.querySelectorAll('.join-form').forEach(wireRegistrationForm);
