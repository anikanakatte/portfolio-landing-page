// POST /api/contact: validates the contact form and emails it. Setup is described in docs/CONTENT.md.
import { createContactHandler } from '../lib/contact.mjs';

export default createContactHandler();

export const config = {
  path: '/api/contact',
  // Per visitor: 5 attempts a minute, then Netlify answers 429 without running the function.
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
