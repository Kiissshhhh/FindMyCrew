
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';

import { getAuth } from 'firebase-admin/auth';

// Load Firebase service account credentials from the local secrets folder.
const serviceAccountPath = join(
  process.cwd(),
  'secrets',
  'firebase-service-account.json'
);

const serviceAccount = JSON.parse(
  readFileSync(serviceAccountPath, 'utf8')
);

// Prevent duplicate Firebase initialisation.
const firebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: cert(serviceAccount),
    });

// Export Firebase Authentication for backend token verification.
export const adminAuth = getAuth(firebaseApp);
