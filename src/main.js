import { styleText } from './styles/index.js';
import { isPlayerPage } from './utils/url.js';
import { createApplication } from './views/app/index.js';

const application = createApplication({ styleText });
// The player's menus must be ready before the site makes its player. Every other page is read once it is there.
if (isPlayerPage() || document.readyState !== 'loading') application.start();
else document.addEventListener('DOMContentLoaded', () => setTimeout(application.start), { once: true });
