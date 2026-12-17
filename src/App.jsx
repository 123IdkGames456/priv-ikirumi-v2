import React, { useEffect, useMemo, useRef, useState } from 'react';
import { verifyAccessCode } from './security/accessGate.js';
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown,
  ChevronRight, Cloud, File, FileImage, FileText, Folder, FolderOpen, FolderPlus,
  Grid2X2, Image as ImageIcon, LayoutGrid, List, LockKeyhole, LogOut, Pin, Plus,
  Search, ShieldCheck, Sparkles, Star, Trash2, Upload, WandSparkles, X, Pencil,
  RotateCcw, Files, Layers3, Moon, Sun
} from 'lucide-react';

const STORAGE_KEY = 'ikirumi-space-v1';
const DB_NAME = 'ikirumi-space-assets';
const DB_STORE = 'assets';

const starter = {
  folders: [
    { id: 'f-school', name: 'School', parentId: null, pinned: true, focus: 'Documents & notes', layout: 'files', color: 'violet', createdAt: Date.now() - 900000 },
    { id: 'f-visuals', name: 'Visual library', parentId: null, pinned: true, focus: 'Images & inspiration', layout: 'images', color: 'peach', createdAt: Date.now() - 800000 },
    { id: 'f-projects', name: 'Projects', parentId: null, pinned: true, focus: 'Projects & collections', layout: 'board', color: 'blue', createdAt: Date.now() - 700000 }
  ],
  items: [
    { id: 'i-notes', name: 'Biology — class notes.pdf', kind: 'pdf', size: 284000, folderId: 'f-school', starred: true, trashed: false, createdAt: Date.now() - 500000, sample: true },
    { id: 'i-board', name: 'Portfolio moodboard.jpg', kind: 'image', size: 0, folderId: 'f-visuals', starred: true, trashed: false, createdAt: Date.now() - 400000, sample: true },
    { id: 'i-brief', name: 'Project brief.docx', kind: 'doc', size: 128000, folderId: 'f-projects', starred: false, trashed: false, createdAt: Date.now() - 300000, sample: true },
    { id: 'i-ideas', name: 'Ideas for later.txt', kind: 'text', size: 4200, folderId: null, starred: false, trashed: false, createdAt: Date.now() - 200000, sample: true }
  ]
};

function readWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return starter;
    const data = JSON.parse(saved);
    return {
      folders: Array.isArray(data.folders) ? data.folders : starter.folders,
      items: Array.isArray(data.items) ? data.items : starter.items
    };
  } catch {
    return starter;
  }
}

function openAssetDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Your browser does not support local file storage.'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveAsset(file, id) {
  const db = await openAssetDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put({ id, blob: file, name: file.name, type: file.type });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function readAsset(id) {
  const db = await openAssetDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const request = tx.objectStore(DB_STORE).get(id);
    request.onsuccess = () => resolve(request.result?.blob || null);
    request.onerror = () => reject(request.error);
  });
}

