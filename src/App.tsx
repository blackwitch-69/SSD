import { useEffect, useMemo, useState } from 'react';
import { DownloadModal } from './components/DownloadModal';
import { FirmwareView } from './components/FirmwareView';
import { FlashDatabaseView } from './components/FlashDatabaseView';
import { ForumView } from './components/ForumView';
import { GuideDetailView } from './components/GuideDetailView';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import { SearchToolbar } from './components/SearchToolbar';
import { INITIAL_SEED_DATA } from './data/seedData';
import type {
  AppDatabase,
  AuthUser,
  ControllerBrand,
  FirmwareFile,
  FlashMemoryEntry,
  ForumReply,
  ForumThread,
  NavTab,
} from './types';
import {
  extractAvailableCategories,
  extractUniqueControllerIds,
  filterFirmwareFiles,
  filterFlashMemories,
  filterForumThreads,
  isControllerForBrand,
} from './utils/searchAndFilter';
import { fetchDatabase, likeGuide } from './utils/apiClient';

export default function App() {
  const [db, setDb] = useState<AppDatabase>(INITIAL_SEED_DATA);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<'ALL' | ControllerBrand>('ALL');
  const [selectedController, setSelectedController] = useState<string>('ALL');
  const [selectedGuideId, setSelectedGuideId] = useState<string>(INITIAL_SEED_DATA.repairGuides[0].id);
  const [downloadTarget, setDownloadTarget] = useState<FirmwareFile | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('blacknanddev_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('blacknanddev_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    if (!authToken) return;
    let active = true;
    fetchDatabase(authToken)
      .then((data) => {
        if (active && data && Array.isArray(data.firmwareFiles)) {
          setDb(data);
        }
      })
      .catch(() => {
        // Fallback to seed data silently
      });
    return () => {
      active = false;
    };
  }, [authToken]);

  const allControllerIds = useMemo(
    () => extractUniqueControllerIds(db.firmwareFiles, db.flashMemories, 'ALL'),
    [db.firmwareFiles, db.flashMemories]
  );

  const brandControllerIds = useMemo(
    () => extractUniqueControllerIds(db.firmwareFiles, db.flashMemories, brandFilter),
    [db.firmwareFiles, db.flashMemories, brandFilter]
  );

  const availableCategories = useMemo(
    () => extractAvailableCategories(db.firmwareFiles, brandFilter),
    [db.firmwareFiles, brandFilter]
  );

  const quickChips = useMemo(() => {
    if (brandFilter === 'SMI') return ['SM2258XT', 'SM2259XT', 'SM2259XT2', 'SM2263XT'];
    if (brandFilter === 'Yeestor') return ['YS9082HC', 'YS9082HP', 'YS9085N', 'YS9205'];
    return ['SM2258XT', 'SM2259XT2', 'YS9082HP', 'YS9085N'];
  }, [brandFilter]);

  const filteredFirmware = useMemo(
    () =>
      filterFirmwareFiles(db.firmwareFiles, {
        query: searchQuery,
        brand: brandFilter,
        controllerId: selectedController,
      }),
    [db.firmwareFiles, searchQuery, brandFilter, selectedController]
  );

  const filteredFlash = useMemo(
    () =>
      filterFlashMemories(db.flashMemories, {
        query: searchQuery,
        controllerId: selectedController,
      }),
    [db.flashMemories, searchQuery, selectedController]
  );

  const filteredThreads = useMemo(
    () =>
      filterForumThreads(db.forumThreads, {
        query: searchQuery,
      }),
    [db.forumThreads, searchQuery]
  );

  const handleSelectTab = (tab: NavTab) => {
    if (!authUser) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = () => {
    if (activeTab === 'home' || activeTab === 'guides' || activeTab === 'login') {
      setActiveTab('firmware');
    }
  };

  const handleBrandFilterChange = (brand: 'ALL' | ControllerBrand) => {
    setBrandFilter(brand);
    if (selectedController !== 'ALL' && !isControllerForBrand(selectedController, brand)) {
      setSelectedController('ALL');
    }
  };

  const handleQuickChipSelect = (chipId: string) => {
    setSearchQuery(chipId);
    setSelectedController('ALL');
    if (brandFilter !== 'ALL' && !isControllerForBrand(chipId, brandFilter)) {
      setBrandFilter('ALL');
    }
    if (activeTab === 'home' || activeTab === 'guides' || activeTab === 'login') {
      setActiveTab('firmware');
    }
  };

  const handleSelectBrandAndGo = (brand: ControllerBrand) => {
    setBrandFilter(brand);
    setSelectedController('ALL');
    setSearchQuery('');
    setActiveTab('firmware');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectChipAndGo = (chipId: string, targetTab: NavTab = 'firmware') => {
    setSearchQuery(chipId);
    setSelectedController('ALL');
    setBrandFilter('ALL');
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGuide = (guideId: string) => {
    setSelectedGuideId(guideId);
    setActiveTab('guides');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLikeGuide = async (guideId: string) => {
    if (!authToken) return;
    setDb((prev) => ({
      ...prev,
      repairGuides: prev.repairGuides.map((g) => (g.id === guideId ? { ...g, likes: g.likes + 1 } : g)),
    }));
    try {
      await likeGuide(authToken, guideId);
    } catch {
      // optimistic UI already updated
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    setAuthToken(null);
    setActiveTab('home');
    setSearchQuery('');
    setDownloadTarget(null);
  };

  const isAuthenticated = Boolean(authUser && authToken);
  const showLiveSearchBarOnHome = isAuthenticated && activeTab === 'home' && searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#111318] transition-colors duration-150 dark:bg-[#12141a] dark:text-[#f4f5f7]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={authUser}
        onLogout={handleLogout}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      {!isAuthenticated ? (
        <main>
          <LoginView
            onLoginSuccess={(user, token) => {
              setAuthUser(user);
              setAuthToken(token);
              setActiveTab('home');
            }}
          />
        </main>
      ) : (
        <>
          <SearchToolbar
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onSubmitSearch={handleSearchSubmit}
            brandFilter={brandFilter}
            onBrandFilterChange={(brand) => {
              handleBrandFilterChange(brand);
              if (activeTab === 'home') {
                setActiveTab('firmware');
              }
            }}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((prev) => !prev)}
            quickChips={quickChips}
            onQuickChipSelect={handleQuickChipSelect}
          />

          {showLiveSearchBarOnHome && (
            <div className="border-b border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#181b22]">
              <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs sm:px-6">
                <div className="tabular-nums text-slate-600 dark:text-slate-300">
                  Hasil cepat untuk{' '}
                  <span className="font-mono font-semibold text-[#dc1849] dark:text-[#ff4775]">{searchQuery}</span>:{' '}
                  <strong className="text-slate-900 dark:text-white">{filteredFirmware.length}</strong> file firmware{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <strong className="text-slate-900 dark:text-white">{filteredFlash.length}</strong> profil Flash ID{' '}
                  <span aria-hidden="true">·</span>{' '}
                  <strong className="text-slate-900 dark:text-white">{filteredThreads.length}</strong> topik forum
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectTab('firmware')}
                    className="cursor-pointer font-semibold text-[#dc1849] hover:underline dark:text-[#ff4775]"
                  >
                    Lihat File ({filteredFirmware.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('flash')}
                    className="cursor-pointer font-semibold text-slate-700 hover:underline dark:text-slate-200"
                  >
                    Lihat Database Flash ({filteredFlash.length})
                  </button>
                </div>
              </div>
            </div>
          )}

          <main>
            {activeTab === 'home' && (
              <HomeView
                firmwareFiles={db.firmwareFiles}
                flashMemories={db.flashMemories}
                repairGuides={db.repairGuides}
                forumThreads={db.forumThreads}
                onNavigate={handleSelectTab}
                onSelectBrandAndGo={handleSelectBrandAndGo}
                onSelectChipAndGo={handleSelectChipAndGo}
                onOpenGuide={handleOpenGuide}
                onDownloadFile={setDownloadTarget}
              />
            )}

            {activeTab === 'firmware' && (
              <FirmwareView
                files={filteredFirmware}
                allControllerIds={brandControllerIds}
                availableCategories={availableCategories}
                brandFilter={brandFilter}
                onBrandFilterChange={handleBrandFilterChange}
                selectedController={selectedController}
                onControllerChange={setSelectedController}
                searchQuery={searchQuery}
                user={authUser}
                authToken={authToken}
                onDownloadFile={setDownloadTarget}
                onFileAdded={(newFile) =>
                  setDb((prev) => ({ ...prev, firmwareFiles: [newFile, ...prev.firmwareFiles] }))
                }
                onFileDeleted={(id) =>
                  setDb((prev) => ({
                    ...prev,
                    firmwareFiles: prev.firmwareFiles.filter((f) => f.id !== id),
                  }))
                }
              />
            )}

            {activeTab === 'flash' && (
              <FlashDatabaseView
                entries={filteredFlash}
                allControllerIds={allControllerIds}
                selectedController={selectedController}
                onControllerChange={setSelectedController}
                searchQuery={searchQuery}
                user={authUser}
                authToken={authToken}
                onJumpToFirmwareForController={(ctrl) => handleSelectChipAndGo(ctrl, 'firmware')}
                onEntryAdded={(entry: FlashMemoryEntry) =>
                  setDb((prev) => ({ ...prev, flashMemories: [entry, ...prev.flashMemories] }))
                }
              />
            )}

            {activeTab === 'forum' && (
              <ForumView
                threads={filteredThreads}
                searchQuery={searchQuery}
                user={authUser}
                authToken={authToken}
                onRequestLogin={() => handleLogout()}
                onJumpToChip={(ctrl) => handleSelectChipAndGo(ctrl, 'firmware')}
                onThreadCreated={(thread: ForumThread) =>
                  setDb((prev) => ({ ...prev, forumThreads: [thread, ...prev.forumThreads] }))
                }
                onReplyAdded={(threadId: string, reply: ForumReply) =>
                  setDb((prev) => ({
                    ...prev,
                    forumThreads: prev.forumThreads.map((t) =>
                      t.id === threadId ? { ...t, replies: [...t.replies, reply] } : t
                    ),
                  }))
                }
                onThreadUpdated={(updated: ForumThread) =>
                  setDb((prev) => ({
                    ...prev,
                    forumThreads: prev.forumThreads.map((t) => (t.id === updated.id ? updated : t)),
                  }))
                }
                onThreadDeleted={(threadId: string) =>
                  setDb((prev) => ({
                    ...prev,
                    forumThreads: prev.forumThreads.filter((t) => t.id !== threadId),
                  }))
                }
              />
            )}

            {activeTab === 'guides' && (
              <GuideDetailView
                guides={db.repairGuides}
                selectedGuideId={selectedGuideId}
                onSelectGuide={setSelectedGuideId}
                recentFiles={db.firmwareFiles}
                onJumpToChip={(ctrl) => handleSelectChipAndGo(ctrl, 'firmware')}
                onDownloadFile={setDownloadTarget}
                onLikeGuide={handleLikeGuide}
              />
            )}
          </main>

          <DownloadModal file={downloadTarget} onClose={() => setDownloadTarget(null)} />
        </>
      )}
    </div>
  );
}
