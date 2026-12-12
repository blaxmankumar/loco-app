import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Home,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Radio,
  Search,
  Share2,
  ShieldCheck,
  Upload,
  User,
  Users,
  Wifi,
  Battery,
  Signal,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { ALL_LOBBIES, DIVISION_LOBBIES, DIVISIONS, HELPLINES, OFFICIAL_DRIVE_DOCS_URL, ROLES, SHIFT_ROSTER } from '../data/initialData';
import { LocoLogo, OfficerAvatar, TrainPhotoGraphic } from './BrandAssets';
import ImportantNumbersPanel from './ImportantNumbersPanel';
import { LOCO_QUIZ_QUESTIONS } from '../data/locoQuizQuestions';

export default function MobileCrewApp({
  framed = true,
  initialTab = 'dashboard',
  onSwitchToAdmin = null,
  onOpenContactModal,
  onOpenUploadModal,
  onOpenIncidentModal,
  onPreviewDoc,
  onPreviewNotice,
  onOpenAuth,
}) {
  const {
    isFirebaseConfigured,
    currentUser,
    firebaseLogout,
    pendingApprovals,
    contacts,
    notices,
    addNotice,
    documents,
    alerts,
    recentActivity,
    lang,
    toggleLang,
    t,
    driverGpsEnabled,
    toggleDriverGps,
    captureRealGps,
  } = useAppState();
  const [tab, setTab] = useState(initialTab);
  const [hubSegment, setHubSegment] = useState('Operations');
  const [vaultGroup, setVaultGroup] = useState('Rulebooks');
  const [docCategory, setDocCategory] = useState('All');
  const [dirSearch, setDirSearch] = useState('');
  const [dirSegment, setDirSegment] = useState('crew');
  const [dirDivision, setDirDivision] = useState('All');
  const [dirLobby, setDirLobby] = useState('All');
  const [dirStation, setDirStation] = useState('All');
  const [dirRole, setDirRole] = useState('All');
  const [dirLimit, setDirLimit] = useState(120);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [adminCrewSearch, setAdminCrewSearch] = useState('');
  const [adminSelectedCrew, setAdminSelectedCrew] = useState(false);
  const [trainQuery, setTrainQuery] = useState('');
  const [trainStatusLoading, setTrainStatusLoading] = useState(false);
  const [trainStatusError, setTrainStatusError] = useState('');
  const [trainStatusData, setTrainStatusData] = useState(null);

  const openWhereIsMyTrain = (rawQuery) => {
    const clean = (rawQuery || '').trim();
    const digits = clean.replace(/\D/g, '');
    const targetUrl =
      digits.length === 5
        ? `https://www.railyatri.in/live-train-status/${digits}`
        : `https://www.google.com/search?q=${encodeURIComponent(`${clean || 'Indian Railways'} live train running status`)}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const handleTrackTrain = (e) => {
    e.preventDefault();
    setTrainStatusError('');
    setTrainStatusData(null);
    openWhereIsMyTrain(trainQuery);
  };
  const [crewDashProfile, setCrewDashProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('loco_crew_dashboard_profile');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      name: '',
      crewId: '',
      fatherName: '',
      crewType: 'Loco Pilot (Mail/Express)',
      designation: '',
      hq: 'Bilaspur (BSP)',
      dob: '',
      maritalStatus: 'Married',
      traction: 'Electric',
      uid: '',
      gradePay: '',
      bloodGroup: 'O+',
      cliName: '',
      appointmentDate: '',
      lastPromotion: '',
      address: '',
      pmeDate: '',
      pmeDue: '',
      retDate: '',
      retDue: '',
      asigDate: '',
      asigDue: '',
      kavachDate: '',
      kavachDue: '',
    };
  });
  const [editingCrewDash, setEditingCrewDash] = useState(false);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());

  // 5-Day Due Date Alert Engine (PME, RET, ASIG, Kavach)
  const upcomingDueAlerts = useMemo(() => {
    const items = [
      { key: 'pmeDue', label: 'PME' },
      { key: 'retDue', label: 'RET' },
      { key: 'asigDue', label: 'ASIG' },
      { key: 'kavachDue', label: 'Kavach' },
    ];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const list = [];
    items.forEach(({ key, label }) => {
      const val = crewDashProfile[key];
      if (!val) return;
      const due = new Date(val);
      if (Number.isNaN(due.getTime())) return;
      due.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 5) {
        list.push({
          key,
          label,
          date: val,
          diffDays,
          text:
            diffDays < 0
              ? `${label} Overdue by ${Math.abs(diffDays)} day(s) (${val})`
              : diffDays === 0
              ? `${label} Due TODAY (${val})`
              : `${label} Due in ${diffDays} day(s) (${val})`,
        });
      }
    });
    return list;
  }, [crewDashProfile]);

  // Android WebView Back-Button Fix: real #hash URLs ensure webView.canGoBack() === true in Capacitor APK
  const navStateRef = React.useRef({ tab, docCategory, showRosterModal });
  navStateRef.current = { tab, docCategory, showRosterModal };

  const navigateTab = (nextTab) => {
    if (nextTab !== tab) {
      try {
        window.history.pushState({ locoNav: true, tab: nextTab, docCategory: 'All' }, '', `#tab=${encodeURIComponent(nextTab)}`);
      } catch {
        // ignore history errors
      }
    }
    setTab(nextTab);
    if (nextTab !== 'documents') setDocCategory('All');
  };

  const openFolder = (cat) => {
    if (cat !== docCategory) {
      try {
        window.history.pushState({ locoNav: true, tab, docCategory: cat }, '', `#folder=${encodeURIComponent(cat)}`);
      } catch {
        // ignore history errors
      }
    }
    setDocCategory(cat);
  };

  useEffect(() => {
    // Seed a real #home hash entry so Android WebView canGoBack() is true on first Back press
    try {
      if (!window.location.hash || window.location.hash === '#') {
        window.history.replaceState({ locoBase: true, tab: 'dashboard', docCategory: 'All' }, '', '#base');
        window.history.pushState({ locoGuard: true, tab: 'dashboard', docCategory: 'All' }, '', '#home');
      }
    } catch {
      // ignore
    }

    const handleBack = () => {
      const cur = navStateRef.current;
      if (cur.showRosterModal) {
        setShowRosterModal(false);
        return;
      }
      if (cur.docCategory !== 'All') {
        setDocCategory('All');
        return;
      }
      if (cur.tab !== 'dashboard') {
        setTab('dashboard');
        return;
      }
    };

    window.addEventListener('popstate', handleBack);
    window.addEventListener('hashchange', handleBack);

    // Native Capacitor Android Hardware/Gesture Back Button Interceptor
    let capBackHandle = null;
    const capApp = window.Capacitor?.Plugins?.App;
    if (capApp?.addListener) {
      Promise.resolve(
        capApp.addListener('backButton', () => {
          const cur = navStateRef.current;
          if (cur.showRosterModal) {
            setShowRosterModal(false);
            return;
          }
          if (cur.docCategory !== 'All') {
            setDocCategory('All');
            return;
          }
          if (cur.tab !== 'dashboard') {
            setTab('dashboard');
            return;
          }
          // On Dashboard: minimize instead of abruptly killing the app
          if (capApp.minimizeApp) {
            capApp.minimizeApp();
          }
        })
      )
        .then((h) => {
          capBackHandle = h;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('popstate', handleBack);
      window.removeEventListener('hashchange', handleBack);
      if (capBackHandle?.remove) capBackHandle.remove();
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentHour(new Date().getHours()), 60000);
    return () => clearInterval(timer);
  }, []);

  const greetingKey =
    currentHour >= 5 && currentHour < 12
      ? 'goodMorning'
      : currentHour >= 12 && currentHour < 17
      ? 'goodAfternoon'
      : currentHour >= 17 && currentHour < 21
      ? 'goodEvening'
      : 'goodNight';

  const [customLobbies, setCustomLobbies] = useState(() => {
    try {
      const saved = localStorage.getItem('loco_custom_lobbies_v1');
      return saved ? JSON.parse(saved) : { Bilaspur: [], Raipur: [], Nagpur: [] };
    } catch {
      return { Bilaspur: [], Raipur: [], Nagpur: [] };
    }
  });
  const [showAddLobby, setShowAddLobby] = useState(false);
  const [newLobbyDiv, setNewLobbyDiv] = useState('Bilaspur');
  const [newLobbyName, setNewLobbyName] = useState('');

  const [customNotices, setCustomNotices] = useState(() => {
    try {
      const saved = localStorage.getItem('loco_custom_notices_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showAddNoticeForm, setShowAddNoticeForm] = useState(false);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeBody, setNewNoticeBody] = useState('');
  const [newNoticeCat, setNewNoticeCat] = useState('Safety');
  const [newNoticeFileName, setNewNoticeFileName] = useState('');
  const [newNoticeFileUrl, setNewNoticeFileUrl] = useState('');
  const [newNoticeFile, setNewNoticeFile] = useState(null);
  const [newNoticeLink, setNewNoticeLink] = useState('');

  const handleNoticeFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewNoticeFile(file);
    setNewNoticeFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewNoticeFileUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddNotice = async (e) => {
    e.preventDefault();
    const title = newNoticeTitle.trim();
    if (!title) return;
    const entry = {
      id: `custom-not-${Date.now()}`,
      title,
      body: newNoticeBody.trim() || title,
      description: newNoticeBody.trim() || title,
      category: newNoticeCat,
      priority: newNoticeCat === 'Safety',
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      issuedBy: currentUser?.name || 'Admin',
      division: currentUser?.division || 'Bilaspur',
      fileName: newNoticeFileName || '',
      fileUrl: newNoticeFileUrl || '',
      attachmentFile: newNoticeFile || null,
      attachmentName: newNoticeFileName || '',
      attachmentDataUrl: newNoticeFileUrl || null,
      linkUrl: newNoticeLink.trim() || '',
    };
    // Sync live to Firebase Firestore so ALL crew members receive it immediately!
    if (typeof addNotice === 'function') {
      try {
        await addNotice(entry);
      } catch {
        const next = [entry, ...customNotices];
        setCustomNotices(next);
        try {
          localStorage.setItem('loco_custom_notices_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    } else {
      const next = [entry, ...customNotices];
      setCustomNotices(next);
    }
    setNewNoticeTitle('');
    setNewNoticeBody('');
    setNewNoticeFileName('');
    setNewNoticeFileUrl('');
    setNewNoticeFile(null);
    setNewNoticeLink('');
    setShowAddNoticeForm(false);
  };

  const allNotices = [...customNotices, ...notices];

  const handleAddLobby = (e) => {
    e.preventDefault();
    const clean = newLobbyName.trim();
    if (!clean) return;
    setCustomLobbies((prev) => {
      const existing = prev[newLobbyDiv] || [];
      if (existing.includes(clean)) return prev;
      const next = { ...prev, [newLobbyDiv]: [...existing, clean] };
      try {
        localStorage.setItem('loco_custom_lobbies_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    setNewLobbyName('');
    setShowAddLobby(false);
  };

  const mergedDivisionLobbies = {
    Bilaspur: [...(DIVISION_LOBBIES.Bilaspur || []), ...(customLobbies.Bilaspur || [])],
    Raipur: [...(DIVISION_LOBBIES.Raipur || []), ...(customLobbies.Raipur || [])],
    Nagpur: [...(DIVISION_LOBBIES.Nagpur || []), ...(customLobbies.Nagpur || [])],
  };
  const visibleLobbies =
    dirDivision === 'All'
      ? [...mergedDivisionLobbies.Bilaspur, ...mergedDivisionLobbies.Raipur, ...mergedDivisionLobbies.Nagpur]
      : mergedDivisionLobbies[dirDivision] || [];

  const priorityNotice = notices.find((n) => n.priority) || notices[0];

  const availableStations = useMemo(() => {
    const set = new Set(contacts.map((c) => (c.station || '').trim().toUpperCase()).filter(Boolean));
    return Array.from(set).sort();
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      if (dirDivision !== 'All' && !(c.division || '').toLowerCase().includes(dirDivision.toLowerCase())) return false;
      if (dirLobby !== 'All' && (c.lobby || '') !== dirLobby && !dirLobby.toLowerCase().includes(`(${(c.station || '').toLowerCase()})`)) return false;
      if (dirStation !== 'All' && (c.station || '').trim().toUpperCase() !== dirStation) return false;
      if (dirRole !== 'All' && c.role !== dirRole) return false;
      if (!q) return true;
      return `${c.name} ${c.employeeId || ''} ${c.designation || ''} ${c.station} ${c.lobby || ''} ${c.phone} ${c.division} ${c.role}`.toLowerCase().includes(q);
    });
  }, [contacts, dirDivision, dirLobby, dirStation, dirRole, dirSearch]);

  const filteredDocs = useMemo(() => {
    if (docCategory === 'All') return documents;
    const match = documents.filter((d) => d.category === docCategory);
    return match.length > 0 ? match : documents;
  }, [documents, docCategory]);

  const appScreen = (
    <div className="flex flex-col h-full bg-[#F3F6FB] text-[#0E2347] relative overflow-hidden">
      {/* ANDROID STATUS BAR (shown inside phone frame) */}
      {framed && (
        <div className="bg-[#122B56] text-white px-5 pt-2.5 pb-1 flex items-center justify-between text-[11px] font-semibold shrink-0 relative">
          <span>9:30</span>
          <div className="w-3.5 h-3.5 rounded-full bg-[#070E1C] border border-white/10 absolute left-1/2 -translate-x-1/2 top-2" />
          <div className="flex items-center gap-1.5 opacity-90">
            <Signal className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* SCROLLABLE BODY */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-24">
        {/* ================= TAB 1: DASHBOARD (PHOTO 3) ================= */}
        {tab === 'dashboard' && (
          <div>
            {/* Curved Navy Header with Gold Edge */}
            <div className="mobile-wave-header text-white px-4 pt-[max(28px,env(safe-area-inset-top))] pb-6 relative overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <LocoLogo size={26} variant="inline" />
                  <span className="font-extrabold text-[17px] tracking-tight">LOCO</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={toggleLang}
                    className="px-2 py-1 rounded-full bg-white/15 border border-[#F3D27A]/40 text-[10px] font-extrabold text-[#F3D27A] hover:bg-white/25 transition"
                    title="Switch English / हिंदी"
                  >
                    {lang === 'hi' ? 'EN' : 'हिंदी'}
                  </button>
                  <button
                    onClick={() => setTab('directory')}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (onSwitchToAdmin && pendingApprovals.length > 0) {
                        onSwitchToAdmin();
                      } else {
                        setTab('notices');
                      }
                    }}
                    className="relative w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
                  >
                    <Bell className="w-4 h-4" />
                    {currentUser?.isAdmin && pendingApprovals.length > 0 ? (
                      <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-extrabold flex items-center justify-center absolute -top-1 -right-1">
                        {pendingApprovals.length}
                      </span>
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#F3D27A] absolute top-1.5 right-1.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[21px] font-extrabold leading-tight">{t(greetingKey)}</h2>
                  <p className="text-[11.5px] text-blue-200/90 mt-0.5">{t('keepSmooth')} 🚆</p>
                  <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#E5B84B] to-[#F3D27A] text-[#0E2347] text-[10.5px] font-extrabold shadow-sm">
                      <Check className="w-3 h-3 stroke-[3]" /> {t('approvedUser')}
                    </span>
                    <button
                      onClick={toggleDriverGps}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border transition ${
                        driverGpsEnabled
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                          : 'bg-white/10 text-slate-300 border-white/20'
                      }`}
                    >
                      <Radio className={`w-2.5 h-2.5 ${driverGpsEnabled ? 'animate-pulse' : ''}`} />
                      {driverGpsEnabled ? t('liveGpsOn') : t('liveGpsOff')}
                    </button>
                  </div>
                </div>
                <OfficerAvatar name="Crew Officer" variant="officer-male-1" size={58} ring />
              </div>

              {/* Curved gold + white bottom swoop */}
              <svg viewBox="0 0 390 26" className="w-full absolute -bottom-px left-0 right-0 block" preserveAspectRatio="none">
                <path d="M0,18 Q240,28 390,2 L390,26 L0,26 Z" fill="#D4A13B" />
                <path d="M0,22 Q245,30 390,9 L390,26 L0,26 Z" fill="#F2F5FA" />
              </svg>
            </div>

            <div className="px-3.5 -mt-1 space-y-3">
              {/* Live Train Running Status / Location Search Card */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-extrabold text-[#0E2347] flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-[#D4A13B]" />
                    Live Train Location
                  </p>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Live
                  </span>
                </div>
                <form onSubmit={handleTrackTrain} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={trainQuery}
                    onChange={(e) => setTrainQuery(e.target.value)}
                    placeholder="Train No. or Name (e.g. 12853 / Amarkantak)"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs font-bold text-[#0E2347] focus:outline-none focus:border-[#0E2347]"
                  />
                  <button
                    type="submit"
                    disabled={trainStatusLoading}
                    className="px-4 py-2 rounded-xl bg-[#0E2347] text-[#F3D27A] text-xs font-extrabold shrink-0 shadow-sm disabled:opacity-60"
                  >
                    {trainStatusLoading ? '...' : 'Track'}
                  </button>
                </form>

                {trainStatusError && (
                  <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                    {trainStatusError}
                  </p>
                )}

                {trainStatusData && (
                  <div className="rounded-xl bg-[#F4F7FC] border border-[#0E2347]/15 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-extrabold text-[#0E2347] truncate">
                        🚆 {trainStatusData.train_number || trainStatusData.trainNo}{' '}
                        {trainStatusData.train_name || ''}
                      </p>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          Number(trainStatusData.delay) > 0
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {Number(trainStatusData.delay) > 0 ? `Late ${trainStatusData.delay}m` : 'On Time'}
                      </span>
                    </div>
                    <p className="text-[11.5px] font-bold text-[#0E2347]">
                      📍 {trainStatusData.current_station_name || trainStatusData.current_location_info?.[0]?.readable_message || 'Running Live'}
                    </p>
                    {trainStatusData.status_as_of && (
                      <p className="text-[10px] text-slate-500">🕒 {trainStatusData.status_as_of}</p>
                    )}
                    {trainStatusData.next_stoppage_info?.next_stoppage && (
                      <p className="text-[10.5px] font-semibold text-slate-700">
                        ⏭ Next: {trainStatusData.next_stoppage_info.next_stoppage}{' '}
                        {trainStatusData.next_stoppage_info.next_stoppage_time_diff
                          ? `(${trainStatusData.next_stoppage_info.next_stoppage_time_diff})`
                          : ''}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 5-Day Due Date Alert Banner on Home Dashboard (PME, RET, ASIG, Kavach) */}
              {upcomingDueAlerts.length > 0 && (
                <button
                  onClick={() => {
                    navigateTab('documents');
                    setVaultGroup('CBC');
                    openFolder('Crew Dashboard');
                  }}
                  className="w-full text-left rounded-2xl bg-gradient-to-r from-red-600 to-amber-600 text-white px-3.5 py-2.5 shadow-md flex items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#F3D27A] mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-extrabold">
                        ⚠️ Due Date Alert ({upcomingDueAlerts.length})
                      </p>
                      <p className="text-[10.5px] text-white/95 truncate">
                        {upcomingDueAlerts.map((a) => a.text).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}

              {/* Live Admin Approval Notification Banner (visible ONLY to Admin!) */}
              {onSwitchToAdmin && pendingApprovals.length > 0 && (
                <button
                  onClick={onSwitchToAdmin}
                  className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-amber-600 text-white px-3.5 py-2.5 shadow-md flex items-center justify-between gap-2 animate-pulse"
                >
                  <div className="flex items-center gap-2 min-w-0 text-left">
                    <Bell className="w-4 h-4 shrink-0 text-[#F3D27A]" />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-extrabold truncate">
                        🔔 {pendingApprovals.length} New Staff Approval Request{pendingApprovals.length > 1 ? 's' : ''}
                      </p>
                      <p className="text-[10px] text-white/90 truncate">
                        Tap to open Admin Panel &amp; Approve/Reject now
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}

              {/* 3-Stat Strip (Pending Tasks removed) */}
              <div className="bg-white rounded-2xl shadow-card border border-slate-200/70 grid grid-cols-3 divide-x divide-slate-100 py-2.5 px-1">
                <StatCell icon={Users} iconColor="text-[#1A3F7A]" num={contacts.length} label={t('activeCrew')} onClick={() => navigateTab('directory')} />
                <StatCell icon={FileText} iconColor="text-[#D4A13B]" num={notices.length + 3} label={t('noticesToday')} onClick={() => navigateTab('notices')} />
                <StatCell icon={Layers} iconColor="text-[#1A3F7A]" num={36 + documents.length} label={t('docsShared')} onClick={() => navigateTab('documents')} />
              </div>

              {/* 6 Quick Tiles (Shift Roster replaced with Loco Quiz) */}
              <div className="grid grid-cols-3 gap-2">
                <QuickTile icon={Users} label={t('crewDirectory')} tone="navy" onClick={() => navigateTab('directory')} />
                <QuickTile icon={Megaphone} label={t('notices')} tone="gold" onClick={() => navigateTab('notices')} />
                <QuickTile icon={FolderOpen} label={t('documents')} tone="gold" onClick={() => navigateTab('documents')} />
                <QuickTile icon={Phone} label={t('helplines')} tone="gold" onClick={() => navigateTab('profile')} />
                <QuickTile
                  icon={Check}
                  label="Loco Quiz"
                  tone="gold"
                  onClick={() => {
                    setQuizIndex(0);
                    setQuizSelected(null);
                    setQuizScore(0);
                    setQuizFinished(false);
                    setShowRosterModal(true);
                  }}
                />
                <QuickTile icon={AlertTriangle} label={t('reportIncident')} tone="amber" onClick={onOpenIncidentModal} />
              </div>

              {/* Recent Documents + Emergency Helplines */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white border border-slate-200/70 p-3 shadow-card">
                  <button
                    onClick={() => setTab('documents')}
                    className="w-full flex items-center justify-between text-[11.5px] font-extrabold text-[#0E2347] mb-2"
                  >
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#D4A13B]" /> Recent Docs
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <div className="space-y-2">
                    {documents.slice(0, 2).map((d) => (
                      <button
                        key={d.id}
                        onClick={() => onPreviewDoc(d)}
                        className="w-full text-left flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50"
                      >
                        <span
                          className={`w-7 h-7 rounded-md text-[8px] font-extrabold text-white flex items-center justify-center shrink-0 ${
                            d.type === 'DRV' ? 'bg-emerald-600' : d.type === 'PDF' ? 'bg-red-600' : 'bg-sky-500'
                          }`}
                        >
                          {d.type}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10.5px] font-bold truncate">{d.fileName}</p>
                          <p className="text-[9px] text-slate-400 truncate">{d.size}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200/70 p-3 shadow-card flex flex-col justify-between">
                  <div className="flex items-center gap-1 text-[11.5px] font-extrabold text-[#0E2347] mb-2">
                    <span className="text-red-500">🚨</span> {t('emergencyHelplines')}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {HELPLINES.slice(0, 4).map((h) => (
                      <a
                        key={h.number}
                        href={`tel:${h.number}`}
                        className={`rounded-xl py-1.5 px-2.5 flex items-center justify-between gap-2 text-white font-bold shadow-sm active:scale-95 transition ${
                          h.color === 'gold'
                            ? 'bg-gradient-to-r from-[#D9A741] to-[#B68321]'
                            : h.color === 'red'
                            ? 'bg-gradient-to-r from-red-600 to-red-700'
                            : 'bg-gradient-to-r from-[#1A3C75] to-[#0E2347]'
                        }`}
                      >
                        <span className="text-[10px] truncate">{h.name.split(' (')[0]}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0">
                          <Phone className="w-3 h-3" />
                          {h.number}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: DIRECTORY (WITH PHOTO UPLOAD!) ================= */}
        {tab === 'directory' && (
          <div>
            <div className="mobile-wave-header text-white px-4 pt-3 pb-6 relative">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[19px] font-extrabold">LOCO Crew Directory</h2>
                  <p className="text-[11px] text-blue-200/85">SECR Divisions &amp; Lobbies · Tap camera for photo</p>
                </div>
                <button
                  onClick={() => onOpenContactModal(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#D4A13B] to-[#F3D27A] text-[#0E2347] text-[11px] font-extrabold shadow"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <svg viewBox="0 0 390 20" className="w-full absolute bottom-0 left-0 right-0" preserveAspectRatio="none">
                <path d="M0,14 Q230,22 390,2 L390,20 L0,20 Z" fill="#D4A13B" />
                <path d="M0,17 Q235,24 390,8 L390,20 L0,20 Z" fill="#F3F6FB" />
              </svg>
            </div>

            <div className="px-3.5 pt-2 space-y-2.5">
              {/* Toggle: Crew Contacts vs Official 74 Lobby/Control Numbers */}
              <div className="bg-white p-1 rounded-xl border border-slate-200 grid grid-cols-2 gap-1">
                <button
                  onClick={() => setDirSegment('crew')}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                    dirSegment === 'crew' ? 'bg-[#0E2347] text-[#F3D27A]' : 'text-slate-600'
                  }`}
                >
                  Crew Contacts ({contacts.length})
                </button>
                <button
                  onClick={() => setDirSegment('official')}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                    dirSegment === 'official' ? 'bg-[#0E2347] text-[#F3D27A]' : 'text-slate-600'
                  }`}
                >
                  Call Book &amp; TLC (126)
                </button>
              </div>

              {dirSegment === 'official' ? (
                <ImportantNumbersPanel
                  compact
                  divisionFilter={dirDivision}
                  lobbyFilter={dirLobby}
                  isAdmin={Boolean(currentUser?.isAdmin)}
                />
              ) : (
                <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Search name, station (BSP) or phone"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-[#D4A13B]"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={dirDivision}
                  onChange={(e) => {
                    setDirDivision(e.target.value);
                    setDirLobby('All');
                  }}
                  className="px-2 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold"
                >
                  <option value="All">All Divisions</option>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select
                  value={dirLobby}
                  onChange={(e) => setDirLobby(e.target.value)}
                  className="px-2 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold"
                >
                  <option value="All">All Lobbies</option>
                  {visibleLobbies.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <select
                  value={dirStation}
                  onChange={(e) => setDirStation(e.target.value)}
                  className="px-2 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold"
                >
                  <option value="All">All Stations</option>
                  {availableStations.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <select
                  value={dirRole}
                  onChange={(e) => setDirRole(e.target.value)}
                  className="px-2 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold"
                >
                  <option value="All">All Roles</option>
                  {ROLES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>

              {currentUser?.isAdmin && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAddLobby((v) => !v)}
                    className="w-full py-1.5 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold shadow-sm"
                  >
                    {showAddLobby ? 'Close Add Lobby' : '+ Add New Lobby (Admin Only)'}
                  </button>
                  {showAddLobby && (
                    <form
                      onSubmit={handleAddLobby}
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5"
                    >
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={newLobbyDiv}
                          onChange={(e) => setNewLobbyDiv(e.target.value)}
                          className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                        >
                          {DIVISIONS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        <input
                          value={newLobbyName}
                          onChange={(e) => setNewLobbyName(e.target.value)}
                          placeholder="e.g. Champa (CPH)"
                          required
                          className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-lg bg-[#0E2347] text-[#F3D27A] text-xs font-extrabold"
                      >
                        Save Lobby
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-500 px-0.5">
                <span>Showing {Math.min(dirLimit, filteredContacts.length)} of {filteredContacts.length} crew</span>
                {dirLobby === 'All' && dirDivision === 'All' && (
                  <span className="text-[#C8922A]">993 Verified BSP Crew Loaded</span>
                )}
              </div>

              <div className="space-y-2">
                {filteredContacts.slice(0, dirLimit).map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-2xl p-3 border border-slate-200/75 shadow-card flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        onClick={() => onOpenContactModal(c)}
                        className="relative shrink-0"
                        title="Attach or change photo"
                      >
                        <OfficerAvatar photo={c.photo} name={c.name} variant={c.avatarVariant} size={46} ring={Boolean(c.photo)} />
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#D4A13B] text-[#0E2347] border border-white flex items-center justify-center">
                          <Camera className="w-2.5 h-2.5" />
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[12.5px] font-extrabold text-[#0E2347] truncate">{c.name}</p>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate">
                          <span className="font-mono font-bold text-[#1A3F7A]">{c.employeeId}</span> · {c.designation || c.role} · <span className="font-bold text-[#0E2347]">{c.station}</span>
                        </p>
                        <p className="text-[11px] font-mono font-semibold text-slate-600">{c.phone}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`https://wa.me/91${c.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <a
                        href={`tel:${c.phone}`}
                        className="w-8 h-8 rounded-xl bg-blue-50 text-[#0E2347] flex items-center justify-center hover:bg-[#0E2347] hover:text-white transition"
                        title="Call"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
                {filteredContacts.length > dirLimit && (
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      onClick={() => setDirLimit((n) => n + 200)}
                      className="px-3.5 py-2 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold"
                    >
                      Load More (+200)
                    </button>
                    <button
                      onClick={() => setDirLimit(filteredContacts.length)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-[#0E2347] text-[11px] font-extrabold"
                    >
                      Show All ({filteredContacts.length})
                    </button>
                  </div>
                )}
              </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: NOTICES & DOCUMENT HUB (PHOTO 2) ================= */}
        {tab === 'notices' && (
          <div>
            {/* Curved Navy Header matching Photo 2 */}
            <div className="mobile-wave-header text-white px-4 pt-2.5 pb-6 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <LocoLogo size={24} variant="inline" />
                  <span className="font-extrabold text-[16px]">LOCO</span>
                </div>
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 opacity-90" />
                  <div className="relative">
                    <Bell className="w-4 h-4 opacity-90" />
                    <span className="w-2 h-2 rounded-full bg-[#F3D27A] absolute -top-0.5 -right-0.5" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[20px] font-extrabold leading-tight">Official Notices</h2>
                  <p className="text-[11px] text-blue-200/85 mt-0.5">Live circulars &amp; updates for railway staff</p>
                  <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#E5B84B] to-[#F3D27A] text-[#0E2347] text-[10.5px] font-extrabold">
                      <Check className="w-3 h-3 stroke-[3]" /> Approved User
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#F3D27A]/60 text-[#F3D27A] text-[10.5px] font-bold">
                      <Lock className="w-2.5 h-2.5" /> Protected Access
                    </span>
                  </div>
                </div>
                <OfficerAvatar name="Crew Officer" variant="officer-male-1" size={54} ring />
              </div>

              <svg viewBox="0 0 390 22" className="w-full absolute bottom-0 left-0 right-0" preserveAspectRatio="none">
                <path d="M0,15 Q240,24 390,2 L390,22 L0,22 Z" fill="#D4A13B" />
                <path d="M0,19 Q245,26 390,9 L390,22 L0,22 Z" fill="#F3F6FB" />
              </svg>
            </div>

            <div className="px-3.5 pt-2 space-y-3">
              {/* 3-Option Segmented Tabs: Operations | Safety Alert | Recent Activity */}
              <div className="bg-white p-1 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-3 gap-1">
                {['Operations', 'Safety Alert', 'Recent Activity'].map((seg) => (
                  <button
                    key={seg}
                    onClick={() => setHubSegment(seg)}
                    className={`py-2 px-1 rounded-xl text-[10.5px] font-extrabold transition truncate ${
                      hubSegment === seg
                        ? 'bg-[#0E2347] text-[#F3D27A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0E2347]'
                    }`}
                  >
                    {seg}
                  </button>
                ))}
              </div>

              {currentUser?.isAdmin && (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewNoticeCat(hubSegment === 'Operations' ? 'Operations' : hubSegment === 'Recent Activity' ? 'Activity' : 'Safety');
                      setShowAddNoticeForm((v) => !v);
                    }}
                    className="w-full py-2 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[11.5px] font-extrabold shadow-sm"
                  >
                    {showAddNoticeForm ? 'Close Add Form' : `+ Add ${hubSegment} (Admin Only)`}
                  </button>
                  {showAddNoticeForm && (
                    <form
                      onSubmit={handleAddNotice}
                      className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-2"
                    >
                      <select
                        value={newNoticeCat}
                        onChange={(e) => setNewNoticeCat(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value="Operations">Operations</option>
                        <option value="Safety">Safety Alert</option>
                        <option value="Activity">Recent Activity</option>
                      </select>
                      <input
                        value={newNoticeTitle}
                        onChange={(e) => setNewNoticeTitle(e.target.value)}
                        placeholder="Title (e.g. Caution Order / Safety Circular)"
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <textarea
                        value={newNoticeBody}
                        onChange={(e) => setNewNoticeBody(e.target.value)}
                        placeholder="Details / Message..."
                        rows={2}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="url"
                        value={newNoticeLink}
                        onChange={(e) => setNewNoticeLink(e.target.value)}
                        placeholder="🔗 Paste Link URL (Optional, e.g. https://...)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <label className="block w-full px-2.5 py-2 rounded-lg border border-dashed border-[#0E2347]/40 bg-white text-[11px] font-bold text-[#0E2347] cursor-pointer text-center">
                        {newNoticeFileName ? `📎 ${newNoticeFileName}` : '📎 Upload PDF / Photo / Video (Optional)'}
                        <input
                          type="file"
                          accept=".pdf,image/*,video/*"
                          onChange={handleNoticeFilePick}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-lg bg-[#0E2347] text-[#F3D27A] text-xs font-extrabold"
                      >
                        Publish Notice
                      </button>
                    </form>
                  )}
                </div>
              )}

              {hubSegment === 'Operations' && (
                <div className="space-y-2">
                  <h3 className="text-[13px] font-extrabold text-[#0E2347]">Operations Notices</h3>
                  {allNotices
                    .filter((n) => {
                      const c = (n.category || '').toLowerCase();
                      return c !== 'safety' && c !== 'activity';
                    })
                    .map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onPreviewNotice(n)}
                        className="bg-white rounded-xl p-2.5 border border-slate-200/75 shadow-sm space-y-1.5 cursor-pointer hover:border-[#D4A13B]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#FDF4DF] text-[#C8922A] flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[12px] font-bold text-[#0E2347] truncate">{n.title}</p>
                              <p className="text-[10px] text-slate-400">{n.date}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewNotice(n);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold shrink-0"
                          >
                            <Download className="w-3 h-3" /> Download
                          </button>
                        </div>
                        {(n.fileUrl || n.linkUrl) && (
                          <div className="flex items-center gap-2 pt-1 pl-10 flex-wrap" onClick={(e) => e.stopPropagation()}>
                            {n.fileUrl && (
                              <a
                                href={n.fileUrl}
                                download={n.fileName || `${n.title}.pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold"
                              >
                                📎 {n.fileName || 'Open File'}
                              </a>
                            )}
                            {n.linkUrl && (
                              <a
                                href={n.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[10.5px] font-extrabold"
                              >
                                🔗 Open Link
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {hubSegment === 'Safety Alert' && (
                <div className="space-y-2">
                  <h3 className="text-[13px] font-extrabold text-[#0E2347]">Safety Alerts</h3>
                  {allNotices
                    .filter((n) => (n.category || '').toLowerCase() === 'safety' || n.priority)
                    .map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onPreviewNotice(n)}
                        className="bg-white rounded-xl p-2.5 border border-red-200/80 border-l-4 border-l-red-600 shadow-sm space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                              <AlertTriangle className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[12px] font-bold text-[#0E2347] truncate">{n.title}</p>
                              <p className="text-[10px] text-slate-500 line-clamp-1">{n.body || n.description}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewNotice(n);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10.5px] font-extrabold shrink-0"
                          >
                            <Download className="w-3 h-3" /> Download
                          </button>
                        </div>
                        {(n.fileUrl || n.linkUrl) && (
                          <div className="flex items-center gap-2 pt-1 pl-10 flex-wrap" onClick={(e) => e.stopPropagation()}>
                            {n.fileUrl && (
                              <a
                                href={n.fileUrl}
                                download={n.fileName || `${n.title}.pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold"
                              >
                                📎 {n.fileName || 'Open File'}
                              </a>
                            )}
                            {n.linkUrl && (
                              <a
                                href={n.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[10.5px] font-extrabold"
                              >
                                🔗 Open Link
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {hubSegment === 'Recent Activity' && (
                <div className="bg-white rounded-2xl p-3 border border-slate-200/75 shadow-sm space-y-2.5">
                  <h3 className="text-[13px] font-extrabold text-[#0E2347]">Recent Activity</h3>
                  {allNotices
                    .filter((n) => (n.category || '').toLowerCase() === 'activity')
                    .map((n) => (
                      <div key={n.id} className="border-t border-slate-100 pt-2 space-y-1.5">
                        <div className="flex items-start justify-between gap-2 text-[11px]">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Share2 className="w-3.5 h-3.5 text-[#1A3F7A] shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-slate-700 leading-snug">
                                <span className="font-bold text-[#0E2347]">{n.title}</span> {n.description}
                              </p>
                              <p className="text-[9.5px] text-slate-400 mt-0.5">{n.date}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onPreviewNotice(n)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[10px] font-extrabold shrink-0"
                          >
                            <Download className="w-3 h-3" /> Download
                          </button>
                        </div>
                        {(n.fileUrl || n.linkUrl) && (
                          <div className="flex items-center gap-2 pl-6 flex-wrap">
                            {n.fileUrl && (
                              <a
                                href={n.fileUrl}
                                download={n.fileName || `${n.title}.pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold"
                              >
                                📎 {n.fileName || 'Open File'}
                              </a>
                            )}
                            {n.linkUrl && (
                              <a
                                href={n.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[10.5px] font-extrabold"
                              >
                                🔗 Open Link
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  {recentActivity.map((a) => (
                    <div key={a.id} className="flex items-start gap-2.5 text-[11px] border-t border-slate-100 pt-2">
                      <Share2 className="w-3.5 h-3.5 text-[#1A3F7A] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-slate-700 leading-snug">
                          <span className="font-bold text-[#0E2347]">{a.title}</span> {a.detail}
                        </p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5">{a.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 4: DOCUMENTS ================= */}
        {tab === 'documents' && (
          <div>
            <div className="mobile-wave-header text-white px-4 pt-3 pb-6 relative">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[19px] font-extrabold">Document Vault</h2>
                  <p className="text-[11px] text-blue-200/85">Upload, preview &amp; share files securely</p>
                </div>
                {currentUser?.isAdmin && (
                  <button
                    onClick={onOpenUploadModal}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#D4A13B] to-[#F3D27A] text-[#0E2347] text-[11px] font-extrabold"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload
                  </button>
                )}
              </div>
              <svg viewBox="0 0 390 20" className="w-full absolute bottom-0 left-0 right-0" preserveAspectRatio="none">
                <path d="M0,14 Q230,22 390,2 L390,20 L0,20 Z" fill="#D4A13B" />
                <path d="M0,17 Q235,24 390,8 L390,20 L0,20 Z" fill="#F3F6FB" />
              </svg>
            </div>
            <div className="px-3.5 pt-2 space-y-2.5">
              {/* OPEN FOLDER VIEW (When any folder is tapped!) */}
              {docCategory !== 'All' ? (
                <div className="space-y-2.5">
                  <div className="bg-white rounded-2xl p-3.5 border border-[#D4A13B]/45 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => setDocCategory('All')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[#0E2347] text-[11px] font-extrabold hover:bg-slate-200 transition"
                      >
                        ← All Folders
                      </button>
                      {currentUser?.isAdmin && (
                        <button
                          onClick={() => onOpenUploadModal(docCategory)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#D4A13B] to-[#F3D27A] text-[#0E2347] text-[11px] font-extrabold shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Here
                        </button>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-[14px] font-extrabold text-[#0E2347]">📁 {docCategory}</p>
                        <p className="text-[10.5px] text-slate-500">
                          {vaultGroup} · {documents.filter((d) => d.category === docCategory).length} file(s) available
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* CREW DASHBOARD PROFILE CARD (Name, Crew ID, Father's Name, Crew Type, HQ, DOB) */}
                  {docCategory === 'Crew Dashboard' && (
                    <div className="bg-white rounded-2xl p-3.5 border border-[#D4A13B]/45 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[13.5px] font-extrabold text-[#0E2347]">Crew Details</p>
                          <p className="text-[10.5px] text-slate-500">
                            {currentUser?.isAdmin
                              ? `Admin View · All ${contacts.length} Crew Records Accessible`
                              : 'Personal Crew Record (Visible only to you & Admin)'}
                          </p>
                        </div>
                        {!currentUser?.isAdmin && (
                          <button
                            onClick={() => {
                              if (editingCrewDash) {
                                try {
                                  localStorage.setItem('loco_crew_dashboard_profile', JSON.stringify(crewDashProfile));
                                  if (crewDashProfile.crewId) {
                                    const rawMap = localStorage.getItem('loco_crew_profiles_by_id_v1');
                                    const map = rawMap ? JSON.parse(rawMap) : {};
                                    map[crewDashProfile.crewId] = crewDashProfile;
                                    localStorage.setItem('loco_crew_profiles_by_id_v1', JSON.stringify(map));
                                  }
                                } catch {
                                  // ignore
                                }
                              }
                              setEditingCrewDash((v) => !v);
                            }}
                            className="px-3 py-1 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold"
                          >
                            {editingCrewDash ? 'Save' : 'Edit'}
                          </button>
                        )}
                      </div>

                      {currentUser?.isAdmin && (
                        <div className="p-2.5 rounded-xl bg-[#F4F7FC] border border-slate-200 space-y-1.5">
                          <p className="text-[10.5px] font-extrabold text-[#0E2347]">
                            Admin: Search Crew by Name or Crew ID
                          </p>
                          <input
                            type="text"
                            value={adminCrewSearch}
                            onChange={(e) => setAdminCrewSearch(e.target.value)}
                            placeholder="Type Name or Crew ID (e.g. BSP1042)..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0E2347]"
                          />
                          {adminCrewSearch.trim().length > 0 && (
                            <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
                              {contacts
                                .filter((c) => {
                                  const q = adminCrewSearch.trim().toLowerCase();
                                  return (
                                    (c.name || '').toLowerCase().includes(q) ||
                                    (c.employeeId || '').toLowerCase().includes(q)
                                  );
                                })
                                .slice(0, 15)
                                .map((picked) => (
                                  <button
                                    key={picked.id}
                                    type="button"
                                    onClick={() => {
                                      let savedForPicked = null;
                                      try {
                                        const rawMap = localStorage.getItem('loco_crew_profiles_by_id_v1');
                                        const map = rawMap ? JSON.parse(rawMap) : {};
                                        savedForPicked = map[picked.employeeId] || null;
                                      } catch {
                                        savedForPicked = null;
                                      }
                                      setCrewDashProfile(
                                        savedForPicked || {
                                          name: picked.name || '',
                                          crewId: picked.employeeId || '',
                                          hrmsId: '',
                                          phone: picked.phone || '',
                                          fatherName: '',
                                          crewType: picked.role || '',
                                          designation: picked.designation || picked.role || '',
                                          hq: picked.lobby || picked.station || '',
                                          dob: '',
                                          maritalStatus: '',
                                          traction: 'Electric',
                                          uid: '',
                                          gradePay: '',
                                          bloodGroup: '',
                                          cliName: '',
                                          appointmentDate: '',
                                          lastPromotion: '',
                                          address: '',
                                          pmeDone: '',
                                          pmeDue: '',
                                          retDone: '',
                                          retDue: '',
                                          asigDone: '',
                                          asigDue: '',
                                          kavachDone: '',
                                          kavachDue: '',
                                        }
                                      );
                                      setAdminSelectedCrew(true);
                                      setAdminCrewSearch('');
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#0E2347] text-[11px] font-bold text-[#0E2347] flex items-center justify-between gap-2"
                                  >
                                    <span className="truncate">{picked.name}</span>
                                    <span className="text-[10px] text-slate-500 shrink-0">
                                      {picked.employeeId || picked.station} · {picked.station}
                                    </span>
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                      )}

                      {currentUser?.isAdmin && !adminSelectedCrew ? (
                        <div className="py-5 text-center text-[11.5px] font-semibold text-slate-500">
                          🔍 Search and select a Crew Member by Name or Crew ID above to view their details.
                        </div>
                      ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'name', label: 'Name', fallback: currentUser?.name || 'LOCO Crew', placeholder: 'Full Name' },
                          { key: 'crewId', label: 'Crew ID', fallback: currentUser?.employeeId || 'BSP-LP-001', placeholder: 'e.g. BSP1042' },
                          { key: 'hrmsId', label: 'HRMS ID', fallback: '—', placeholder: 'e.g. ABCDEF' },
                          { key: 'phone', label: 'Phone Number', fallback: currentUser?.phone || '—', placeholder: '10-digit Mobile' },
                          { key: 'familyEmergencyPhone', label: 'Family Emergency Contact', fallback: '—', placeholder: 'Emergency Mobile No.' },
                          { key: 'fatherName', label: "Father's Name", fallback: '—', placeholder: "Father's Name" },
                          { key: 'crewType', label: 'Crew Type', fallback: currentUser?.role || 'Loco Pilot', placeholder: 'LP / ALP / CLI' },
                          { key: 'designation', label: 'Designation', fallback: currentUser?.role || 'Loco Pilot', placeholder: 'e.g. Sr. LP Goods' },
                          { key: 'hq', label: 'HQ', fallback: currentUser?.lobby || 'Bilaspur (BSP)', placeholder: 'Headquarters' },
                          { key: 'dob', label: 'DOB', fallback: '—', isDate: true },
                          { key: 'maritalStatus', label: 'Marital Status', fallback: 'Married', options: ['Married', 'Unmarried'] },
                          { key: 'traction', label: 'Traction', fallback: 'Electric', options: ['Electric', 'Diesel', 'Electric / Diesel'] },
                          { key: 'uid', label: 'UID', fallback: '—', placeholder: 'Enter UID' },
                          { key: 'gradePay', label: 'Grade Pay', fallback: '—', placeholder: 'e.g. 4200' },
                          { key: 'bloodGroup', label: 'Blood Group', fallback: 'O+', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] },
                          { key: 'cliName', label: 'CLI Name', fallback: '—', placeholder: 'CLI Full Name' },
                          { key: 'appointmentDate', label: 'Appointment Date', fallback: '—', isDate: true },
                          { key: 'lastPromotion', label: 'Last Promotion', fallback: '—', isDate: true },
                          { key: 'address', label: 'Address', fallback: '—', placeholder: 'Full Residential Address', full: true },
                          { key: 'pmeDate', label: 'PME Done', fallback: '—', isDate: true },
                          { key: 'pmeDue', label: 'PME Due', fallback: '—', isDate: true },
                          { key: 'retDate', label: 'RET Done', fallback: '—', isDate: true },
                          { key: 'retDue', label: 'RET Due', fallback: '—', isDate: true },
                          { key: 'asigDate', label: 'ASIG Done', fallback: '—', isDate: true },
                          { key: 'asigDue', label: 'ASIG Due', fallback: '—', isDate: true },
                          { key: 'kavachDate', label: 'Kavach Done', fallback: '—', isDate: true },
                          { key: 'kavachDue', label: 'Kavach Due', fallback: '—', isDate: true },
                        ].map((f) => (
                          <div key={f.key} className={`p-2.5 rounded-xl bg-[#F7F9FC] border border-slate-200/80 ${f.full ? 'col-span-2' : ''}`}>
                            <p className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wide">{f.label}</p>
                            {editingCrewDash ? (
                              f.options ? (
                                <select
                                  value={crewDashProfile[f.key] || f.fallback}
                                  onChange={(e) =>
                                    setCrewDashProfile((prev) => ({ ...prev, [f.key]: e.target.value }))
                                  }
                                  className="mt-1 w-full px-2 py-1 text-[11.5px] font-bold text-[#0E2347] bg-white rounded-lg border border-slate-300 focus:outline-none focus:border-[#0E2347]"
                                >
                                  {f.options.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={f.isDate ? 'date' : 'text'}
                                  value={crewDashProfile[f.key] ?? ''}
                                  onChange={(e) =>
                                    setCrewDashProfile((prev) => ({ ...prev, [f.key]: e.target.value }))
                                  }
                                  placeholder={f.placeholder || ''}
                                  className="mt-1 w-full px-2 py-1 text-[11.5px] font-bold text-[#0E2347] bg-white rounded-lg border border-slate-300 focus:outline-none focus:border-[#0E2347]"
                                />
                              )
                            ) : (
                              <p className="text-[12px] font-extrabold text-[#0E2347] mt-0.5 truncate">
                                {crewDashProfile[f.key] || f.fallback}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      )}
                    </div>
                  )}

                  {documents.filter((d) => d.category === docCategory).length === 0 ? (
                    <div className="bg-white rounded-2xl p-6 border border-dashed border-slate-300 text-center space-y-2.5">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3F6FB] flex items-center justify-center text-[#1A3F7A]">
                        <FolderOpen className="w-6 h-6" />
                      </div>
                      <p className="text-[13px] font-extrabold text-[#0E2347]">
                        No files in &ldquo;{docCategory}&rdquo; yet
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {currentUser?.isAdmin
                          ? 'Tap below to upload PDF, Photo, Video or Portal Link directly into this folder.'
                          : 'Admin has not uploaded any PDF or media to this folder yet.'}
                      </p>
                      {currentUser?.isAdmin && (
                        <button
                          onClick={() => onOpenUploadModal(docCategory)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E2347] text-[#F3D27A] text-xs font-extrabold shadow-sm"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload PDF / Photo / Video
                        </button>
                      )}
                    </div>
                  ) : (
                    documents
                      .filter((d) => d.category === docCategory)
                      .map((d) => (
                        <button
                          key={d.id}
                          onClick={() => onPreviewDoc(d)}
                          className="w-full text-left bg-white rounded-2xl p-3 border border-slate-200/75 shadow-sm flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-xl text-[10px] font-extrabold text-white flex items-center justify-center shrink-0 ${
                                d.type === 'DRV'
                                  ? 'bg-emerald-600'
                                  : d.type === 'PDF'
                                  ? 'bg-red-600'
                                  : d.type === 'VID'
                                  ? 'bg-purple-600'
                                  : d.type === 'IMG'
                                  ? 'bg-sky-500'
                                  : 'bg-[#1A3F7A]'
                              }`}
                            >
                              {d.type}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-bold text-[#0E2347] truncate">{d.fileName}</p>
                              <p className="text-[10.5px] text-slate-500 truncate">
                                {d.size} · {d.uploader} · {d.date}
                              </p>
                            </div>
                          </div>
                          <Download className="w-4 h-4 text-[#1A3F7A] shrink-0" />
                        </button>
                      ))
                  )}
                </div>
              ) : (
              <>
              {/* Clean 4-Tab Sequence-Wise Vault: Rulebooks | Loco | Utility | CBC */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-extrabold text-[#0E2347]">SECR Crew Library</p>
                    <p className="text-[10px] text-slate-500">Tap any folder to open PDFs, Photos &amp; Videos</p>
                  </div>
                  {currentUser?.isAdmin && (
                    <button
                      onClick={() => onOpenUploadModal('G&SR')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold shrink-0"
                    >
                      <Upload className="w-3 h-3" /> Upload (Admin)
                    </button>
                  )}
                </div>

                {/* 4 Top Section Tabs (Horizontally Scrollable & Larger Font) */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-100 p-1.5 rounded-xl">
                  {['Rulebooks', 'Loco', 'Utility', 'CBC'].map((grp) => (
                    <button
                      key={grp}
                      onClick={() => {
                        setVaultGroup(grp);
                        setDocCategory('All');
                      }}
                      className={`px-4 py-2.5 rounded-xl text-[13.5px] font-extrabold whitespace-nowrap shrink-0 transition ${
                        vaultGroup === grp
                          ? 'bg-[#0E2347] text-[#F3D27A] shadow-sm'
                          : 'text-slate-600 hover:text-[#0E2347]'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>

                {/* Sequence-Wise Numbered Section Folders (No NCR / Jhansi) */}
                {vaultGroup === 'Rulebooks' && (
                  <div className="space-y-2">
                    {[
                      'G&SR',
                      'Accident Manual',
                      'BWM',
                      'WTT',
                      'Traffic Rules',
                      'Circulars',
                      "Wagon's Speed",
                      'Load Table',
                      'Gradient Book',
                      'Traction Distribution',
                      'Carriage & Wagon',
                    ].map((cat, idx) => {
                      const count = documents.filter((d) => d.category === cat).length;
                      return (
                        <button
                          key={cat}
                          onClick={() => openFolder(cat)}
                          className="w-full px-3.5 py-3 rounded-xl text-[14px] font-extrabold text-left border transition bg-[#F7F9FC] text-[#0E2347] border-slate-200/80 hover:border-[#D4A13B] flex items-center justify-between gap-2"
                        >
                          <span className="truncate flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{cat}</span>
                          </span>
                          {count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E2347] text-[#F3D27A] text-[10px] font-extrabold shrink-0">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultGroup === 'Loco' && (
                  <div className="space-y-2">
                    {[
                      'Conventional Locomotive',
                      'Three Phase Locomotive',
                      'WAG12 Locomotive',
                      'MEMU',
                      'Vande Bharat',
                      'Diesel Locomotive',
                    ].map((cat, idx) => {
                      const count = documents.filter((d) => d.category === cat).length;
                      return (
                        <button
                          key={cat}
                          onClick={() => openFolder(cat)}
                          className="w-full px-3.5 py-3 rounded-xl text-[14px] font-extrabold text-left border transition bg-[#EFF5FF] text-[#0E2347] border-blue-200/80 hover:border-[#0E2347] flex items-center justify-between gap-2"
                        >
                          <span className="truncate flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{cat}</span>
                          </span>
                          {count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E2347] text-[#F3D27A] text-[10px] font-extrabold shrink-0">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultGroup === 'Utility' && (
                  <div className="space-y-2">
                    {[
                      'Kavach',
                      'DPWCS',
                      'LR Videos',
                      'Contacts',
                      'Videos',
                      'Signal Chart',
                      'Learning Portal',
                      'Link Portal',
                      'Others',
                    ].map((cat, idx) => {
                      const count = documents.filter((d) => d.category === cat).length;
                      return (
                        <button
                          key={cat}
                          onClick={() => {
                            if (cat === 'Contacts') {
                              setTab('directory');
                            } else {
                              openFolder(cat);
                            }
                          }}
                          className="w-full px-3.5 py-3 rounded-xl text-[14px] font-extrabold text-left border transition bg-[#FDF9EE] text-[#0E2347] border-[#D4A13B]/35 hover:border-[#D4A13B] flex items-center justify-between gap-2"
                        >
                          <span className="truncate flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{cat}</span>
                          </span>
                          {count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E2347] text-[#F3D27A] text-[10px] font-extrabold shrink-0">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultGroup === 'CBC' && (
                  <div className="space-y-2">
                    {['Crew Dashboard', 'CLI Dashboard'].map((cat, idx) => {
                      const count = documents.filter((d) => d.category === cat).length;
                      return (
                        <button
                          key={cat}
                          onClick={() => openFolder(cat)}
                          className="w-full px-3.5 py-3 rounded-xl text-[14px] font-extrabold text-left border transition bg-[#F5F3FF] text-[#0E2347] border-indigo-200 hover:border-[#0E2347] flex items-center justify-between gap-2"
                        >
                          <span className="truncate flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0E2347] text-[#F3D27A] text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span>{cat}</span>
                          </span>
                          {count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E2347] text-[#F3D27A] text-[10px] font-extrabold shrink-0">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              </>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 5: PROFILE & HELPLINES ================= */}
        {tab === 'profile' && (
          <div>
            <div className="mobile-wave-header text-white px-4 pt-4 pb-7 relative">
              <div className="flex items-center gap-3">
                <OfficerAvatar name={currentUser?.name || 'Rajeshwar Patel'} variant="officer-male-1" size={62} ring />
                <div>
                  <h2 className="text-lg font-extrabold">{currentUser?.name || 'Rajeshwar Patel'}</h2>
                  <p className="text-xs text-blue-200">
                    {currentUser?.role || 'Loco Pilot'} · {currentUser?.lobby || 'Bilaspur Lobby (BSP)'}
                  </p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#F3D27A] text-[#0E2347] text-[10px] font-extrabold">
                    <Check className="w-3 h-3 stroke-[3]" />{' '}
                    {currentUser?.isAdmin
                      ? 'System Admin · Full Control'
                      : `Approved Crew · ID ${currentUser?.employeeId || 'LP-10821'}`}
                  </span>
                </div>
              </div>
              <svg viewBox="0 0 390 20" className="w-full absolute bottom-0 left-0 right-0" preserveAspectRatio="none">
                <path d="M0,14 Q230,22 390,2 L390,20 L0,20 Z" fill="#D4A13B" />
                <path d="M0,17 Q235,24 390,8 L390,20 L0,20 Z" fill="#F3F6FB" />
              </svg>
            </div>

            <div className="px-3.5 pt-2 space-y-3">
              {onSwitchToAdmin && (
                <button
                  onClick={onSwitchToAdmin}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4A13B] to-[#F3D27A] text-[#0E2347] text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm"
                >
                  <ShieldCheck className="w-4 h-4" /> Open Admin Control Center (Approve Crew &amp; Upload)
                </button>
              )}
              {/* Driver Live GPS Control Card */}
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-card space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-[#D4A13B]" />
                    <span className="text-xs font-extrabold text-[#0E2347]">{t('shareLiveLoc')}</span>
                  </div>
                  <button
                    onClick={toggleDriverGps}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold transition ${
                      driverGpsEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {driverGpsEnabled ? t('liveGpsOn') : t('liveGpsOff')}
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-500">
                  Syncs live coordinates to Admin Control Center during On-Duty shift (08:00 – 16:00).
                </p>
                <button
                  onClick={captureRealGps}
                  className="w-full py-2 rounded-xl bg-[#0E2347] text-[#F3D27A] text-[11px] font-bold flex items-center justify-center gap-1.5 hover:bg-[#17366B]"
                >
                  <MapPin className="w-3.5 h-3.5" /> {t('useRealGps')}
                </button>
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-card space-y-2">
                <h3 className="text-xs font-extrabold text-[#0E2347] uppercase tracking-wider">{t('emergencyHelplines')}</h3>
                <div className="flex flex-col divide-y divide-slate-100">
                  {HELPLINES.map((h) => (
                    <a
                      key={h.number}
                      href={`tel:${h.number}`}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0E2347] truncate">{h.name}</p>
                        <p className="text-[10.5px] text-slate-500 truncate">{h.desc}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#0E2347] text-[#F3D27A] text-xs font-extrabold shrink-0">
                        {h.number}
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              <button
                onClick={isFirebaseConfigured && currentUser ? firebaseLogout : onOpenAuth}
                className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0E2347] flex items-center justify-center gap-2 hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                {isFirebaseConfigured && currentUser
                  ? 'Sign Out of LOCO Account'
                  : 'Preview Login / Staff Registration'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RAILWAY & LOCO PILOT 4-OPTION QUIZ MODAL */}
      {showRosterModal && (
        <div
          className="fixed inset-0 z-40 bg-[#091833]/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2"
          onClick={() => setShowRosterModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-4 space-y-3 max-h-[85vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="font-extrabold text-sm text-[#0E2347]">🚆 Loco Pilot &amp; Railway Quiz</h3>
                <p className="text-[10.5px] text-slate-500">Running Staff G&amp;SR &amp; Technical MCQ</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#0E2347] text-[#F3D27A] text-[10.5px] font-extrabold">
                  Score: {quizScore}/{LOCO_QUIZ_QUESTIONS.length}
                </span>
                <button
                  onClick={() => setShowRosterModal(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>

            {quizFinished ? (
              <div className="text-center py-5 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#FDF4DF] text-[#C8922A] flex items-center justify-center text-2xl font-extrabold">
                  🏆
                </div>
                <h4 className="text-base font-extrabold text-[#0E2347]">
                  Quiz Completed! ({quizScore} / {LOCO_QUIZ_QUESTIONS.length})
                </h4>
                <p className="text-xs text-slate-600">
                  {quizScore >= 8
                    ? 'Excellent Railway & G&SR knowledge!'
                    : quizScore >= 5
                    ? 'Good attempt! Keep revising G&SR & Loco manuals.'
                    : 'Keep practicing — check Rulebooks & Loco Manuals.'}
                </p>
                <button
                  onClick={() => {
                    setQuizIndex(0);
                    setQuizSelected(null);
                    setQuizScore(0);
                    setQuizFinished(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4A13B] to-[#F3D27A] text-[#0E2347] font-extrabold text-xs shadow-sm"
                >
                  Play Again
                </button>
              </div>
            ) : (
              (() => {
                const curQ = LOCO_QUIZ_QUESTIONS[quizIndex];
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span>Question {quizIndex + 1} of {LOCO_QUIZ_QUESTIONS.length}</span>
                    </div>
                    <p className="text-[13px] font-extrabold text-[#0E2347] leading-snug">
                      {curQ.q}
                    </p>
                    <div className="space-y-2">
                      {curQ.options.map((opt, idx) => {
                        const isPicked = quizSelected === idx;
                        const isCorrect = idx === curQ.ans;
                        let style = 'bg-[#F5F8FC] border-slate-200 text-[#0E2347] hover:border-[#D4A13B]';
                        if (quizSelected !== null) {
                          if (isCorrect) style = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-extrabold';
                          else if (isPicked) style = 'bg-red-50 border-red-500 text-red-800';
                        }
                        return (
                          <button
                            key={opt}
                            disabled={quizSelected !== null}
                            onClick={() => {
                              setQuizSelected(idx);
                              if (idx === curQ.ans) setQuizScore((s) => s + 1);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold transition flex items-center gap-2 ${style}`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white border border-slate-300 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                              {['A', 'B', 'C', 'D'][idx]}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizSelected !== null && (
                      <div className="p-2.5 rounded-xl bg-[#FDF9EE] border border-[#D4A13B]/40 text-[11px] text-[#0E2347]">
                        <strong>Note:</strong> {curQ.exp}
                      </div>
                    )}

                    {quizSelected !== null && (
                      <button
                        onClick={() => {
                          if (quizIndex + 1 < LOCO_QUIZ_QUESTIONS.length) {
                            setQuizIndex((i) => i + 1);
                            setQuizSelected(null);
                          } else {
                            setQuizFinished(true);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#0E2347] text-[#F3D27A] font-extrabold text-xs"
                      >
                        {quizIndex + 1 < LOCO_QUIZ_QUESTIONS.length ? 'Next Question →' : 'View Final Score'}
                      </button>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* BOTTOM NAVIGATION BAR (EXACT 5 TABS — Always pinned & clearly above Android system nav bar) */}
      <nav
        className={`${
          framed ? 'absolute' : 'fixed'
        } bottom-0 left-0 right-0 bg-white border-t border-slate-200/90 px-2 pt-2 pb-[max(18px,env(safe-area-inset-bottom))] grid grid-cols-5 z-30 shadow-[0_-4px_16px_rgba(14,35,71,0.08)]`}
      >
        {[
          { id: 'dashboard', label: t('dashboard'), icon: Home },
          { id: 'directory', label: t('directory'), icon: Users },
          { id: 'notices', label: t('notices'), icon: Megaphone },
          { id: 'documents', label: t('documents'), icon: FolderOpen },
          { id: 'profile', label: t('profile'), icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition relative ${
                active ? 'text-[#0E2347]' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className={`w-[19px] h-[19px] ${active ? 'text-[#D4A13B] stroke-[2.4]' : ''}`} />
              <span className={`text-[10px] mt-0.5 ${active ? 'font-extrabold text-[#0E2347]' : 'font-semibold'}`}>
                {item.label}
              </span>
              {active && <span className="w-7 h-[3px] rounded-full bg-[#D4A13B] mt-0.5" />}
            </button>
          );
        })}
      </nav>
    </div>
  );

  if (!framed) {
    return <div className="h-[100dvh] w-full bg-[#F3F6FB]">{appScreen}</div>;
  }

  return (
    <div className="w-[378px] h-[770px] rounded-[44px] bg-[#141A26] p-[11px] shadow-phone border-[3px] border-[#2C374B] relative shrink-0">
      <div className="w-full h-full rounded-[34px] overflow-hidden bg-[#F3F6FB]">{appScreen}</div>
    </div>
  );
}

function StatCell({ icon: Icon, iconColor, num, label, onClick }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center justify-center px-1 hover:bg-slate-50 transition rounded-lg">
      <Icon className={`w-4 h-4 ${iconColor} mb-0.5`} />
      <span className="text-[15px] font-extrabold text-[#0E2347] leading-tight">{num}</span>
      <span className="text-[9px] font-semibold text-slate-500 text-center leading-tight mt-0.5">{label}</span>
    </button>
  );
}

function QuickTile({ icon: Icon, label, tone, onClick }) {
  const iconColor =
    tone === 'navy' ? 'text-[#163366]' : tone === 'amber' ? 'text-amber-600' : 'text-[#D4A13B]';
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-xl py-2.5 px-2 border border-slate-200/75 shadow-sm hover:border-[#D4A13B] hover:shadow-md active:scale-95 transition flex items-center gap-1.5 text-left"
    >
      <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
      <span className="text-[10.5px] font-extrabold text-[#0E2347] leading-tight">{label}</span>
    </button>
  );
}