async function removeAsset(id) {
  const db = await openAssetDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

const makeId = () => Math.random().toString(36).slice(2, 10);
const formatSize = (bytes = 0) => {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};
const fileKind = (file) => {
  const type = file.type || '';
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic'].includes(ext)) return 'image';
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'doc';
  if (['ppt', 'pptx', 'key'].includes(ext)) return 'slides';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'sheet';
  if (['txt', 'md'].includes(ext)) return 'text';
  return 'file';
};
const layoutFromFocus = (focus) => focus === 'Images & inspiration' ? 'images' : focus === 'Documents & notes' ? 'files' : focus === 'Projects & collections' ? 'board' : 'mixed';
const iconForKind = (kind) => {
  if (kind === 'image') return FileImage;
  if (kind === 'pdf' || kind === 'doc' || kind === 'text') return FileText;
  if (kind === 'slides' || kind === 'sheet') return Layers3;
  return File;
};

function FileGlyph({ kind = 'file', small = false }) {
  const Icon = iconForKind(kind);
  return <span className={'file-glyph glyph-' + kind + (small ? ' glyph-small' : '')}><Icon size={small ? 17 : 21} strokeWidth={1.8} /></span>;
}

function Preview({ item, assetUrl }) {
  if (item.kind === 'image' && assetUrl) return <div className="file-preview image-preview"><img src={assetUrl} alt={item.name} /></div>;
  if (item.kind === 'image') return <div className="file-preview image-preview sample-art"><div className="art-sun" /><div className="art-shape art-shape-one" /><div className="art-shape art-shape-two" /><span>VISUAL NOTES</span></div>;
  if (item.kind === 'pdf') return <div className="file-preview doc-preview pdf-preview"><div className="paper-lines"><i /><i /><i /><i /><i /></div><span className="paper-stamp">PDF</span></div>;
  if (item.kind === 'slides') return <div className="file-preview doc-preview slides-preview"><div className="slide-block" /><div className="slide-lines"><i /><i /><i /></div></div>;
  if (item.kind === 'sheet') return <div className="file-preview doc-preview sheet-preview"><div className="sheet-grid">{Array.from({ length: 12 }).map((_, i) => <i key={i} />)}</div></div>;
  return <div className="file-preview doc-preview text-preview"><div className="paper-lines"><i /><i /><i /><i /></div><span className="paper-stamp">{item.kind === 'doc' ? 'DOC' : 'TXT'}</span></div>;
}

function App() {
  const initial = useMemo(() => readWorkspace(), []);
  const [folders, setFolders] = useState(initial.folders);
  const [items, setItems] = useState(initial.items);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('ikirumi-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } });
  const [unlocked, setUnlocked] = useState(() => {
    try { return sessionStorage.getItem('ikirumi-unlocked') === 'yes'; } catch { return false; }
  });
  const [passcode, setPasscode] = useState('');
  const [lockError, setLockError] = useState('');
  const [activeNav, setActiveNav] = useState('home');
  const [activeFolderId, setActiveFolderId] = useState(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [modal, setModal] = useState(null);
  const [modalName, setModalName] = useState('');
  const [modalFocus, setModalFocus] = useState('Everything & mixed files');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantText, setAssistantText] = useState('');
  const [assistantMessages, setAssistantMessages] = useState([
    { role: 'assistant', text: 'Welcome to your space. I can help you tidy loose files, find things, and shape folders around the way you work.' }
  ]);
  const [assetUrls, setAssetUrls] = useState({});
  const [toast, setToast] = useState('');
  const uploadRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('ikirumi-theme', theme); } catch { /* Theme still applies for this session. */ }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ folders, items })); } catch { setToast('Storage is full. Remove a few large files to keep changes.'); }
  }, [folders, items]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const next = {};
      for (const item of items) {
        if (!item.assetId) continue;
        try {
          const blob = await readAsset(item.assetId);
          if (blob) next[item.assetId] = URL.createObjectURL(blob);
        } catch { /* Local previews are optional if a browser blocks IndexedDB. */ }
      }
      if (!cancelled) setAssetUrls((current) => {
        Object.values(current).forEach((url) => URL.revokeObjectURL(url));
        return next;
      });
      else Object.values(next).forEach((url) => URL.revokeObjectURL(url));
    }
    hydrate();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function handleShortcuts(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setModal(null);
        setAssistantOpen(false);
      }
    }
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, []);

  const activeFolder = folders.find((folder) => folder.id === activeFolderId) || null;
  const pinnedFolders = folders.filter((folder) => folder.pinned);
  const activeTitle = activeFolder ? activeFolder.name : ({
    home: 'Your overview', all: 'All files', starred: 'Starred', trash: 'Trash'
  }[activeNav] || 'Your space');

  const visibleFolders = useMemo(() => {
    let base = folders.filter((folder) => !folder.deleted);
    if (activeFolderId) base = base.filter((folder) => folder.parentId === activeFolderId);
    else if (activeNav === 'all') base = base.filter((folder) => folder.parentId === null);
    else if (activeNav === 'home') base = base.filter((folder) => folder.parentId === null);
    else base = [];
    if (query.trim()) base = base.filter((folder) => folder.name.toLowerCase().includes(query.toLowerCase()));
    return base;
  }, [folders, activeFolderId, activeNav, query]);

  const visibleItems = useMemo(() => {
    let base = items;
    if (activeNav === 'trash') base = base.filter((item) => item.trashed);
    else {
      base = base.filter((item) => !item.trashed);
      if (activeNav === 'starred') base = base.filter((item) => item.starred);
      else if (activeFolderId) base = base.filter((item) => item.folderId === activeFolderId);
      else if (activeNav === 'all') { /* all active files, in every folder */ }
      else if (activeNav === 'home') base = base.filter((item) => !item.folderId);
    }
    if (query.trim()) base = base.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
    return [...base].sort((a, b) => b.createdAt - a.createdAt);
  }, [items, activeNav, activeFolderId, query]);

  const totalActive = items.filter((item) => !item.trashed).length;
  const storageBytes = items.filter((item) => !item.trashed).reduce((sum, item) => sum + (item.size || 0), 0);
  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  function navigate(section, folderId = null) {
    setActiveNav(section);
    setActiveFolderId(folderId);
    setQuery('');
  }

  function showModal(type, data = {}) {
    setModal({ type, ...data });
    setModalName(data.name || '');
    setModalFocus(data.focus || 'Everything & mixed files');
  }

  function handleUnlock(event) {
    event.preventDefault();
    if (verifyAccessCode(passcode)) {
      setUnlocked(true);
      setLockError('');
      try { sessionStorage.setItem('ikirumi-unlocked', 'yes'); } catch { /* Session-only fallback. */ }
    } else {
      setLockError('That code did not match. Try again.');
      setPasscode('');
    }
  }

  function createFolder({ asTab = false, existingId = null } = {}) {
    const cleanName = modalName.trim();
    if (!cleanName) return;
    const layout = layoutFromFocus(modalFocus);
    if (existingId) {
      setFolders((current) => current.map((folder) => folder.id === existingId ? { ...folder, pinned: true, focus: modalFocus, layout } : folder));
      setToast('Added to your tabs');
    } else {
      const folder = {
        id: makeId(), name: cleanName, parentId: asTab ? null : activeFolderId,
        pinned: asTab, focus: modalFocus, layout,
        color: ['violet', 'peach', 'blue', 'mint'][folders.length % 4], createdAt: Date.now()
      };
      setFolders((current) => [...current, folder]);
      setToast(asTab ? 'Your new tab is ready' : 'Folder created');
      if (asTab) navigate('folder', folder.id);
    }
    setModal(null);
  }

  function renameTarget() {
    const cleanName = modalName.trim();
    if (!cleanName || !modal) return;
    if (modal.target === 'folder') setFolders((current) => current.map((folder) => folder.id === modal.id ? { ...folder, name: cleanName } : folder));
    else setItems((current) => current.map((item) => item.id === modal.id ? { ...item, name: cleanName } : item));
    setModal(null);
    setToast('Name updated');
  }

  function removeFolder(id) {
    const folder = folders.find((entry) => entry.id === id);
    if (!folder) return;
    setItems((current) => current.map((item) => item.folderId === id ? { ...item, folderId: folder.parentId || null } : item));
    setFolders((current) => current.filter((entry) => entry.id !== id).map((entry) => entry.parentId === id ? { ...entry, parentId: folder.parentId || null } : entry));
    if (activeFolderId === id) navigate('all');
    setModal(null);
    setToast('Folder removed. Its contents were kept.');
  }

  function togglePin(folder) {
    if (folder.pinned) {
      setFolders((current) => current.map((entry) => entry.id === folder.id ? { ...entry, pinned: false } : entry));
      setToast('Tab removed. The folder is still in All files.');
    } else {
      showModal('makeTab', { id: folder.id, name: folder.name, focus: folder.focus || 'Everything & mixed files' });
    }
  }

  async function uploadFiles(event) {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;
    for (const file of selected) {
      const id = makeId();
      try {
        await saveAsset(file, id);
        const url = URL.createObjectURL(file);
        setAssetUrls((current) => ({ ...current, [id]: url }));
        setItems((current) => [...current, {
          id: makeId(), name: file.name, kind: fileKind(file), size: file.size,
          folderId: activeFolderId, starred: false, trashed: false,
          createdAt: Date.now(), assetId: id, mime: file.type
        }]);
      } catch {
        setToast('Could not save that file in this browser. Try a smaller file or another browser.');
      }
    }
    setToast(selected.length === 1 ? 'File added to your space' : selected.length + ' files added to your space');
    event.target.value = '';
  }

  async function downloadItem(item) {
    if (!item.assetId) { setToast('This is a sample item. Upload your own file to download it.'); return; }
    try {
      const blob = await readAsset(item.assetId);
      if (!blob) throw new Error('Missing file');
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = item.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch { setToast('Could not open this local file.'); }
  }

  function moveToTrash(item) {
    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, trashed: true } : entry));
    setToast('Moved to trash');
  }

  async function permanentlyDelete(item) {
    if (item.assetId) {
      try { await removeAsset(item.assetId); } catch { /* Continue removing metadata. */ }
      setAssetUrls((current) => {
        if (current[item.assetId]) URL.revokeObjectURL(current[item.assetId]);
        const next = { ...current };
        delete next[item.assetId];
        return next;
      });
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    setToast('Item permanently removed');
  }

  function toggleStar(item) {
    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, starred: !entry.starred } : entry));
  }

  function restoreItem(item) {
    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, trashed: false } : entry));
    setToast('Restored to its folder');
  }

  function tidySpace() {
    const loose = items.filter((item) => !item.trashed && !item.folderId);
    if (!loose.length) {
      setAssistantMessages((current) => [...current, { role: 'assistant', text: 'Everything is already inside a folder. Nice and tidy. You can still make a new focus tab for a collection.' }]);
      return;
    }
    const map = [
      { name: 'Images', test: (item) => item.kind === 'image', focus: 'Images & inspiration', layout: 'images', color: 'peach' },
      { name: 'Documents', test: (item) => ['pdf', 'doc', 'text', 'sheet', 'slides'].includes(item.kind), focus: 'Documents & notes', layout: 'files', color: 'violet' },
      { name: 'Other files', test: () => true, focus: 'Everything & mixed files', layout: 'mixed', color: 'blue' }
    ];
    const made = [];
    const nextFolders = [...folders];
    const moves = {};
    for (const group of map) {
      const matches = loose.filter(group.test);
      if (!matches.length) continue;
      let folder = nextFolders.find((entry) => entry.name === group.name && entry.parentId === null);
      if (!folder) {
        folder = { id: makeId(), name: group.name, parentId: null, pinned: false, focus: group.focus, layout: group.layout, color: group.color, createdAt: Date.now() };
        nextFolders.push(folder);
        made.push(group.name);
      }
      matches.forEach((item) => { moves[item.id] = folder.id; });
    }
    setFolders(nextFolders);
    setItems((current) => current.map((item) => moves[item.id] ? { ...item, folderId: moves[item.id] } : item));
    setAssistantMessages((current) => [...current, { role: 'assistant', text: 'All done. I sorted ' + loose.length + ' loose ' + (loose.length === 1 ? 'file' : 'files') + ' into ' + (made.length ? made.join(', ') : 'your existing folders') + '. Your original files are kept.' }]);
  }

  function sendAssistant(event) {
    event.preventDefault();
    const text = assistantText.trim();
    if (!text) return;
    setAssistantMessages((current) => [...current, { role: 'user', text }, { role: 'assistant', text: 'I can help with that inside this demo space. Try “tidy my loose files”, or use the folder and tab controls to shape a collection. A connected AI service can be added when you are ready.' }]);
    setAssistantText('');
  }

  const selectedLayout = activeFolder?.layout || 'mixed';
  const useList = viewMode === 'list' || (activeFolder && selectedLayout === 'files');
  const pageHeading = activeFolder ? activeFolder.name : activeTitle;
  const emptyFiles = activeNav === 'trash' ? 'Nothing in the trash' : activeNav === 'starred' ? 'No starred files yet' : 'Your space is ready for more';
  const emptySub = activeNav === 'trash' ? 'Items you remove will show up here.' : 'Upload a file or create a folder to get started.';

  if (!unlocked) {
    return (
      <div className="lock-screen">
        <div className="lock-glow lock-glow-one" />
        <div className="lock-glow lock-glow-two" />
        <div className="lock-card">
          <div className="brand-mark lock-brand"><span className="brand-symbol">i</span><span>ikirumi</span></div>
          <div className="lock-art"><div className="lock-orbit orbit-one" /><div className="lock-orbit orbit-two" /><div className="lock-core"><LockKeyhole size={27} /></div><Sparkles className="lock-sparkle sparkle-one" size={18} /><Sparkles className="lock-sparkle sparkle-two" size={14} /></div>
          <p className="eyebrow">A LITTLE SPACE THAT'S YOURS</p>
          <h1>Come on in.</h1>
          <p className="lock-copy">Your files, ideas and everything in between. All in one calm place.</p>
          <form className="unlock-form" onSubmit={handleUnlock}>
            <label htmlFor="access-code">Your access code</label>
            <input id="access-code" type="password" autoComplete="current-password" maxLength={32} value={passcode} onChange={(event) => setPasscode(event.target.value.slice(0, 32))} placeholder="Enter your access code" autoFocus />
            {lockError && <p className="field-error">{lockError}</p>}
            <button className="primary-button unlock-button" type="submit" disabled={!passcode.trim()}>Open my space <ArrowRight size={17} /></button>
          </form>
          <p className="lock-foot"><ShieldCheck size={14} /> A personal space, made for you</p>
        </div>
        <p className="lock-bottom">IKIRUMI SPACE <span>·</span> MADE TO FEEL LIKE HOME</p>
      </div>
    );
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <button className="brand-mark brand-button" onClick={() => navigate('home')} aria-label="Go to overview"><span className="brand-symbol">i</span><span>ikirumi</span><span className="brand-dot">.</span></button>
        <div className="space-switcher"><div className="space-avatar">I</div><div className="space-switcher-copy"><strong>My space</strong><span>Personal workspace</span></div><ChevronDown size={15} /></div>
        <div className="side-section-label">WORKSPACE</div>
        <nav className="main-nav">
          <button className={activeNav === 'home' && !activeFolderId ? 'nav-item active' : 'nav-item'} onClick={() => navigate('home')}><LayoutGrid size={18} /><span>Overview</span></button>
          <button className={activeNav === 'all' && !activeFolderId ? 'nav-item active' : 'nav-item'} onClick={() => navigate('all')}><Files size={18} /><span>All files</span><span className="nav-count">{totalActive}</span></button>
          <button className={activeNav === 'starred' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('starred')}><Star size={18} /><span>Starred</span></button>
          <button className={activeNav === 'trash' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('trash')}><Trash2 size={18} /><span>Trash</span></button>
        </nav>
        <div className="tabs-heading"><span>YOUR TABS</span><button onClick={() => showModal('tab')} title="Make a new tab"><Plus size={16} /></button></div>
        <nav className="tab-nav">
          {pinnedFolders.map((folder) => (
            <div className={'tab-row ' + (activeFolderId === folder.id ? 'tab-active' : '')} key={folder.id}>
              <button className="tab-link" onClick={() => navigate('folder', folder.id)}><span className={'tab-folder-dot dot-' + folder.color}><Folder size={15} /></span><span>{folder.name}</span></button>
              <button className="tab-remove" onClick={() => togglePin(folder)} title="Remove tab"><X size={13} /></button>
            </div>
          ))}
          {!pinnedFolders.length && <p className="no-tabs">Your pinned folders will live here.</p>}
        </nav>
        <button className="make-tab-side" onClick={() => showModal('tab')}><Plus size={16} /> Make a tab</button>
        <div className="sidebar-spacer" />
        <button className="assistant-teaser" onClick={() => setAssistantOpen(true)}><span className="assistant-icon"><Sparkles size={17} /></span><span><strong>Space assistant</strong><small>A little help, anytime</small></span><ArrowUpRight size={15} /></button>
        <div className="storage-mini"><div className="storage-mini-top"><span><Cloud size={15} /> Local space</span><span>{formatSize(storageBytes)}</span></div><div className="storage-track"><span style={{ width: Math.min(100, storageBytes / (100 * 1024 * 1024) * 100) + '%' }} /></div><small>Saved in this browser</small></div>
        <div className="profile-row"><div className="profile-avatar">I</div><div><strong>ikirumi</strong><span>Personal space</span></div><button onClick={() => { setUnlocked(false); try { sessionStorage.removeItem('ikirumi-unlocked'); } catch {} }} title="Lock space"><LogOut size={16} /></button></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>My space</span><ChevronRight size={14} /><strong>{activeFolder ? activeFolder.name : activeTitle}</strong></div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={17} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your space" /><kbd>⌘ K</kbd></label>
            <button className="icon-button theme-toggle" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button assistant-top" onClick={() => setAssistantOpen(true)} title="Open space assistant"><Sparkles size={18} /></button>
            <button className="primary-button top-new" onClick={() => showModal('new')}><Plus size={17} /> <span>New</span></button>
          </div>
        </header>

        <div className="page-content">
          {activeNav === 'home' && !activeFolderId && !query ? (
            <>
              <section className="welcome-banner">
                <div className="welcome-decoration welcome-decoration-one" /><div className="welcome-decoration welcome-decoration-two" /><div className="welcome-decoration welcome-decoration-three" />
                <div className="welcome-content"><div className="welcome-date"><span className="live-dot" /> YOUR SPACE, YOUR PACE <span className="date-divider">/</span> {today.toUpperCase()}</div><h1>Welcome back, <em>ikirumi.</em></h1><p>A fresh little corner for all the things you're making, saving and dreaming up.</p><div className="welcome-actions"><button className="banner-button" onClick={() => uploadRef.current?.click()}><Upload size={16} /> Add files</button><button className="banner-link" onClick={() => showModal('tab')}>Create a focus tab <ArrowUpRight size={15} /></button></div></div>
                <div className="welcome-orb"><div className="orb-inner"><Sparkles size={30} /></div><span className="orb-caption">make room<br />for ideas</span></div>
              </section>

              <section className="stats-row">
                <div className="stat-card"><span className="stat-icon stat-lilac"><Files size={17} /></span><div><strong>{totalActive}</strong><span>Files in your space</span></div><small>Across every folder</small></div>
                <div className="stat-card"><span className="stat-icon stat-peach"><Folder size={17} /></span><div><strong>{folders.length}</strong><span>Folders made</span></div><small>Neatly in their place</small></div>
                <div className="stat-card"><span className="stat-icon stat-green"><Star size={17} /></span><div><strong>{items.filter((item) => item.starred && !item.trashed).length}</strong><span>Things you love</span></div><small>Your quick favourites</small></div>
              </section>

              <section className="section-block">
                <div className="section-heading"><div><p className="eyebrow">YOUR COLLECTIONS</p><h2>Pick up where you left off</h2></div><button className="text-action" onClick={() => navigate('all')}>View all files <ArrowRight size={15} /></button></div>
                <div className="folder-grid">
                  {folders.filter((folder) => folder.parentId === null).slice(0, 4).map((folder) => <FolderCard key={folder.id} folder={folder} count={items.filter((item) => item.folderId === folder.id && !item.trashed).length} onOpen={() => navigate('folder', folder.id)} onRename={() => showModal('rename', { target: 'folder', id: folder.id, name: folder.name })} onPin={() => togglePin(folder)} onDelete={() => showModal('deleteFolder', { id: folder.id, name: folder.name })} />)}
                  <button className="add-folder-card" onClick={() => showModal('folder')}><span><Plus size={20} /></span><strong>Create a folder</strong><small>A place for something new</small></button>
                </div>
              </section>

              <section className="section-block recent-section">
                <div className="section-heading"><div><p className="eyebrow">FRESHLY OPENED</p><h2>Recent files</h2></div><button className="text-action" onClick={() => navigate('all')}>See everything <ArrowRight size={15} /></button></div>
                <div className="recent-list">
                  {items.filter((item) => !item.trashed).sort((a,b) => b.createdAt-a.createdAt).slice(0, 4).map((item) => <FileRow key={item.id} item={item} assetUrl={assetUrls[item.assetId]} onStar={() => toggleStar(item)} onRename={() => showModal('rename', { target: 'item', id: item.id, name: item.name })} onDelete={() => moveToTrash(item)} onDownload={() => downloadItem(item)} onRestore={() => restoreItem(item)} onPermanent={() => permanentlyDelete(item)} isTrash={false} />)}
                  {!items.some((item) => !item.trashed) && <EmptyState title="No recent files yet" text="Upload something lovely to see it here." />}
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="page-title-row">
                <div><p className="eyebrow">{activeFolder ? (activeFolder.focus || 'YOUR COLLECTION') : activeNav === 'trash' ? 'CLEAN UP YOUR SPACE' : activeNav === 'starred' ? 'YOUR FAVOURITES' : 'YOUR LIBRARY'}</p><h1>{query ? 'Search results' : pageHeading}</h1><p className="page-subtitle">{activeFolder ? 'A collection shaped around ' + (activeFolder.focus || 'your files').toLowerCase() + '.' : activeNav === 'trash' ? 'Items here can be restored or removed for good.' : activeNav === 'starred' ? 'The things you want close at hand.' : 'Everything you have saved, all in one place.'}</p></div>
                <div className="page-title-actions">{activeFolder && <button className="outline-button" onClick={() => showModal('rename', { target: 'folder', id: activeFolder.id, name: activeFolder.name })}><Pencil size={15} /> Rename</button>}{activeNav !== 'trash' && <button className="primary-button" onClick={() => uploadRef.current?.click()}><Upload size={16} /> Add files</button>}</div>
              </section>

              {activeFolder && <div className="focus-chip"><Sparkles size={14} /> {activeFolder.focus || 'Everything & mixed files'} <span>·</span> {selectedLayout === 'images' ? 'Image gallery' : selectedLayout === 'files' ? 'File list' : selectedLayout === 'board' ? 'Project board' : 'Flexible layout'}</div>}

              {(visibleFolders.length > 0 || (activeNav === 'all' && !activeFolderId && !query)) && (
                <section className="section-block compact-section"><div className="section-heading"><div><p className="eyebrow">FOLDERS</p><h2>{activeFolder ? 'Inside this folder' : 'Your folders'}</h2></div><button className="text-action" onClick={() => showModal('folder')}><Plus size={15} /> New folder</button></div>
                  <div className="folder-grid">{visibleFolders.map((folder) => <FolderCard key={folder.id} folder={folder} count={items.filter((item) => item.folderId === folder.id && !item.trashed).length} onOpen={() => navigate('folder', folder.id)} onRename={() => showModal('rename', { target: 'folder', id: folder.id, name: folder.name })} onPin={() => togglePin(folder)} onDelete={() => showModal('deleteFolder', { id: folder.id, name: folder.name })} />)}{activeNav !== 'trash' && <button className="add-folder-card" onClick={() => showModal('folder')}><span><Plus size={20} /></span><strong>Create a folder</strong><small>A place for something new</small></button>}</div>
                </section>
              )}

              <section className="section-block file-section">
                <div className="section-heading file-section-heading"><div><p className="eyebrow">{activeNav === 'trash' ? 'REMOVED ITEMS' : 'YOUR FILES'}</p><h2>{visibleItems.length} {visibleItems.length === 1 ? 'file' : 'files'}</h2></div><div className="view-controls"><span>View</span><button className={viewMode === 'grid' ? 'view-button active' : 'view-button'} onClick={() => setViewMode('grid')} title="Grid view"><Grid2X2 size={16} /></button><button className={viewMode === 'list' ? 'view-button active' : 'view-button'} onClick={() => setViewMode('list')} title="List view"><List size={17} /></button></div></div>
                {visibleItems.length ? useList ? <div className="recent-list file-list">{visibleItems.map((item) => <FileRow key={item.id} item={item} assetUrl={assetUrls[item.assetId]} onStar={() => toggleStar(item)} onRename={() => showModal('rename', { target: 'item', id: item.id, name: item.name })} onDelete={() => moveToTrash(item)} onDownload={() => downloadItem(item)} onRestore={() => restoreItem(item)} onPermanent={() => permanentlyDelete(item)} isTrash={activeNav === 'trash'} />)}</div> : <div className={'file-grid ' + (selectedLayout === 'images' ? 'image-grid' : selectedLayout === 'board' ? 'board-grid' : '')}>{visibleItems.map((item) => <FileCard key={item.id} item={item} assetUrl={assetUrls[item.assetId]} onStar={() => toggleStar(item)} onRename={() => showModal('rename', { target: 'item', id: item.id, name: item.name })} onDelete={() => moveToTrash(item)} onDownload={() => downloadItem(item)} onRestore={() => restoreItem(item)} onPermanent={() => permanentlyDelete(item)} isTrash={activeNav === 'trash'} />)}</div> : <EmptyState title={emptyFiles} text={emptySub} action={activeNav !== 'trash' ? <button className="primary-button" onClick={() => uploadRef.current?.click()}><Upload size={16} /> Add your first file</button> : null} />}
              </section>
            </>
          )}
          <footer className="page-footer"><span>Made with a little care <span className="footer-heart">✳</span> for ikirumi</span><span>YOUR SPACE · YOUR RULES</span></footer>
        </div>
      </main>

      <input ref={uploadRef} type="file" multiple className="hidden-input" onChange={uploadFiles} />
      <nav className="mobile-nav">
        <button className={activeNav === 'home' && !activeFolderId ? 'active' : ''} onClick={() => navigate('home')}><LayoutGrid size={19} /><span>Home</span></button>
        <button className={activeNav === 'all' && !activeFolderId ? 'active' : ''} onClick={() => navigate('all')}><Files size={19} /><span>Files</span></button>
        <button className="mobile-add" onClick={() => showModal('new')}><Plus size={22} /></button>
        <button className={activeNav === 'starred' ? 'active' : ''} onClick={() => navigate('starred')}><Star size={19} /><span>Saved</span></button>
        <button className={assistantOpen ? 'active' : ''} onClick={() => setAssistantOpen(true)}><Sparkles size={19} /><span>Assist</span></button>
      </nav>

      {assistantOpen && <div className="assistant-backdrop" onClick={() => setAssistantOpen(false)}><aside className="assistant-panel" onClick={(event) => event.stopPropagation()}><div className="assistant-panel-head"><div className="assistant-title-icon"><Sparkles size={19} /></div><div><strong>Your space assistant</strong><span>Here to make things feel easier</span></div><button className="icon-button" onClick={() => setAssistantOpen(false)}><X size={18} /></button></div><div className="assistant-welcome"><div className="assistant-orb"><WandSparkles size={23} /></div><p className="eyebrow">A LITTLE HELP, RIGHT HERE</p><h2>Let's make space<br />for your next idea.</h2><p>I can help you organise your files and find a calmer way to keep things together.</p></div><div className="assistant-quick"><p className="eyebrow">QUICK ACTIONS</p><button onClick={tidySpace}><span className="quick-action-icon"><WandSparkles size={16} /></span><span><strong>Tidy my loose files</strong><small>Sort files into thoughtful folders</small></span><ArrowUpRight size={15} /></button><button onClick={() => { setAssistantOpen(false); showModal('tab'); }}><span className="quick-action-icon"><Pin size={16} /></span><span><strong>Create a focus tab</strong><small>Give a collection its own space</small></span><ArrowUpRight size={15} /></button><button onClick={() => { setAssistantOpen(false); searchRef.current?.focus(); }}><span className="quick-action-icon"><Search size={16} /></span><span><strong>Find something</strong><small>Search across your space</small></span><ArrowUpRight size={15} /></button></div><div className="assistant-chat"><div className="chat-messages">{assistantMessages.map((message, index) => <div key={index} className={'chat-bubble ' + message.role}>{message.text}</div>)}</div><form className="chat-input" onSubmit={sendAssistant}><input value={assistantText} onChange={(event) => setAssistantText(event.target.value)} placeholder="Ask about your space..." /><button type="submit" disabled={!assistantText.trim()}><ArrowRight size={17} /></button></form><small className="assistant-note">Demo assistant · connect an AI provider for open-ended answers</small></div></aside></div>}

      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><div className="modal-card" role="dialog" aria-modal="true">
        <button className="modal-close icon-button" onClick={() => setModal(null)}><X size={18} /></button>
        {modal.type === 'new' ? <><div className="modal-icon"><Plus size={20} /></div><p className="eyebrow">MAKE SOMETHING</p><h2>What would you like to add?</h2><p className="modal-copy">A new space for something worth keeping.</p><div className="new-options"><button onClick={() => showModal('folder')}><span className="new-option-icon folder-option"><FolderPlus size={19} /></span><span><strong>New folder</strong><small>Keep related files together</small></span><ChevronRight size={17} /></button><button onClick={() => showModal('tab')}><span className="new-option-icon tab-option"><Pin size={19} /></span><span><strong>Make a tab</strong><small>Pin a focused collection to your sidebar</small></span><ChevronRight size={17} /></button><button onClick={() => { setModal(null); uploadRef.current?.click(); }}><span className="new-option-icon upload-option"><Upload size={19} /></span><span><strong>Upload files</strong><small>Bring your files into your space</small></span><ChevronRight size={17} /></button></div></> :
        modal.type === 'folder' || modal.type === 'tab' ? <><div className="modal-icon"><FolderPlus size={20} /></div><p className="eyebrow">{modal.type === 'tab' ? 'A NEW FOCUS SPACE' : 'A PLACE FOR YOUR FILES'}</p><h2>{modal.type === 'tab' ? 'Make a tab' : 'Create a folder'}</h2><p className="modal-copy">{modal.type === 'tab' ? 'Every tab starts with a folder. Choose what it is for and I’ll give it a layout that fits.' : 'Give this collection a name you’ll recognise.'}</p><form onSubmit={(event) => { event.preventDefault(); createFolder({ asTab: modal.type === 'tab' }); }}><label className="modal-label">Name</label><input className="modal-input" autoFocus value={modalName} onChange={(event) => setModalName(event.target.value)} placeholder={modal.type === 'tab' ? 'e.g. My inspiration' : 'e.g. Weekend project'} maxLength={36} />{modal.type === 'tab' && <><label className="modal-label focus-label">What is this tab focused on?</label><div className="focus-options">{['Images & inspiration', 'Documents & notes', 'Projects & collections', 'Everything & mixed files'].map((focus) => <button type="button" key={focus} className={modalFocus === focus ? 'focus-option selected' : 'focus-option'} onClick={() => setModalFocus(focus)}><span className="focus-option-symbol">{focus.startsWith('Images') ? <ImageIcon size={17} /> : focus.startsWith('Documents') ? <BookOpen size={17} /> : focus.startsWith('Projects') ? <Layers3 size={17} /> : <Grid2X2 size={17} />}</span><span>{focus}</span>{modalFocus === focus && <Check size={16} />}</button>)}</div><div className="layout-preview"><Sparkles size={15} /><span>{layoutFromFocus(modalFocus) === 'images' ? 'A visual gallery with roomy previews' : layoutFromFocus(modalFocus) === 'files' ? 'A tidy, readable file list' : layoutFromFocus(modalFocus) === 'board' ? 'A project board for mixed content' : 'A flexible grid for anything'}</span></div></>}<div className="modal-actions"><button type="button" className="outline-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!modalName.trim()}>{modal.type === 'tab' ? 'Create tab' : 'Create folder'} <ArrowRight size={16} /></button></div></form></> :
        modal.type === 'makeTab' ? <><div className="modal-icon"><Pin size={20} /></div><p className="eyebrow">PIN THIS COLLECTION</p><h2>Make “{modal.name}” a tab</h2><p className="modal-copy">What is this folder focused on? I’ll choose a layout that suits it.</p><div className="focus-options">{['Images & inspiration', 'Documents & notes', 'Projects & collections', 'Everything & mixed files'].map((focus) => <button type="button" key={focus} className={modalFocus === focus ? 'focus-option selected' : 'focus-option'} onClick={() => setModalFocus(focus)}><span className="focus-option-symbol">{focus.startsWith('Images') ? <ImageIcon size={17} /> : focus.startsWith('Documents') ? <BookOpen size={17} /> : focus.startsWith('Projects') ? <Layers3 size={17} /> : <Grid2X2 size={17} />}</span><span>{focus}</span>{modalFocus === focus && <Check size={16} />}</button>)}</div><div className="layout-preview"><Sparkles size={15} /><span>{layoutFromFocus(modalFocus) === 'images' ? 'A visual gallery with roomy previews' : layoutFromFocus(modalFocus) === 'files' ? 'A tidy, readable file list' : layoutFromFocus(modalFocus) === 'board' ? 'A project board for mixed content' : 'A flexible grid for anything'}</span></div><div className="modal-actions"><button className="outline-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" onClick={() => createFolder({ existingId: modal.id })}>Add to tabs <Pin size={15} /></button></div></> :
        modal.type === 'rename' ? <><div className="modal-icon"><Pencil size={19} /></div><p className="eyebrow">A LITTLE UPDATE</p><h2>Change the name</h2><p className="modal-copy">Choose a name that feels right.</p><form onSubmit={(event) => { event.preventDefault(); renameTarget(); }}><label className="modal-label">Name</label><input className="modal-input" autoFocus value={modalName} onChange={(event) => setModalName(event.target.value)} maxLength={80} /><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!modalName.trim()}>Save name <Check size={16} /></button></div></form></> :
        modal.type === 'deleteFolder' ? <><div className="modal-icon delete-modal-icon"><Trash2 size={19} /></div><p className="eyebrow">REMOVE A FOLDER</p><h2>Remove “{modal.name}”?</h2><p className="modal-copy">The folder will be removed, but the files inside it will be kept and moved to the parent folder.</p><div className="modal-actions"><button className="outline-button" onClick={() => setModal(null)}>Keep folder</button><button className="danger-button" onClick={() => removeFolder(modal.id)}>Remove folder</button></div></> : null}
      </div></div>}
      {toast && <div className="toast"><Check size={16} /> {toast}</div>}
    </div>
  );
}

