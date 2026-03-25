import express from 'express';
import { createServer as createViteServer } from 'vite';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import Stripe from 'stripe';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { CloudBuildClient } from '@google-cloud/cloudbuild';
import { Storage } from '@google-cloud/storage';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const initializeFirebaseAdmin = () => {
  if (admin.apps.length > 0) return admin.app();

  const projectId = firebaseConfig.projectId;
  const credentialsJson = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;

  if (credentialsJson) {
    try {
      const cert = JSON.parse(credentialsJson);
      console.log('Initializing Firebase Admin with provided service account credentials');
      return admin.initializeApp({
        credential: admin.credential.cert(cert),
        projectId
      });
    } catch (e) {
      console.error('Failed to parse GOOGLE_APPLICATION_CREDENTIALS_JSON, falling back to default credentials', e);
    }
  }

  console.log('Initializing Firebase Admin with default credentials for project:', projectId);
  return admin.initializeApp({
    projectId
  });
};

initializeFirebaseAdmin();

const firestore = getFirestore(firebaseConfig.firestoreDatabaseId);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Health check endpoint to test Firestore connection
  app.get('/api/health', async (req, res) => {
    try {
      const testDoc = await firestore.collection('health').doc('check').get();
      res.json({ 
        status: 'ok', 
        firestore: 'connected', 
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId 
      });
    } catch (e: any) {
      console.error('Firestore Health Check Failed:', e);
      res.status(500).json({ 
        status: 'error', 
        message: e.message,
        code: e.code,
        details: e.details
      });
    }
  });

  // WebSocket connection handling
  const clients = new Map<string, Set<WebSocket>>(); // userId -> Set of WebSockets

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    if (token) {
      try {
        const decoded = await admin.auth().verifyIdToken(token);
        if (decoded && decoded.uid) {
          if (!clients.has(decoded.uid)) {
            clients.set(decoded.uid, new Set());
          }
          clients.get(decoded.uid)!.add(ws);
          
          ws.on('close', () => {
            const userClients = clients.get(decoded.uid);
            if (userClients) {
              userClients.delete(ws);
              if (userClients.size === 0) {
                clients.delete(decoded.uid);
              }
            }
          });
        }
      } catch (e) {
        console.error('WebSocket auth failed', e);
        ws.close();
      }
    }
  });

  const broadcastToUser = (userId: string, data: any) => {
    const userClients = clients.get(userId);
    if (userClients) {
      userClients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(data));
        }
      });
    }
  };

  const createNotification = async (userId: string, title: string, message: string, type: string = 'info') => {
    try {
      await firestore.collection('notifications').add({
        user_id: userId,
        title,
        message,
        type,
        is_read: false,
        created_at: admin.firestore.FieldValue.serverTimestamp()
      });
      broadcastToUser(userId, { type: 'NOTIFICATION', title, message, notificationType: type });
    } catch (e) {
      console.error('Failed to create notification', e);
    }
  };

  // --- Middleware for Auth ---
  const authenticate = async (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      let decoded;
      try {
        decoded = await admin.auth().verifyIdToken(token);
      } catch (authError: any) {
        console.error('Auth Token Verification Failed:', authError.message);
        return res.status(401).json({ error: 'Invalid token' });
      }

      let userDoc;
      try {
        userDoc = await firestore.collection('users').doc(decoded.uid).get();
      } catch (firestoreError: any) {
        console.error('Firestore Admin Access Failed:', firestoreError.message);
        // Include the actual error message in development or for debugging
        return res.status(500).json({ 
          error: 'Database access error', 
          details: firestoreError.message 
        });
      }

      if (!userDoc.exists) return res.status(401).json({ error: 'User not found' });
      req.user = { id: decoded.uid, ...userDoc.data() };
      next();
    } catch (e: any) {
      console.error('General Auth Middleware Error:', e.message);
      return res.status(401).json({ error: 'Authentication failed' });
    }
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if (req.user?.is_admin !== true) return res.status(403).json({ error: 'Forbidden' });
    next();
  };

  // --- Stripe Integration ---
  app.post('/api/create-checkout-session', authenticate, async (req: any, res) => {
    const { planId } = req.body;
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: 'Stripe is not configured' });
    if (!process.env.APP_URL) return res.status(503).json({ error: 'APP_URL is not configured' });

    const plans: Record<string, { name: string; price: number }> = {
      basic: { name: 'Basic Plan', price: 700 }, // $7.00
      pro: { name: 'Pro Plan', price: 1000 } // $10.00
    };

    const plan = plans[planId];
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: plan.name,
              },
              unit_amount: plan.price,
              recurring: {
                interval: 'month',
              },
            },
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${process.env.APP_URL}/dashboard?payment=success`,
        cancel_url: `${process.env.APP_URL}/dashboard?payment=cancel`,
        client_reference_id: req.user.id,
        metadata: {
          planId,
          userId: req.user.id
        }
      });

      res.json({ url: session.url });
    } catch (e: any) {
      console.error('Stripe session error', e);
      res.status(500).json({ error: 'Failed to create checkout session' });
    }
  });

  app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const stripe = getStripe();
    if (!stripe) return res.status(503).send('Stripe not configured');

    const sig = req.headers['stripe-signature'];
    let event;

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error('STRIPE_WEBHOOK_SECRET is not set');
      return res.status(500).send('Webhook secret not configured');
    }

    try {
      event = stripe.webhooks.constructEvent(req.body, sig!, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err: any) {
      console.error('Webhook signature verification failed', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;
      const planId = session.metadata?.planId;

      if (userId && planId) {
        try {
          await firestore.collection('users').doc(userId).update({ plan: planId });
          await createNotification(userId, 'Plan Upgraded!', `Your account has been upgraded to the ${planId.toUpperCase()} plan.`, 'success');
        } catch (e) {
          console.error('Failed to update user plan via webhook', e);
        }
      }
    } else if (event.type === 'customer.subscription.updated') {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata.userId;
      const planId = subscription.metadata.planId;
      if (userId && planId) {
        try {
          await firestore.collection('users').doc(userId).update({ plan: planId });
        } catch (e) {
          console.error('Failed to update user plan via webhook', e);
        }
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata.userId;
      if (userId) {
        try {
          await firestore.collection('users').doc(userId).update({ plan: 'free' });
        } catch (e) {
          console.error('Failed to update user plan via webhook', e);
        }
      }
    }

    res.json({ received: true });
  });

  // --- App Routes ---
  app.get('/api/apps', authenticate, async (req: any, res) => {
    try {
      const snapshot = await firestore.collection('apps').where('user_id', '==', req.user.id).get();
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(apps);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch apps' });
    }
  });

  app.get('/api/apps/:id', authenticate, async (req: any, res) => {
    try {
      const doc = await firestore.collection('apps').doc(req.params.id).get();
      if (!doc.exists || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'App not found' });
      }
      res.json({ id: doc.id, ...doc.data() });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch app' });
    }
  });

  app.post('/api/apps', authenticate, async (req: any, res) => {
    const { name, url, ...rest } = req.body;
    try {
      const docRef = await firestore.collection('apps').add({
        user_id: req.user.id,
        name,
        url,
        ...rest,
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        updated_at: admin.firestore.FieldValue.serverTimestamp()
      });
      res.json({ id: docRef.id });
    } catch (e) {
      res.status(500).json({ error: 'Failed to create app' });
    }
  });

  app.put('/api/apps/:id', authenticate, async (req: any, res) => {
    const { id, user_id, created_at, updated_at, ...updates } = req.body;
    try {
      const docRef = firestore.collection('apps').doc(req.params.id);
      const doc = await docRef.get();
      if (!doc.exists || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'App not found' });
      }
      await docRef.update({
        ...updates,
        updated_at: admin.firestore.FieldValue.serverTimestamp()
      });
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update app' });
    }
  });

  app.delete('/api/apps/:id', authenticate, async (req: any, res) => {
    try {
      const docRef = firestore.collection('apps').doc(req.params.id);
      const doc = await docRef.get();
      if (!doc.exists || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'App not found' });
      }
      await docRef.delete();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete app' });
    }
  });

  // --- Notification Routes ---
  app.get('/api/notifications', authenticate, async (req: any, res) => {
    try {
      const snapshot = await firestore.collection('notifications')
        .where('user_id', '==', req.user.id)
        .orderBy('created_at', 'desc')
        .limit(50)
        .get();
      const notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(notifications);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch notifications' });
    }
  });

  app.put('/api/notifications/:id/read', authenticate, async (req: any, res) => {
    try {
      const docRef = firestore.collection('notifications').doc(req.params.id);
      const doc = await docRef.get();
      if (!doc.exists || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Notification not found' });
      }
      await docRef.update({ is_read: true });
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update notification' });
    }
  });

  app.put('/api/notifications/read-all', authenticate, async (req: any, res) => {
    try {
      const snapshot = await firestore.collection('notifications')
        .where('user_id', '==', req.user.id)
        .where('is_read', '==', false)
        .get();
      const batch = firestore.batch();
      snapshot.docs.forEach(doc => {
        batch.update(doc.ref, { is_read: true });
      });
      await batch.commit();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update notifications' });
    }
  });

  // --- Build Routes ---
  app.get('/api/builds', authenticate, async (req: any, res) => {
    try {
      const snapshot = await firestore.collection('builds')
        .where('user_id', '==', req.user.id)
        .orderBy('created_at', 'desc')
        .get();
      const builds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(builds);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch builds' });
    }
  });

  app.post('/api/builds', authenticate, async (req: any, res) => {
    const { app_id, platform, version_tag, version_code } = req.body;
    if (!app_id) return res.status(400).json({ error: 'Invalid app_id' });

    try {
      const appDoc = await firestore.collection('apps').doc(app_id).get();
      if (!appDoc.exists || appDoc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'App not found or unauthorized' });
      }

      const docRef = await firestore.collection('builds').add({
        app_id,
        user_id: req.user.id,
        platform,
        version_tag,
        version_code,
        status: 'queued',
        progress: 0,
        logs: '',
        created_at: admin.firestore.FieldValue.serverTimestamp()
      });
      
      buildQueue.add(docRef.id, req.user.id);
      res.json({ id: docRef.id });
    } catch (e) {
      res.status(500).json({ error: 'Failed to create build' });
    }
  });

  app.delete('/api/builds/:id', authenticate, async (req: any, res) => {
    try {
      const docRef = firestore.collection('builds').doc(req.params.id);
      const doc = await docRef.get();
      if (!doc.exists || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Build not found or unauthorized' });
      }
      await docRef.delete();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete build' });
    }
  });

  // --- Version Routes ---
  app.get('/api/apps/:id/versions', authenticate, async (req: any, res) => {
    try {
      const snapshot = await firestore.collection('app_versions')
        .where('app_id', '==', req.params.id)
        .where('user_id', '==', req.user.id)
        .orderBy('created_at', 'desc')
        .get();
      const versions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(versions);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch versions' });
    }
  });

  app.post('/api/apps/:id/versions', authenticate, async (req: any, res) => {
    const { build_id, version_tag, config_snapshot } = req.body;
    const app_id = req.params.id;

    try {
      const appDoc = await firestore.collection('apps').doc(app_id).get();
      if (!appDoc.exists || appDoc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'App not found or unauthorized' });
      }

      let finalConfigSnapshot = config_snapshot;
      let download_url = null;

      if (build_id) {
        const buildDoc = await firestore.collection('builds').doc(build_id).get();
        const build = buildDoc.data();
        if (!buildDoc.exists || build?.app_id !== app_id || build?.user_id !== req.user.id || build?.status !== 'completed') {
          return res.status(400).json({ error: 'Only completed builds can be saved as versions with a build link' });
        }
        download_url = build.download_url;
        if (!finalConfigSnapshot) {
          finalConfigSnapshot = JSON.stringify({ id: appDoc.id, ...appDoc.data() });
        }
      }

      if (!finalConfigSnapshot) return res.status(400).json({ error: 'Config snapshot is required' });

      const docRef = await firestore.collection('app_versions').add({
        app_id,
        user_id: req.user.id,
        build_id: build_id || null,
        version_tag,
        config_snapshot: finalConfigSnapshot,
        download_url,
        created_at: admin.firestore.FieldValue.serverTimestamp()
      });

      res.json({ id: docRef.id });
    } catch (e) {
      res.status(500).json({ error: 'Failed to save version' });
    }
  });

  app.delete('/api/apps/:id/versions/:versionId', authenticate, async (req: any, res) => {
    try {
      const docRef = firestore.collection('app_versions').doc(req.params.versionId);
      const doc = await docRef.get();
      if (!doc.exists || doc.data()?.app_id !== req.params.id || doc.data()?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Version not found or unauthorized' });
      }
      await docRef.delete();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete version' });
    }
  });

  app.post('/api/apps/:id/restore/:versionId', authenticate, async (req: any, res) => {
    const { id: app_id, versionId } = req.params;
    try {
      const versionDoc = await firestore.collection('app_versions').doc(versionId).get();
      const version = versionDoc.data();
      if (!versionDoc.exists || version?.app_id !== app_id || version?.user_id !== req.user.id) {
        return res.status(404).json({ error: 'Version not found' });
      }

      const config = JSON.parse(version.config_snapshot);
      const { id, user_id, created_at, updated_at, ...updates } = config;
      
      await firestore.collection('apps').doc(app_id).update({
        ...updates,
        updated_at: admin.firestore.FieldValue.serverTimestamp()
      });
      
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to restore version' });
    }
  });

  // --- Admin Routes ---
  app.get('/api/admin/stats', authenticate, isAdmin, async (req, res) => {
    try {
      const usersCount = (await firestore.collection('users').count().get()).data().count;
      const appsCount = (await firestore.collection('apps').count().get()).data().count;
      const buildsCount = (await firestore.collection('builds').count().get()).data().count;
      
      const recentBuildsSnapshot = await firestore.collection('builds')
        .orderBy('created_at', 'desc')
        .limit(10)
        .get();
      
      const recentBuilds = await Promise.all(recentBuildsSnapshot.docs.map(async doc => {
        const build = doc.data();
        const appDoc = await firestore.collection('apps').doc(build.app_id).get();
        const userDoc = await firestore.collection('users').doc(build.user_id).get();
        return {
          id: doc.id,
          ...build,
          app_name: appDoc.data()?.name || 'Unknown',
          user_email: userDoc.data()?.email || 'Unknown'
        };
      }));
      
      res.json({
        totalUsers: usersCount,
        totalApps: appsCount,
        totalBuilds: buildsCount,
        recentBuilds
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch admin stats' });
    }
  });

  app.get('/api/admin/users', authenticate, isAdmin, async (req, res) => {
    try {
      const snapshot = await firestore.collection('users').get();
      const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(users);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  app.post('/api/admin/users', authenticate, isAdmin, async (req, res) => {
    const { email, password, plan, is_admin } = req.body;
    try {
      const userRecord = await admin.auth().createUser({
        email,
        password,
        emailVerified: true
      });

      await firestore.collection('users').doc(userRecord.uid).set({
        email,
        plan: plan || 'free',
        is_admin: !!is_admin,
        created_at: admin.firestore.FieldValue.serverTimestamp()
      });

      res.json({ id: userRecord.uid, email, plan: plan || 'free', is_admin: !!is_admin });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.put('/api/admin/users/:id/plan', authenticate, isAdmin, async (req, res) => {
    const { plan } = req.body;
    const { id } = req.params;
    try {
      await firestore.collection('users').doc(id).update({ plan });
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update plan' });
    }
  });

  app.delete('/api/admin/users/:id', authenticate, isAdmin, async (req, res) => {
    const { id } = req.params;
    console.log(`[Admin] Attempting to delete user ${id}`);
    try {
      // 1. Delete from Firebase Auth
      try {
        await admin.auth().deleteUser(id);
        console.log(`[Admin] Deleted user ${id} from Firebase Auth`);
      } catch (authError: any) {
        if (authError.code === 'auth/user-not-found') {
          console.warn(`[Admin] User ${id} not found in Firebase Auth, proceeding with Firestore cleanup`);
        } else {
          console.error(`[Admin] Failed to delete user ${id} from Auth:`, authError);
          throw authError;
        }
      }

      // 2. Delete associated data (apps, builds, versions, notifications)
      const collectionsToCleanup = ['apps', 'builds', 'app_versions', 'notifications'];
      for (const collectionName of collectionsToCleanup) {
        const snapshot = await firestore.collection(collectionName).where('user_id', '==', id).get();
        if (!snapshot.empty) {
          const batch = firestore.batch();
          snapshot.docs.forEach(doc => batch.delete(doc.ref));
          await batch.commit();
          console.log(`[Admin] Deleted ${snapshot.size} documents from ${collectionName} for user ${id}`);
        }
      }

      // 3. Delete from Firestore users collection
      await firestore.collection('users').doc(id).delete();
      console.log(`[Admin] Deleted user ${id} from Firestore users collection`);

      res.json({ success: true });
    } catch (e: any) {
      console.error(`[Admin] Failed to delete user ${id}:`, e);
      res.status(500).json({ error: 'Failed to delete user', details: e.message });
    }
  });

  app.get('/api/admin/apps', authenticate, isAdmin, async (req, res) => {
    try {
      const snapshot = await firestore.collection('apps').get();
      const apps = await Promise.all(snapshot.docs.map(async doc => {
        const app = doc.data();
        const userDoc = await firestore.collection('users').doc(app.user_id).get();
        return {
          id: doc.id,
          ...app,
          user_email: userDoc.data()?.email || 'Unknown'
        };
      }));
      res.json(apps);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch apps' });
    }
  });

  // --- Build Simulation ---
  class BuildQueue {
    private queue: { buildId: string; userId: string; createdAt: number }[] = [];
    private isProcessing = false;

    add(buildId: string, userId: string) {
      this.queue.push({ buildId, userId, createdAt: Date.now() });
      this.processNext();
    }

    private async processNext() {
      if (this.isProcessing || this.queue.length === 0) return;
      
      this.isProcessing = true;
      const next = this.queue.shift()!;
      
      try {
        await simulateBuild(next.buildId, next.userId);
      } catch (e) {
        console.error('Queue processing error', e);
      } finally {
        this.isProcessing = false;
        this.processNext();
      }
    }
  }

  const buildQueue = new BuildQueue();
  const cbClient = new CloudBuildClient();
  const storage = new Storage();

  async function simulateBuild(buildId: string, userId: string) {
    console.log(`[Build] Starting build ${buildId} for user ${userId}`);
    const buildRef = firestore.collection('builds').doc(buildId);
    
    try {
      console.log(`[Build] Fetching build document ${buildId}...`);
      const buildDoc = await buildRef.get();
      const buildData = buildDoc.data();
      if (!buildDoc.exists || !buildData) {
        console.error(`[Build] Build ${buildId} not found`);
        return;
      }

      console.log(`[Build] Fetching app document ${buildData.app_id}...`);
      const appDoc = await firestore.collection('apps').doc(buildData.app_id).get();
      const appData = appDoc.data();
      if (!appDoc.exists || !appData) {
        console.error(`[Build] App ${buildData.app_id} not found`);
        return;
      }

      console.log(`[Build] Updating status to building...`);
      await buildRef.update({ 
        status: 'building', 
        progress: 10,
        logs: '[Build] Starting local build process...\n' 
      });

      const androidProjectPath = path.join(__dirname, 'android-project');
      
      // Check if android-project exists, if not clone it
      if (!fs.existsSync(androidProjectPath)) {
        const templateUrl = "https://github.com/S64/web-to-apk.git";
        console.log(`[Build] android-project not found, cloning template from ${templateUrl}...`);
        await buildRef.update({ logs: `[Build] android-project not found, cloning template from ${templateUrl}...\n` });
        
        try {
          await new Promise((resolve, reject) => {
            exec(`git clone --depth 1 --quiet ${templateUrl} ${androidProjectPath}`, (err, stdout, stderr) => {
              if (err) {
                console.error(`[Build] Git clone failed. Exit code: ${err.code}. Stderr: ${stderr}`);
                reject(new Error(`Git clone failed: ${stderr.trim() || err.message}`));
              }
              else resolve(stdout);
            });
          });
        } catch (cloneError: any) {
          // Cleanup on failure to allow retry
          if (fs.existsSync(androidProjectPath)) {
            fs.rmSync(androidProjectPath, { recursive: true, force: true });
          }
          throw cloneError;
        }
      }

      // --- Dynamic URL Update ---
      console.log(`[Build] Updating WEBSITE_URL to ${appData.url}...`);
      await buildRef.update({ logs: `[Build] Updating WEBSITE_URL to ${appData.url}...\n` });
      
      try {
        // Find the file containing WEBSITE_URL
        const findCommand = `grep -rI "WEBSITE_URL" ${androidProjectPath} | cut -d: -f1 | head -n 1`;
        const filePath = await new Promise<string>((resolve, reject) => {
          exec(findCommand, (err, stdout) => {
            if (err) reject(err);
            else resolve(stdout.trim());
          });
        });

        if (filePath && fs.existsSync(filePath)) {
          let content = fs.readFileSync(filePath, 'utf8');
          // Replace the URL
          const updatedContent = content.replace(
            /public static String WEBSITE_URL = ".*";/,
            `public static String WEBSITE_URL = "${appData.url}";`
          );
          fs.writeFileSync(filePath, updatedContent);
          console.log(`[Build] Updated URL in ${filePath}`);
          await buildRef.update({ logs: `[Build] Updated URL in ${filePath}\n` });
        } else {
          console.warn(`[Build] Could not find WEBSITE_URL definition in ${androidProjectPath}`);
          await buildRef.update({ logs: `[Build] WARNING: Could not find WEBSITE_URL definition in project. Using defaults.\n` });
        }
      } catch (updateError: any) {
        console.error(`[Build] Failed to update WEBSITE_URL: ${updateError.message}`);
        await buildRef.update({ logs: `[Build] ERROR: Failed to update WEBSITE_URL: ${updateError.message}\n` });
      }

      console.log(`[Build] Executing gradlew assembleRelease in ${androidProjectPath}`);
      await buildRef.update({ logs: '[Build] Executing gradlew assembleRelease...\n' });

      exec("./gradlew assembleRelease", { cwd: androidProjectPath }, async (err, stdout, stderr) => {
        console.log(stdout);
        console.log(stderr);

        if (err) {
          console.log("BUILD FAILED");
          await buildRef.update({ 
            status: 'failed', 
            logs: `[Build] FAILED\n\nSTDOUT:\n${stdout}\n\nSTDERR:\n${stderr}` 
          });
          await createNotification(userId, 'Build Failed', `Failed to build ${buildId}. Please check logs.`, 'error');
          return;
        }

        console.log("BUILD SUCCESS");
        
        try {
          const bucketName = "ai-studio-bucket-600720462906-us-west1";
          const bucket = storage.bucket(bucketName);
          const apkPath = path.join(androidProjectPath, 'app/build/outputs/apk/release/app-release.apk');
          const destination = `${buildId}/app-release.apk`;

          console.log(`[Build] Uploading APK to gs://${bucketName}/${destination}...`);
          await bucket.upload(apkPath, {
            destination: destination,
            metadata: {
              contentType: 'application/vnd.android.package-archive',
            }
          });

          const url = `https://storage.googleapis.com/ai-studio-bucket-600720462906-us-west1/${buildId}/app-release.apk`;
          
          await buildRef.update({
            status: 'completed',
            progress: 100,
            download_url: url,
            logs: `[Build] SUCCESS\n[Storage] Uploaded to ${url}\n\nSTDOUT:\n${stdout}\n\nSTDERR:\n${stderr}`,
            completed_at: admin.firestore.FieldValue.serverTimestamp()
          });

          broadcastToUser(userId, { 
            type: 'BUILD_UPDATE', 
            buildId, 
            status: 'completed', 
            progress: 100,
            downloadUrl: url
          });

          await createNotification(userId, 'Build Complete', `Your build for ${appData.name} is ready!`, 'success');
        } catch (uploadError: any) {
          console.error('[Build] Upload failed', uploadError);
          await buildRef.update({
            status: 'failed',
            logs: `[Build] SUCCESS but Upload FAILED: ${uploadError.message}\n\nSTDOUT:\n${stdout}`
          });
          await createNotification(userId, 'Upload Failed', `Build succeeded but failed to upload APK.`, 'error');
        }
      });

    } catch (e: any) {
      console.error('Build failed', e);
      await buildRef.update({
        status: 'failed',
        logs: `[Error] Build failed: ${e.message}`
      });
      await createNotification(userId, 'Build Failed', `Failed to build ${buildId}. Please check logs.`, 'error');
    }
  }

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

let stripeClient: Stripe | null = null;
function getStripe() {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      console.warn('STRIPE_SECRET_KEY is not set. Stripe functionality will be disabled.');
      return null;
    }
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

startServer();
