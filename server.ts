import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { INITIAL_SEED_DATA } from './src/data/seedData';
import type {
  AppDatabase,
  AuthUser,
  ControllerBrand,
  FirmwareFile,
  FlashMemoryEntry,
  ForumReply,
  ForumThread,
  UserRole,
} from './src/types';

interface AccountRecord {
  username: string;
  displayName: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function createAccount(username: string, displayName: string, role: UserRole, password: string): AccountRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username,
    displayName,
    role,
    salt,
    passwordHash: hashPassword(password, salt),
  };
}

// Initial user accounts per specification (passwords hashed via scrypt at boot)
const ACCOUNTS: AccountRecord[] = [
  createAccount('Amaxx', 'Amaxx', 'member', process.env.USER_AMAXX_PASSWORD || 'member'),
  createAccount('Esa', 'Esa', 'member', process.env.USER_ESA_PASSWORD || 'member'),
  createAccount('Black', 'Black', 'admin', process.env.ADMIN_BLACK_PASSWORD || 'admin'),
];

function verifyPassword(account: AccountRecord, candidate: string): boolean {
  const candidateHash = hashPassword(candidate, account.salt);
  const expectedBuf = Buffer.from(account.passwordHash, 'hex');
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

function signToken(user: AuthUser): string {
  const payload = {
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      username: string;
      displayName: string;
      role: UserRole;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return {
      username: parsed.username,
      displayName: parsed.displayName,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function loadDatabase(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seeded = structuredClone(INITIAL_SEED_DATA);
    fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as AppDatabase;
    return {
      firmwareFiles: Array.isArray(parsed.firmwareFiles) ? parsed.firmwareFiles : INITIAL_SEED_DATA.firmwareFiles,
      flashMemories: Array.isArray(parsed.flashMemories) ? parsed.flashMemories : INITIAL_SEED_DATA.flashMemories,
      forumThreads: Array.isArray(parsed.forumThreads) ? parsed.forumThreads : INITIAL_SEED_DATA.forumThreads,
      repairGuides: Array.isArray(parsed.repairGuides) ? parsed.repairGuides : INITIAL_SEED_DATA.repairGuides,
    };
  } catch {
    const seeded = structuredClone(INITIAL_SEED_DATA);
    fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

let db: AppDatabase = loadDatabase();

function persistDatabase(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Sesi telah berakhir. Silakan masuk ulang.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Hanya Admin yang dapat melakukan tindakan ini.' });
    return;
  }
  next();
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const usernameInput = cleanText(req.body?.username, 60);
    const passwordInput = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!usernameInput || !passwordInput) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const account = ACCOUNTS.find(
      (acc) => acc.username.toLowerCase() === usernameInput.toLowerCase()
    );
    if (!account || !verifyPassword(account, passwordInput)) {
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }

    const user: AuthUser = {
      username: account.username,
      displayName: account.displayName,
      role: account.role,
    };
    const token = signToken(user);
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.get('/api/data', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json(db);
  });

  app.post('/api/firmware', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const fileName = cleanText(req.body?.fileName, 140);
    const brandRaw = cleanText(req.body?.brand, 20);
    const controllerId = cleanText(req.body?.controllerId, 32).toUpperCase();
    const categoryRaw = cleanText(req.body?.category, 32);
    const version = cleanText(req.body?.version, 32);
    const nandSupport = cleanText(req.body?.nandSupport, 160);
    const fileSize = cleanText(req.body?.fileSize, 32) || '2.50 MB';
    const rawDownloadUrl = cleanText(req.body?.downloadUrl, 300);
    const downloadUrl = /^https:\/\/drive\.google\.com\//i.test(rawDownloadUrl) ? rawDownloadUrl : '';
    const notes = cleanText(req.body?.notes, 500);

    const brand: ControllerBrand | null =
      brandRaw === 'SMI' ? 'SMI' : brandRaw === 'Yeestor' ? 'Yeestor' : null;
    const allowedCategories = ['MPTool', 'Firmware BIN', 'RDT / Pretest'] as const;
    const category = allowedCategories.includes(categoryRaw as (typeof allowedCategories)[number])
      ? (categoryRaw as FirmwareFile['category'])
      : 'MPTool';

    if (!fileName || !brand || !controllerId || !version || !nandSupport) {
      res.status(400).json({ error: 'Nama file, brand, ID controller, versi, dan dukungan NAND wajib diisi.' });
      return;
    }

    const newFile: FirmwareFile = {
      id: `fw-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      fileName,
      brand,
      controllerId,
      category,
      version,
      nandSupport,
      fileSize,
      sha256Short: `${crypto.randomBytes(3).toString('hex')}...${crypto.randomBytes(2).toString('hex')}`,
      releaseDate: new Date().toISOString().slice(0, 10),
      notes: notes || 'Entri arsip yang ditambahkan oleh Admin.',
      addedBy: req.authUser!.username,
      downloadUrl,
      driveViewUrl: downloadUrl,
      status: downloadUrl ? 'Tersedia (Google Drive)' : 'Belum Tersedia di Drive',
    };

    db.firmwareFiles.unshift(newFile);
    persistDatabase();
    res.status(201).json(newFile);
  });

  app.delete('/api/firmware/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanText(req.params.id, 80);
    const before = db.firmwareFiles.length;
    db.firmwareFiles = db.firmwareFiles.filter((f) => f.id !== id);
    if (db.firmwareFiles.length === before) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
      return;
    }
    persistDatabase();
    res.json({ deleted: id });
  });

  app.post('/api/flash-db', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const flashIdHex = cleanText(req.body?.flashIdHex, 40).toUpperCase();
    const vendor = cleanText(req.body?.vendor, 60);
    const partNumber = cleanText(req.body?.partNumber, 80);
    const architecture = cleanText(req.body?.architecture, 80);
    const capacityPerDie = cleanText(req.body?.capacityPerDie, 40);
    const ceCount = cleanText(req.body?.ceCount, 30) || '2 CE';
    const controllersInput = cleanText(req.body?.compatibleControllers, 160);
    const recommendedTool = cleanText(req.body?.recommendedTool, 140);
    const notes = cleanText(req.body?.notes, 400);

    if (!flashIdHex || !vendor || !partNumber || !architecture || !controllersInput) {
      res.status(400).json({ error: 'Flash ID Hex, vendor, part number, arsitektur, dan controller wajib diisi.' });
      return;
    }

    const compatibleControllers = controllersInput
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    const newEntry: FlashMemoryEntry = {
      id: `nand-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      flashIdHex,
      vendor,
      partNumber,
      architecture,
      capacityPerDie: capacityPerDie || '512 Gb (64 GB)',
      ceCount,
      compatibleControllers,
      recommendedTool: recommendedTool || '-',
      notes: notes || 'Ditambahkan ke basis data flash memory.',
    };

    db.flashMemories.unshift(newEntry);
    persistDatabase();
    res.status(201).json(newEntry);
  });

  app.post('/api/forum/threads', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const title = cleanText(req.body?.title, 140);
    const categoryRaw = cleanText(req.body?.category, 40);
    const controllerId = cleanText(req.body?.controllerId, 32).toUpperCase();
    const body = cleanText(req.body?.body, 2500);

    const allowedCategories = ['SMI Controller', 'Yeestor Controller', 'NAND & BGA', 'Umum'] as const;
    const category = allowedCategories.includes(categoryRaw as (typeof allowedCategories)[number])
      ? (categoryRaw as ForumThread['category'])
      : 'Umum';

    if (!title || !controllerId || !body) {
      res.status(400).json({ error: 'Judul topik, ID chip controller, dan isi diskusi wajib diisi.' });
      return;
    }

    const newThread: ForumThread = {
      id: `th-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title,
      category,
      controllerId,
      author: req.authUser!.username,
      authorRole: req.authUser!.role,
      createdAt: 'Baru saja',
      solved: false,
      pinned: false,
      views: 1,
      body,
      replies: [],
    };

    db.forumThreads.unshift(newThread);
    persistDatabase();
    res.status(201).json(newThread);
  });

  app.post('/api/forum/threads/:id/replies', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const threadId = cleanText(req.params.id, 80);
    const content = cleanText(req.body?.content, 2000);
    if (!content) {
      res.status(400).json({ error: 'Isi balasan tidak boleh kosong.' });
      return;
    }

    const thread = db.forumThreads.find((t) => t.id === threadId);
    if (!thread) {
      res.status(404).json({ error: 'Topik diskusi tidak ditemukan.' });
      return;
    }

    const reply: ForumReply = {
      id: `rep-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      author: req.authUser!.username,
      authorRole: req.authUser!.role,
      createdAt: 'Baru saja',
      content,
    };

    thread.replies.push(reply);
    persistDatabase();
    res.status(201).json(reply);
  });

  app.patch('/api/forum/threads/:id/status', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const threadId = cleanText(req.params.id, 80);
    const thread = db.forumThreads.find((t) => t.id === threadId);
    if (!thread) {
      res.status(404).json({ error: 'Topik diskusi tidak ditemukan.' });
      return;
    }
    if (req.authUser!.role !== 'admin' && req.authUser!.username !== thread.author) {
      res.status(403).json({ error: 'Hanya pembuat topik atau Admin yang dapat mengubah status.' });
      return;
    }
    if (typeof req.body?.solved === 'boolean') {
      thread.solved = req.body.solved;
    }
    if (req.authUser!.role === 'admin' && typeof req.body?.pinned === 'boolean') {
      thread.pinned = req.body.pinned;
    }
    persistDatabase();
    res.json(thread);
  });

  app.delete('/api/forum/threads/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const threadId = cleanText(req.params.id, 80);
    const before = db.forumThreads.length;
    db.forumThreads = db.forumThreads.filter((t) => t.id !== threadId);
    if (db.forumThreads.length === before) {
      res.status(404).json({ error: 'Topik tidak ditemukan.' });
      return;
    }
    persistDatabase();
    res.json({ deleted: threadId });
  });

  app.post('/api/guides/:id/like', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanText(req.params.id, 80);
    const guide = db.repairGuides.find((g) => g.id === id);
    if (!guide) {
      res.status(404).json({ error: 'Panduan tidak ditemukan.' });
      return;
    }
    guide.likes += 1;
    persistDatabase();
    res.json({ likes: guide.likes });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