function FolderCard({ folder, count, onOpen, onRename, onPin, onDelete }) {
  return <article className={'folder-card folder-' + (folder.color || 'violet')}>
    <button className="folder-card-main" onClick={onOpen}><span className="folder-art"><Folder size={26} fill="currentColor" strokeWidth={1.25} /></span><span className="folder-card-copy"><strong>{folder.name}</strong><small>{count} {count === 1 ? 'file' : 'files'} <span>·</span> {folder.pinned ? 'Pinned tab' : 'Folder'}</small></span><ArrowUpRight className="folder-open-arrow" size={17} /></button>
    <div className="folder-card-actions"><button onClick={onRename} title="Rename folder"><Pencil size={14} /></button><button onClick={onPin} title={folder.pinned ? 'Remove tab' : 'Make a tab'}><Pin size={14} className={folder.pinned ? 'pin-filled' : ''} /></button><button onClick={onDelete} title="Remove folder"><Trash2 size={14} /></button></div>
  </article>;
}

function FileRow({ item, assetUrl, onStar, onRename, onDelete, onDownload, onRestore, onPermanent, isTrash }) {
  return <div className="file-row">
    {item.kind === 'image' && assetUrl ? <img className="row-thumb" src={assetUrl} alt="" /> : <FileGlyph kind={item.kind} small />}
    <div className="file-row-name"><strong>{item.name}</strong><small>{formatSize(item.size)} <span>·</span> {item.sample ? 'Example file' : 'Added to your space'}</small></div>
    <span className="file-row-type">{item.kind.toUpperCase()}</span>
    <div className="file-row-actions">{!isTrash && <button onClick={onStar} title={item.starred ? 'Remove from starred' : 'Add to starred'}><Star size={15} className={item.starred ? 'star-filled' : ''} /></button>}{isTrash ? <><button onClick={onRestore} title="Restore"><RotateCcw size={15} /></button><button onClick={onPermanent} title="Delete permanently"><Trash2 size={15} /></button></> : <><button onClick={onDownload} title="Download"><ArrowDownToLine size={15} /></button><button onClick={onRename} title="Rename"><Pencil size={15} /></button><button onClick={onDelete} title="Move to trash"><Trash2 size={15} /></button></>}</div>
  </div>;
}

