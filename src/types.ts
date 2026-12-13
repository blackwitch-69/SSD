export type ControllerBrand = 'SMI' | 'Yeestor';
export type UserRole = 'member' | 'admin';
export type NavTab = 'home' | 'firmware' | 'flash' | 'forum' | 'guides' | 'login';

export interface AuthUser {
  username: string;
  displayName: string;
  role: UserRole;
}

export interface FirmwareFile {
  id: string;
  fileName: string;
  brand: ControllerBrand;
  controllerId: string;
  category: 'MPTool' | 'Firmware BIN' | 'RDT / Pretest';
  version: string;
  nandSupport: string;
  fileSize: string;
  sha256Short: string;
  releaseDate: string;
  notes: string;
  addedBy: string;
  downloadUrl?: string;
  driveViewUrl?: string;
  status: 'Tersedia (Google Drive)' | 'Belum Tersedia di Drive';
}

export interface FlashMemoryEntry {
  id: string;
  flashIdHex: string;
  vendor: string;
  partNumber: string;
  architecture: string;
  capacityPerDie: string;
  ceCount: string;
  compatibleControllers: string[];
  recommendedTool: string;
  notes: string;
}

export interface ForumReply {
  id: string;
  author: string;
  authorRole: UserRole;
  createdAt: string;
  content: string;
}

export interface ForumThread {
  id: string;
  title: string;
  category: 'SMI Controller' | 'Yeestor Controller' | 'NAND & BGA' | 'Umum';
  controllerId: string;
  author: string;
  authorRole: UserRole;
  createdAt: string;
  solved: boolean;
  pinned: boolean;
  views: number;
  body: string;
  replies: ForumReply[];
}

export interface GuideSection {
  number: string;
  heading: string;
  lead: string;
  detail: string;
  highlightUrlText?: string;
  highlightTargetController?: string;
}

export interface RepairGuide {
  id: string;
  title: string;
  kicker: string;
  brand: ControllerBrand | 'Umum';
  controllerId: string;
  author: string;
  date: string;
  likes: number;
  commentsCount: number;
  imageUrl: string;
  accentCard?: boolean;
  summary: string;
  introParagraph: string;
  sections: GuideSection[];
}

export interface AppDatabase {
  firmwareFiles: FirmwareFile[];
  flashMemories: FlashMemoryEntry[];
  forumThreads: ForumThread[];
  repairGuides: RepairGuide[];
}
