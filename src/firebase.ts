import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);

// Initialize Analytics if measurementId is present
export const analytics = firebaseConfig.measurementId ? getAnalytics(app) : null;

// Error Handling Spec for Firestore Operations
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Connection to Firestore
async function testConnection() {
  try {
    console.log("Testing Firestore connection...");
    console.log("Project ID:", firebaseConfig.projectId);
    console.log("Database ID:", (firebaseConfig as any).firestoreDatabaseId || '(default)');
    
    // Attempt to fetch a non-existent document just to test connectivity
    await getDocFromServer(doc(db, '_connection_test_', 'ping'));
    console.log("Firestore connection test: Reachable (Document not found is expected)");
  } catch (error: any) {
    if (error.code === 'permission-denied') {
      console.log("Firestore connection test: Reachable (Server responded with permission-denied, which confirms connectivity)");
      return;
    }
    
    console.error("Firestore connection test failed!");
    console.error("Error Code:", error.code);
    console.error("Error Message:", error.message);
    
    if (error.message.includes('the client is offline')) {
      console.error("DIAGNOSIS: The Firestore client cannot reach the Google servers.");
      console.error("POSSIBLE CAUSES:");
      console.error("1. Firestore is not enabled in the Firebase Console (Build > Firestore Database).");
      console.error("2. The Cloud Firestore API is disabled in the Google Cloud Console.");
      console.error("3. You are behind a firewall/proxy that blocks Firestore traffic.");
    }
  }
}

testConnection();