function FileCard({ item, assetUrl, onStar, onRename, onDelete, onDownload, onRestore, onPermanent, isTrash }) {
  return <article className="file-card"><div className="file-card-preview"><Preview item={item} assetUrl={assetUrl} /><div className="file-card-top"><span className="file-type-pill">{item.kind.toUpperCase()}</span>{!isTrash && <button className="card-star" onClick={onStar} title={item.starred ? 'Unstar' : 'Star'}><Star size={15} className={item.starred ? 'star-filled' : ''} /></button>}</div></div><div className="file-card-bottom"><div className="file-card-info"><strong title={item.name}>{item.name}</strong><small>{formatSize(item.size)} <span>·</span> {item.sample ? 'Example' : 'In your space'}</small></div><div className="file-card-actions">{isTrash ? <><button onClick={onRestore} title="Restore"><RotateCcw size={15} /></button><button onClick={onPermanent} title="Delete permanently"><Trash2 size={15} /></button></> : <><button onClick={onDownload} title="Download"><ArrowDownToLine size={15} /></button><button onClick={onRename} title="Rename"><Pencil size={15} /></button><button onClick={onDelete} title="Move to trash"><Trash2 size={15} /></button></>}</div></div></article>;
}

function EmptyState({ title, text, action }) {
  return <div className="empty-state"><div className="empty-illustration"><FolderOpen size={28} /><Sparkles size={16} /></div><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export default App;
