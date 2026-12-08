import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Pill,
  Calendar,
  CheckCircle2,
  Loader2,
  Settings,
  X,
  Plus,
  Trash2,
  ArrowLeft,
  Activity,
  Target,
  Clock,
  Flame,
  Timer,
  Weight,
  TrendingUp,
  TrendingDown,
  History,
  Minus,
  Save,
  GripVertical,
  Repeat,
  StopCircle,
  Pencil,
  Star,
  CalendarDays,
  ExternalLink,
  Package,
  Search,
  ChevronDown,
  Link2,
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const firebaseConfig = {
  apiKey: 'AIzaSyA6uB6guqyv1DZI51AzmQ3plXdOFEkHRm0',
  authDomain: 'ertic-workout.firebaseapp.com',
  projectId: 'ertic-workout',
  storageBucket: 'ertic-workout.firebasestorage.app',
  messagingSenderId: '555462032713',
  appId: '1:555462032713:web:20160aa28994dfa443ae98',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const firestoreAppId = 'fitness-tracker-app-v3';

// ====== 在這裡設定你的密碼 ======
const APP_PASSWORD = '000'; // 改成你自己的密碼
const FIXED_USER_ID = 'eric'; // 固定的使用者 ID，資料都存在這個路徑下
const SHOW_FITNESS_LOGIN = false; // 是否在首頁顯示 Fitness Tracker 登入入口（改成 true 就會重新出現）
const SITE_FOOTER = 'eric.website@Co., Ltd.';
const REVEAL_PASSWORD = '1021'; // 點底部文字後輸入此密碼，就會顯示 Fitness Tracker 登入入口
// ================================

// 內建常用補給品字典
const SUPPLEMENT_DICTIONARY = [
  '肌酸5克',
  '肌酸10克',
  '魚油2顆',
  '魚油3顆',
  '綜合維他命',
  'B群',
  '益生菌',
  '乳清蛋白1匙',
  '乳清蛋白2匙',
  'ZMA鋅錠',
  'D3+K2',
  '氮泵',
  'Allmax咖啡因錠',
  '瑪卡',
  '精氨酸',
  'BCAA',
  'EAA',
  '穀氨醯胺',
];

const DEFAULT_SETTINGS = {
  parts: ['胸', '背', '腿', '肩', '手', '核心', '有氧', '休息'],
  restTimer: 60,
  targetWeight: 70,
  supplementPeriods: [
    '起床',
    '早餐',
    '午餐',
    '晚餐',
    '練前',
    '練中',
    '練後',
    '睡前',
    '隨時',
  ],
  supplements: {
    起床: ['綜合維他命', 'B群', '益生菌'],
    練前: ['肌酸5克', '氮泵'],
    練後: ['乳清蛋白1匙'],
    睡前: ['魚油2顆', 'ZMA鋅錠'],
  },
  supplementDictionary: [
    '肌酸5克',
    '肌酸10克',
    '魚油2顆',
    '魚油3顆',
    '綜合維他命',
    'B群',
    '益生菌',
    '乳清蛋白1匙',
    '乳清蛋白2匙',
    'ZMA鋅錠',
    'D3+K2',
    '氮泵',
    'Allmax咖啡因錠',
    '瑪卡',
    '精氨酸',
    'BCAA',
    'EAA',
    '穀氨醯胺',
  ],
  exercises: {
    胸: ['槓鈴平胸臥推', '啞鈴上胸臥推', '機械飛鳥', '伏地挺身'],
    背: ['滑輪下拉', '槓鈴划船', '引體向上', '單臂啞鈴划船'],
    腿: ['槓鈴深蹲', '羅馬尼亞硬舉', '腿推舉', '分腿蹲'],
    肩: ['啞鈴肩推', '側平舉', '滑輪面拉'],
    手: ['二頭彎舉', '三頭下壓'],
    核心: ['仰臥起坐', '棒式', '俄羅斯轉體'],
    有氧: ['跑步機', '飛輪', '橢圓機'],
    休息: [],
  },
  cycles: [], // 週期性計畫
};

export default function FitnessApp() {
  const [user, setUser] = useState(null); // Firebase 匿名用戶（背景）
  const [unlocked, setUnlocked] = useState(false); // 本地密碼是否已解鎖
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('main');

  // 密碼鎖相關
  const [inputPassword, setInputPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // 各設定區塊的編輯模式
  const [editSection, setEditSection] = useState({});
  const toggleEdit = (key) =>
    setEditSection((prev) => ({ ...prev, [key]: !prev[key] }));

  // 前台編輯模式
  const [mainEditMode, setMainEditMode] = useState(false);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [allLogs, setAllLogs] = useState({});
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  const [trainingParts, setTrainingParts] = useState([]);
  const [dailyExercises, setDailyExercises] = useState([]);
  const [supplements, setSupplements] = useState({});
  const [dailyWeight, setDailyWeight] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isTimerAlarm, setIsTimerAlarm] = useState(false);

  const [newPart, setNewPart] = useState('');
  const [settingActivePart, setSettingActivePart] = useState('胸');
  const [newExercise, setNewExercise] = useState('');

  const [newPeriod, setNewPeriod] = useState('');
  const [settingActivePeriod, setSettingActivePeriod] = useState('起床');
  const [newSupp, setNewSupp] = useState('');
  const [newDictSupp, setNewDictSupp] = useState('');

  const [analysisPart, setAnalysisPart] = useState('胸');
  const [draggedPeriod, setDraggedPeriod] = useState(null);
  const [journalExpanded, setJournalExpanded] = useState(false); // 訓練日誌是否展開 7 日前紀錄
  const [journalDetail, setJournalDetail] = useState(null); // { date, part } 訓練日誌明細彈窗

  function getTodayString() {
    const today = new Date();
    const offset = today.getTimezoneOffset() * 60000;
    return new Date(today.getTime() - offset).toISOString().split('T')[0];
  }

  function changeDate(days) {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const offset = current.getTimezoneOffset() * 60000;
    setSelectedDate(
      new Date(current.getTime() - offset).toISOString().split('T')[0]
    );
    setSaveSuccess(false);
    setIsDirty(false);
  }

  const playBeep = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 400);
    } catch (e) {
      console.error('Audio beep failed', e);
    }
  };

  const startTimer = () => {
    setTimeLeft(settings.restTimer || 60);
    setIsTimerRunning(true);
  };

  const stopTimer = () => {
    setIsTimerRunning(false);
    setIsTimerAlarm(false);
    setTimeLeft(0);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const activeCyclesInfo = useMemo(() => {
    if (!settings.cycles || settings.cycles.length === 0) return [];

    return settings.cycles.map((cycle) => {
      const start = new Date(cycle.startDate);
      const target = new Date(selectedDate);
      const diffDays = Math.floor(
        (target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays < 0) {
        return { ...cycle, status: '尚未開始', currentPhase: null };
      }

      let daysAccumulated = 0;
      for (let i = 0; i < cycle.phases.length; i++) {
        const phase = cycle.phases[i];
        if (diffDays < daysAccumulated + phase.days) {
          return {
            ...cycle,
            status: '進行中',
            currentPhase: phase,
            dayInPhase: diffDays - daysAccumulated + 1,
            progressPercent: Math.round(
              ((diffDays - daysAccumulated + 1) / phase.days) * 100
            ),
          };
        }
        daysAccumulated += phase.days;
      }

      return { ...cycle, status: '已結束', currentPhase: null };
    });
  }, [settings.cycles, selectedDate]);

  const latestPartsVolume = useMemo(() => {
    const result = {};
    const sortedDates = Object.keys(allLogs).sort((a, b) => b.localeCompare(a));

    settings.parts.forEach((part) => {
      if (part === '休息') return;
      let found = false;

      if (trainingParts.includes(part)) {
        const currentVol = dailyExercises
          .filter((e) => e.part === part)
          .reduce(
            (sum, e) =>
              sum + Number(e.sets) * Number(e.weight) * Number(e.reps || 0),
            0
          );

        if (currentVol > 0) {
          result[part] = { date: selectedDate, volume: currentVol };
          found = true;
        }
      }

      if (!found) {
        for (const date of sortedDates) {
          const log = allLogs[date];
          if (log.trainingParts?.includes(part)) {
            const vol =
              log.exercises
                ?.filter((e) => e.part === part)
                .reduce(
                  (sum, e) =>
                    sum +
                    Number(e.sets) * Number(e.weight) * Number(e.reps || 0),
                  0
                ) || 0;
            if (vol > 0) {
              result[part] = { date, volume: vol };
              break;
            }
          }
        }
      }
    });
    return result;
  }, [allLogs, settings.parts, trainingParts, dailyExercises, selectedDate]);

  const previousExercisesRecords = useMemo(() => {
    const records = {};
    const sortedDates = Object.keys(allLogs)
      .filter((d) => d < selectedDate)
      .sort((a, b) => b.localeCompare(a));

    for (const date of sortedDates) {
      const log = allLogs[date];
      if (!log.exercises) continue;

      log.exercises.forEach((ex) => {
        const key = `${ex.part}_${ex.name}`;
        if (!records[key]) {
          records[key] = {
            date,
            sets: ex.sets,
            weight: ex.weight,
            reps: ex.reps || 0,
            rating: ex.rating || 0,
            volume: Number(ex.sets) * Number(ex.weight) * Number(ex.reps || 0),
          };
        }
      });
    }
    return records;
  }, [allLogs, selectedDate]);

  const weightAnalytics = useMemo(() => {
    const data = [];
    Object.keys(allLogs).forEach((date) => {
      if (allLogs[date].weight) {
        data.push({
          date: date.substring(5),
          fullDate: date,
          weight: Number(allLogs[date].weight),
        });
      }
    });

    data.sort((a, b) => a.fullDate.localeCompare(b.fullDate));
    if (data.length === 0)
      return { data: [], latest: 0, highest: 0, lowest: 0 };
    const weights = data.map((d) => d.weight);
    const latest = weights[weights.length - 1];
    const highest = Math.max(...weights);
    const lowest = Math.min(...weights);
    return { data, latest, highest, lowest };
  }, [allLogs]);

  const partAnalytics = useMemo(() => {
    const logsList = Object.values(allLogs).sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    let currentLog = null;
    let previousLog = null;

    for (const log of logsList) {
      if (
        log.trainingParts &&
        log.trainingParts.includes(analysisPart) &&
        log.exercises
      ) {
        if (!currentLog) {
          currentLog = log;
        } else if (!previousLog) {
          previousLog = log;
          break;
        }
      }
    }

    const calcVolume = (log, part) => {
      if (!log || !log.exercises) return 0;
      return log.exercises
        .filter((ex) => ex.part === part)
        .reduce(
          (sum, ex) =>
            sum + Number(ex.sets) * Number(ex.weight) * Number(ex.reps || 0),
          0
        );
    };

    const currentVolume = calcVolume(currentLog, analysisPart);
    const previousVolume = calcVolume(previousLog, analysisPart);

    let actualCurrentVolume = currentVolume;
    let actualCurrentDate = currentLog ? currentLog.date : '--';

    const todayLogTempVolume = dailyExercises
      .filter(
        (ex) => ex.part === analysisPart && trainingParts.includes(analysisPart)
      )
      .reduce(
        (sum, ex) =>
          sum + Number(ex.sets) * Number(ex.weight) * Number(ex.reps || 0),
        0
      );

    if (
      trainingParts.includes(analysisPart) &&
      todayLogTempVolume > 0 &&
      selectedDate >= (currentLog?.date || '')
    ) {
      actualCurrentVolume = todayLogTempVolume;
      actualCurrentDate = selectedDate;
      if (selectedDate !== currentLog?.date) {
        previousLog = currentLog;
      }
    }

    const actualPreviousVolume = calcVolume(previousLog, analysisPart);
    const actualPreviousDate = previousLog ? previousLog.date : '--';
    const diff = actualCurrentVolume - actualPreviousVolume;

    // 明細：每個動作的 組數 × 重量 × 次數
    const toDetails = (exercises) =>
      (exercises || [])
        .filter((ex) => ex.part === analysisPart)
        .map((ex) => ({
          id: ex.id,
          name: ex.name || '未命名動作',
          sets: Number(ex.sets) || 0,
          weight: Number(ex.weight) || 0,
          reps: Number(ex.reps) || 0,
          volume:
            (Number(ex.sets) || 0) *
            (Number(ex.weight) || 0) *
            (Number(ex.reps) || 0),
        }));
    const currentExercises =
      actualCurrentDate === selectedDate &&
      actualCurrentVolume === todayLogTempVolume &&
      trainingParts.includes(analysisPart) &&
      todayLogTempVolume > 0
        ? dailyExercises
        : currentLog?.exercises;

    return {
      current: {
        volume: actualCurrentVolume,
        date: actualCurrentDate,
        details: toDetails(currentExercises),
      },
      previous: {
        volume: actualPreviousVolume,
        date: actualPreviousDate,
        details: toDetails(previousLog?.exercises),
      },
      diff: Math.abs(diff),
      isIncrease: diff > 0,
      isDecrease: diff < 0,
    };
  }, [allLogs, analysisPart, dailyExercises, trainingParts, selectedDate]);

  // 防止手機縮放
  useEffect(() => {
    // 設定 viewport meta
    let meta = document.querySelector('meta[name="viewport"]');
    if (meta) {
      meta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no'
      );
    }

    // 阻止雙指縮放
    const preventZoom = (e) => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    };
    // 阻止雙擊縮放
    let lastTap = 0;
    const preventDoubleTap = (e) => {
      const now = Date.now();
      if (now - lastTap < 300) e.preventDefault();
      lastTap = now;
    };
    // 阻止 Ctrl+滾輪縮放（桌面）
    const preventWheelZoom = (e) => {
      if (e.ctrlKey) e.preventDefault();
    };

    document.addEventListener('touchstart', preventZoom, { passive: false });
    document.addEventListener('touchend', preventDoubleTap, { passive: false });
    document.addEventListener('wheel', preventWheelZoom, { passive: false });
    document.documentElement.style.touchAction = 'manipulation';
    document.body.style.touchAction = 'manipulation';
    document.body.style.webkitTextSizeAdjust = '100%';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.removeEventListener('touchstart', preventZoom);
      document.removeEventListener('touchend', preventDoubleTap);
      document.removeEventListener('wheel', preventWheelZoom);
    };
  }, []);

  // 背景匿名登入 Firebase（只為了 Firestore 讀寫權限）
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error('Auth error:', error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleUnlock = () => {
    if (inputPassword === APP_PASSWORD) {
      setUnlocked(true);
      setPasswordError('');
    } else {
      setPasswordError('密碼錯誤');
    }
  };

  // 品牌籌備（與 Fitness Tracker 分開的介面，不需要密碼）
  const [brandMode, setBrandMode] = useState(false);

  // 隱藏入口：點底部文字 → 輸入密碼 → 顯示 Fitness Tracker 登入
  const [showFitnessLogin, setShowFitnessLogin] = useState(SHOW_FITNESS_LOGIN);
  const [revealOpen, setRevealOpen] = useState(false);
  const [revealInput, setRevealInput] = useState('');
  const [revealError, setRevealError] = useState('');
  const handleReveal = () => {
    if (revealInput === REVEAL_PASSWORD) {
      setShowFitnessLogin(true);
      setRevealOpen(false);
      setRevealInput('');
      setRevealError('');
    } else {
      setRevealError('密碼錯誤');
    }
  };
  const handleEnterBrand = () => {
    setBrandMode(true);
    setPasswordError('');
  };

  const handleLock = () => {
    setUnlocked(false);
    setInputPassword('');
    setView('main');
  };

  useEffect(() => {
    if (!unlocked || !user || !db) return;
    const settingsRef = doc(
      db,
      'artifacts',
      firestoreAppId,
      'users',
      FIXED_USER_ID,
      'config',
      'settings'
    );
    const unsubscribe = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
        let data = docSnap.data();
        if (!data.parts) data.parts = DEFAULT_SETTINGS.parts;
        if (Array.isArray(data.supplements))
          data.supplements = { 未分類: data.supplements };
        if (!data.supplementPeriods) {
          data.supplementPeriods =
            Object.keys(data.supplements).length > 0
              ? Object.keys(data.supplements)
              : DEFAULT_SETTINGS.supplementPeriods;
        }
        if (!data.exercises) data.exercises = DEFAULT_SETTINGS.exercises;
        if (!data.supplementDictionary)
          data.supplementDictionary = SUPPLEMENT_DICTIONARY;
        if (!data.restTimer) data.restTimer = DEFAULT_SETTINGS.restTimer;
        if (data.targetWeight === undefined)
          data.targetWeight = DEFAULT_SETTINGS.targetWeight;
        if (!data.cycles) data.cycles = [];

        setSettings(data);
        if (!data.parts.includes(settingActivePart))
          setSettingActivePart(data.parts[0] || '');
        if (
          data.supplementPeriods &&
          !data.supplementPeriods.includes(settingActivePeriod)
        ) {
          setSettingActivePeriod(data.supplementPeriods[0] || '');
        }
        if (!data.parts.includes(analysisPart))
          setAnalysisPart(data.parts[0] || '');
      } else {
        setDoc(settingsRef, DEFAULT_SETTINGS);
      }
    });
    return () => unsubscribe();
  }, [unlocked, user]);

  useEffect(() => {
    if (!unlocked || !user || !db) return;
    setLoading(true);
    const logsRef = collection(
      db,
      'artifacts',
      firestoreAppId,
      'users',
      FIXED_USER_ID,
      'daily_logs'
    );
    const unsubscribe = onSnapshot(logsRef, (snapshot) => {
      const logsObj = {};
      snapshot.docs.forEach((doc) => {
        logsObj[doc.id] = doc.data();
      });
      setAllLogs(logsObj);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [unlocked, user]);

  useEffect(() => {
    if (allLogs[selectedDate]) {
      const log = allLogs[selectedDate];
      setTrainingParts(log.trainingParts || []);
      setDailyExercises(log.exercises || []);
      setSupplements(log.supplements || {});
      setDailyWeight(log.weight || '');
    } else {
      setTrainingParts([]);
      setDailyExercises([]);
      setSupplements({});
      setDailyWeight('');
    }
    setSaveSuccess(false);
    setIsDirty(false);
  }, [selectedDate, allLogs]);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (isTimerRunning && timeLeft === 0) {
      setIsTimerRunning(false);
      setIsTimerAlarm(true);
      playBeep();
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  useEffect(() => {
    if (!isDirty || !user || !db) return;
    const timer = setTimeout(() => {
      handleSaveLog(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [isDirty, trainingParts, dailyExercises, supplements, dailyWeight]);

  const toggleTrainingPart = (part) => {
    setTrainingParts((prev) => {
      if (prev.includes(part)) return prev.filter((p) => p !== part);
      return [...prev, part];
    });
    setIsDirty(true);
  };

  const addExercise = (part) => {
    const defaultName = settings.exercises[part]?.[0] || '';
    setDailyExercises((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        part,
        name: defaultName,
        sets: 0,
        weight: 0,
        reps: 0,
        rating: 0,
      },
    ]);
    setIsDirty(true);
  };

  const updateExercise = (id, field, value) => {
    setDailyExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex))
    );
    setIsDirty(true);
  };

  const removeExercise = (id) => {
    setDailyExercises((prev) => prev.filter((ex) => ex.id !== id));
    setIsDirty(true);
  };

  const toggleSupplement = (period, supp) => {
    const key = `${period}_${supp}`;
    setSupplements((prev) => ({ ...prev, [key]: !prev[key] }));
    setIsDirty(true);
  };

  const handleSaveLog = async (silent = false) => {
    if (!user || !db) return;
    if (!silent) setSaving(true);
    try {
      const filteredExercises = dailyExercises.filter((ex) =>
        trainingParts.includes(ex.part)
      );
      const logDocRef = doc(
        db,
        'artifacts',
        firestoreAppId,
        'users',
        FIXED_USER_ID,
        'daily_logs',
        selectedDate
      );
      await setDoc(logDocRef, {
        date: selectedDate,
        trainingParts,
        exercises: filteredExercises,
        supplements,
        weight: dailyWeight,
        updatedAt: new Date().toISOString(),
      });
      setDailyExercises(filteredExercises);
      setIsDirty(false);
      if (!silent) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (error) {
      console.error('Save error:', error);
      if (!silent) alert('訓練紀錄儲存失敗，請檢查網路連線。');
    } finally {
      if (!silent) setSaving(false);
    }
  };

  const saveSettingsToDB = async (newSettings) => {
    if (!user || !db) return;
    setSettings(newSettings); // 立即更新本地狀態，避免 race condition
    try {
      const settingsRef = doc(
        db,
        'artifacts',
        firestoreAppId,
        'users',
        FIXED_USER_ID,
        'config',
        'settings'
      );
      await setDoc(settingsRef, newSettings);
    } catch (error) {
      console.error('Settings save error:', error);
      alert('設定儲存失敗，請檢查網路連線或重新整理頁面。');
    }
  };

  const handleAddPart = () => {
    if (!newPart.trim() || settings.parts.includes(newPart.trim())) return;
    saveSettingsToDB({
      ...settings,
      parts: [...settings.parts, newPart.trim()],
    });
    setNewPart('');
  };

  const handleRemovePart = (part) => {
    const updatedParts = settings.parts.filter((p) => p !== part);
    saveSettingsToDB({ ...settings, parts: updatedParts });
    if (settingActivePart === part) setSettingActivePart(updatedParts[0] || '');
  };

  const handleAddExerciseToSettings = () => {
    if (!newExercise.trim() || !settingActivePart) return;
    const currentList = settings.exercises[settingActivePart] || [];
    if (currentList.includes(newExercise.trim())) return;
    saveSettingsToDB({
      ...settings,
      exercises: {
        ...settings.exercises,
        [settingActivePart]: [...currentList, newExercise.trim()],
      },
    });
    setNewExercise('');
  };

  const handleRemoveExerciseFromSettings = (part, exName) => {
    saveSettingsToDB({
      ...settings,
      exercises: {
        ...settings.exercises,
        [part]: settings.exercises[part].filter((e) => e !== exName),
      },
    });
  };

  const handleAddPeriod = () => {
    if (
      !newPeriod.trim() ||
      (settings.supplementPeriods || []).includes(newPeriod.trim())
    )
      return;
    saveSettingsToDB({
      ...settings,
      supplementPeriods: [
        ...(settings.supplementPeriods || []),
        newPeriod.trim(),
      ],
      supplements: { ...settings.supplements, [newPeriod.trim()]: [] },
    });
    setNewPeriod('');
  };

  const handleRemovePeriod = (period) => {
    const updatedPeriods = (settings.supplementPeriods || []).filter(
      (p) => p !== period
    );
    const updatedSupplements = { ...settings.supplements };
    delete updatedSupplements[period];
    saveSettingsToDB({
      ...settings,
      supplementPeriods: updatedPeriods,
      supplements: updatedSupplements,
    });
    if (settingActivePeriod === period)
      setSettingActivePeriod(updatedPeriods[0] || '');
  };

  const handleAddSupplement = () => {
    if (!newSupp) return;
    const currentSuppsInPeriod =
      settings.supplements[settingActivePeriod] || [];
    if (currentSuppsInPeriod.includes(newSupp)) return;
    saveSettingsToDB({
      ...settings,
      supplements: {
        ...settings.supplements,
        [settingActivePeriod]: [...currentSuppsInPeriod, newSupp],
      },
    });
  };

  const handleRemoveSupplement = (period, suppName) => {
    saveSettingsToDB({
      ...settings,
      supplements: {
        ...settings.supplements,
        [period]: settings.supplements[period].filter((s) => s !== suppName),
      },
    });
  };

  const handleDragStart = (e, period) => {
    setDraggedPeriod(period);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetPeriod) => {
    e.preventDefault();
    if (!draggedPeriod || draggedPeriod === targetPeriod) return;

    const periods = [...(settings.supplementPeriods || [])];
    const draggedIdx = periods.indexOf(draggedPeriod);
    const targetIdx = periods.indexOf(targetPeriod);

    periods.splice(draggedIdx, 1);
    periods.splice(targetIdx, 0, draggedPeriod);

    saveSettingsToDB({ ...settings, supplementPeriods: periods });
    setDraggedPeriod(null);
  };

  const addDefaultCreatineCycle = () => {
    const newCycle = {
      id: Date.now().toString(),
      name: '肌酸標準循環',
      startDate: getTodayString(),
      phases: [
        { name: '填充期', days: 7, dosage: '28克 / 分4次' },
        { name: '維持期', days: 45, dosage: '14克 / 天' },
        { name: '休息期', days: 30, dosage: '暫停使用' },
      ],
    };
    saveSettingsToDB({
      ...settings,
      cycles: [...(settings.cycles || []), newCycle],
    });
  };

  const removeCycle = (id) => {
    saveSettingsToDB({
      ...settings,
      cycles: settings.cycles.filter((c) => c.id !== id),
    });
  };

  const handleAddDictSupp = () => {
    if (!newDictSupp.trim()) return;
    const dict = settings.supplementDictionary || [];
    if (dict.includes(newDictSupp.trim())) return;
    saveSettingsToDB({
      ...settings,
      supplementDictionary: [...dict, newDictSupp.trim()],
    });
    setNewDictSupp('');
  };

  const handleRemoveDictSupp = (supp) => {
    const dict = (settings.supplementDictionary || []).filter(
      (s) => s !== supp
    );
    saveSettingsToDB({ ...settings, supplementDictionary: dict });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (brandMode) {
    return (
      <BrandPrepApp
        user={user}
        onExit={() => {
          setBrandMode(false);
          setInputPassword('');
        }}
      />
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-sm space-y-6">
            {showFitnessLogin && (
              <>
                <div className="text-center space-y-2">
                  <div className="text-5xl">🏋️</div>
                  <h1 className="text-2xl font-bold text-emerald-400">
                    Fitness Tracker
                  </h1>
                  <p className="text-zinc-500 text-sm">請輸入密碼進入</p>
                </div>

                <div className="space-y-3">
                  <input
                    type="password"
                    value={inputPassword}
                    onChange={(e) => {
                      setInputPassword(e.target.value);
                      setPasswordError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                    placeholder="密碼"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-base text-center tracking-widest focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                {passwordError && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm text-center">
                    {passwordError}
                  </div>
                )}

                <button
                  onClick={handleUnlock}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold text-sm transition-colors"
                >
                  解鎖
                </button>

                <div className="flex items-center gap-3 text-zinc-700 text-xs">
                  <div className="flex-1 h-px bg-zinc-800"></div>或
                  <div className="flex-1 h-px bg-zinc-800"></div>
                </div>
              </>
            )}

            <button
              onClick={handleEnterBrand}
              className="w-full flex items-center justify-center gap-2 bg-zinc-900 border border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/10 text-amber-400 py-3 rounded-xl font-bold text-sm transition-colors"
            >
              <Package size={16} /> 品牌籌備清單
            </button>
          </div>
        </div>
        <footer className="py-4 flex flex-col items-center gap-2">
          {revealOpen && !showFitnessLogin && (
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={revealInput}
                onChange={(e) => {
                  setRevealInput(e.target.value);
                  setRevealError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleReveal();
                  if (e.key === 'Escape') setRevealOpen(false);
                }}
                placeholder="密碼"
                className={`w-28 bg-zinc-900 border rounded-lg px-3 py-1.5 text-base text-center tracking-widest focus:outline-none transition-colors ${
                  revealError
                    ? 'border-red-500/60'
                    : 'border-zinc-700 focus:border-zinc-500'
                }`}
              />
              <button
                onClick={handleReveal}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors"
              >
                確定
              </button>
            </div>
          )}
          <button
            onClick={() => {
              if (!showFitnessLogin) {
                setRevealOpen((v) => !v);
                setRevealInput('');
                setRevealError('');
              }
            }}
            className="text-xs text-zinc-600 select-none"
          >
            {SITE_FOOTER}
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans pb-28 relative">
      {/* 計時器時間到遮罩 — 必須手動關閉 */}
      {/* 訓練日誌：部位明細彈窗 */}
      {journalDetail &&
        (() => {
          const { date, part } = journalDetail;
          const vol = (ex) =>
            (Number(ex.sets) || 0) *
            (Number(ex.weight) || 0) *
            (Number(ex.reps) || 0);
          const detailsOf = (d) =>
            (allLogs[d]?.exercises || []).filter((ex) => ex.part === part);
          const current = detailsOf(date);
          const prevDate = Object.keys(allLogs)
            .filter((d) => d < date && detailsOf(d).length > 0)
            .sort((a, b) => b.localeCompare(a))[0];
          const blocks = [
            { label: '本次訓練', d: date, list: current, accent: true },
            {
              label: '前一次訓練',
              d: prevDate,
              list: prevDate ? detailsOf(prevDate) : [],
              accent: false,
            },
          ];
          return (
            <div
              className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
              onClick={() => setJournalDetail(null)}
            >
              <div
                className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-zinc-900 border border-zinc-700 rounded-2xl p-5 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-lg font-bold text-zinc-100">
                      【{part}】訓練明細
                    </div>
                    <div className="text-xs text-zinc-500">{date}</div>
                  </div>
                  <button
                    onClick={() => setJournalDetail(null)}
                    className="p-2 rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="space-y-3">
                  {blocks.map(({ label, d, list, accent }) => {
                    const total = list.reduce((sum, ex) => sum + vol(ex), 0);
                    return (
                      <div
                        key={label}
                        className={`rounded-xl border p-3 ${
                          accent
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-zinc-800 bg-zinc-950'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-bold ${
                              accent ? 'text-emerald-400' : 'text-zinc-400'
                            }`}
                          >
                            {label}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            {d || '--'}
                          </span>
                        </div>
                        {list.length === 0 ? (
                          <div className="text-xs text-zinc-600 text-center py-2">
                            無紀錄
                          </div>
                        ) : (
                          <>
                            <div className="divide-y divide-zinc-800">
                              {list.map((ex, i) => (
                                <div
                                  key={ex.id || i}
                                  className="flex items-center justify-between gap-2 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm text-zinc-200 truncate">
                                      {ex.name || '未命名動作'}
                                    </div>
                                    <div className="text-[11px] text-zinc-500 font-mono">
                                      {Number(ex.sets) || 0} 組 ×{' '}
                                      {Number(ex.weight) || 0} kg ×{' '}
                                      {Number(ex.reps) || 0} 下
                                    </div>
                                  </div>
                                  <div
                                    className={`text-sm font-bold font-mono shrink-0 ${
                                      accent
                                        ? 'text-emerald-400'
                                        : 'text-zinc-300'
                                    }`}
                                  >
                                    {vol(ex).toLocaleString()}
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="flex items-center justify-between pt-2 mt-1 border-t border-zinc-700">
                              <span className="text-xs text-zinc-400">
                                合計
                              </span>
                              <span
                                className={`text-sm font-black font-mono ${
                                  accent ? 'text-emerald-400' : 'text-zinc-200'
                                }`}
                              >
                                {total.toLocaleString()} kg
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

      {isTimerAlarm && (
        <div className="fixed inset-0 z-[100] bg-zinc-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="text-zinc-400 font-bold mb-6 flex items-center gap-2 text-xl tracking-widest">
            <Timer className="animate-bounce text-red-500" size={28} />
            時間到！
          </div>
          <div className="text-9xl font-black font-mono tracking-tighter mb-16 text-red-400 animate-pulse drop-shadow-[0_0_40px_rgba(239,68,68,0.5)]">
            0:00
          </div>
          <button
            onClick={stopTimer}
            className="flex items-center gap-3 px-8 py-4 rounded-full font-bold text-lg transition-all active:scale-95 bg-emerald-500 text-white hover:bg-emerald-400 shadow-lg shadow-emerald-500/30"
          >
            <CheckCircle2 size={24} /> 確認，繼續訓練
          </button>
        </div>
      )}

      {/* Header */}
      <header className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-20 shadow-md">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex gap-2">
            {view === 'main' ? (
              <>
                <button
                  onClick={() => setView('trainingAnalytics')}
                  className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-emerald-400 transition-colors"
                >
                  <Activity size={24} />
                </button>
                <button
                  onClick={() => setView('weightAnalytics')}
                  className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-pink-400 transition-colors"
                >
                  <TrendingUp size={24} />
                </button>
              </>
            ) : (
              <button
                onClick={() => setView('main')}
                className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors"
              >
                <ArrowLeft size={24} />
              </button>
            )}
          </div>

          <h1 className="text-xl font-bold text-emerald-400 flex items-center gap-2">
            {view === 'settings' ? (
              <Settings size={22} />
            ) : view === 'weightAnalytics' ? (
              <TrendingUp size={22} className="text-pink-500" />
            ) : view === 'trainingAnalytics' ? (
              <Activity size={22} className="text-emerald-500" />
            ) : (
              <Flame size={22} className="text-orange-500" />
            )}
            {view === 'settings'
              ? '設定中心'
              : view === 'weightAnalytics'
              ? '體重分析'
              : view === 'trainingAnalytics'
              ? '訓練分析'
              : 'Fitness Tracker'}
          </h1>

          {view === 'main' ? (
            <button
              onClick={() => setView('settings')}
              className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors"
            >
              <Settings size={24} />
            </button>
          ) : (
            <div className="w-10"></div>
          )}
        </div>

        {view === 'main' && (
          <div className="max-w-md mx-auto px-4 pb-4">
            <div className="flex items-center justify-between bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <button
                onClick={() => changeDate(-1)}
                className="p-2 hover:bg-zinc-800 rounded-md transition-colors text-zinc-400"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2 font-medium">
                <Calendar size={18} className="text-emerald-500" />
                <span className="tracking-wide">
                  {selectedDate === getTodayString() ? '今天 ' : ''}
                  {selectedDate}
                </span>
              </div>
              <button
                onClick={() => changeDate(1)}
                className="p-2 hover:bg-zinc-800 rounded-md transition-colors disabled:opacity-30 text-zinc-400"
                disabled={selectedDate === getTodayString()}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto p-4 space-y-6">
        {view === 'main' ? (
          <>
            {/* 前台編輯模式開關 */}
            <div className="flex justify-end">
              <button
                onClick={() => setMainEditMode(!mainEditMode)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  mainEditMode
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700'
                }`}
              >
                <Pencil size={14} /> {mainEditMode ? '完成編輯' : '編輯'}
              </button>
            </div>

            {/* 週期追蹤卡片 */}
            {activeCyclesInfo.length > 0 && (
              <section className="space-y-3">
                {activeCyclesInfo.map((cycle) => (
                  <div
                    key={cycle.id}
                    className="bg-zinc-900 border border-blue-900/50 rounded-2xl p-4 shadow-sm relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 h-1 bg-zinc-800 w-full">
                      <div
                        className="h-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${cycle.progressPercent || 0}%` }}
                      ></div>
                    </div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-blue-400 flex items-center gap-2">
                          <Repeat size={16} /> {cycle.name}
                        </h3>
                        {cycle.status === '進行中' ? (
                          <div className="mt-2 space-y-1">
                            <div className="text-sm text-zinc-200">
                              當前階段:{' '}
                              <span className="font-bold text-white">
                                {cycle.currentPhase.name}
                              </span>
                              <span className="text-zinc-500 text-xs ml-2">
                                (第 {cycle.dayInPhase} 天 / 共{' '}
                                {cycle.currentPhase.days} 天)
                              </span>
                            </div>
                            <div className="text-xs font-bold text-blue-400 bg-blue-500/10 inline-block px-2 py-1 rounded-md mt-1">
                              今日建議用量: {cycle.currentPhase.dosage}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2 text-sm text-zinc-500">
                            {cycle.status}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* 訓練部位選擇 */}
            <section className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
              <h2 className="text-sm text-zinc-400 font-medium mb-3 flex items-center gap-2">
                <Dumbbell size={16} /> 選擇今日訓練部位
              </h2>
              <div className="flex flex-wrap gap-2">
                {settings.parts.map((part) => {
                  const isSelected = trainingParts.includes(part);
                  return (
                    <button
                      key={part}
                      onClick={() => mainEditMode && toggleTrainingPart(part)}
                      className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 border-2 ${
                        isSelected
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                          : `bg-zinc-950 border-zinc-700/50 text-zinc-400 ${
                              mainEditMode
                                ? 'hover:border-zinc-500'
                                : 'opacity-60'
                            }`
                      }`}
                    >
                      {part}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 訓練菜單 */}
            {trainingParts.length > 0 && (
              <section className="space-y-4">
                {trainingParts.map((part) => {
                  if (part === '休息') return null;
                  const exercisesForPart = dailyExercises.filter(
                    (ex) => ex.part === part
                  );
                  return (
                    <div
                      key={part}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-800/50">
                        <h3 className="font-bold text-emerald-400 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                          {part} 菜單
                        </h3>
                        {mainEditMode && (
                          <button
                            onClick={() => addExercise(part)}
                            className="flex items-center gap-1 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg text-zinc-200 transition-colors"
                          >
                            <Plus size={14} /> 新增動作
                          </button>
                        )}
                      </div>
                      {exercisesForPart.length === 0 ? (
                        <p className="text-zinc-500 text-sm text-center py-4 bg-zinc-950/30 rounded-xl border border-dashed border-zinc-800">
                          尚未新增動作
                        </p>
                      ) : (
                        <div className="space-y-3">
                          <div className="grid grid-cols-[1fr_3rem_3rem_3rem_2rem] gap-1.5 text-[10px] text-zinc-500 font-medium px-1 uppercase tracking-wider">
                            <div>動作名稱</div>
                            <div className="text-center">重量</div>
                            <div className="text-center">組數</div>
                            <div className="text-center">次數</div>
                            <div></div>
                          </div>
                          {exercisesForPart.map((ex) => {
                            const prevRecord =
                              previousExercisesRecords[`${part}_${ex.name}`];
                            const currentVolume =
                              Number(ex.sets || 0) *
                              Number(ex.weight || 0) *
                              Number(ex.reps || 0);
                            let progressStatus = null,
                              diff = 0;
                            if (prevRecord && currentVolume > 0) {
                              diff = currentVolume - prevRecord.volume;
                              if (diff > 0) progressStatus = 'up';
                              else if (diff < 0) progressStatus = 'down';
                              else progressStatus = 'same';
                            }
                            return (
                              <div
                                key={ex.id}
                                className="bg-zinc-950/50 p-2.5 rounded-xl border border-zinc-800/50 space-y-3"
                              >
                                <div className="grid grid-cols-[1fr_3rem_3rem_3rem_2rem] gap-1.5 items-center">
                                  {mainEditMode ? (
                                    <select
                                      value={ex.name}
                                      onChange={(e) =>
                                        updateExercise(
                                          ex.id,
                                          'name',
                                          e.target.value
                                        )
                                      }
                                      className="bg-zinc-800 text-sm text-zinc-200 rounded-lg p-2 border border-zinc-700 focus:outline-none focus:border-emerald-500"
                                    >
                                      <option value="" disabled>
                                        請選擇
                                      </option>
                                      {(settings.exercises[part] || []).map(
                                        (opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        )
                                      )}
                                    </select>
                                  ) : (
                                    <div className="text-sm text-zinc-200 rounded-lg p-2">
                                      {ex.name || '未選擇'}
                                    </div>
                                  )}
                                  <input
                                    type="number"
                                    min="0"
                                    value={ex.weight || ''}
                                    onChange={(e) =>
                                      updateExercise(
                                        ex.id,
                                        'weight',
                                        e.target.value
                                      )
                                    }
                                    disabled={!mainEditMode}
                                    className={`bg-zinc-800 text-sm text-center text-zinc-200 rounded-lg p-2 border border-zinc-700 w-full font-mono ${
                                      mainEditMode
                                        ? 'focus:outline-none focus:border-emerald-500'
                                        : 'opacity-70'
                                    }`}
                                    placeholder="0"
                                  />
                                  <input
                                    type="number"
                                    min="0"
                                    value={ex.sets || ''}
                                    onChange={(e) =>
                                      updateExercise(
                                        ex.id,
                                        'sets',
                                        e.target.value
                                      )
                                    }
                                    disabled={!mainEditMode}
                                    className={`bg-zinc-800 text-sm text-center text-zinc-200 rounded-lg p-2 border border-zinc-700 w-full font-mono ${
                                      mainEditMode
                                        ? 'focus:outline-none focus:border-emerald-500'
                                        : 'opacity-70'
                                    }`}
                                    placeholder="0"
                                  />
                                  <input
                                    type="number"
                                    min="0"
                                    value={ex.reps || ''}
                                    onChange={(e) =>
                                      updateExercise(
                                        ex.id,
                                        'reps',
                                        e.target.value
                                      )
                                    }
                                    disabled={!mainEditMode}
                                    className={`bg-zinc-800 text-sm text-center text-zinc-200 rounded-lg p-2 border border-zinc-700 w-full font-mono ${
                                      mainEditMode
                                        ? 'focus:outline-none focus:border-emerald-500'
                                        : 'opacity-70'
                                    }`}
                                    placeholder="0"
                                  />
                                  {mainEditMode ? (
                                    <button
                                      onClick={() => removeExercise(ex.id)}
                                      className="p-2 text-zinc-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors flex justify-center"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  ) : (
                                    <div></div>
                                  )}
                                </div>
                                {/* 感受度評分 */}
                                <div className="flex items-center justify-between px-1">
                                  <span className="text-[11px] text-zinc-500">
                                    感受度
                                  </span>
                                  <div className="flex gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        onClick={() =>
                                          mainEditMode &&
                                          (() => {
                                            updateExercise(
                                              ex.id,
                                              'rating',
                                              star === ex.rating ? 0 : star
                                            );
                                          })()
                                        }
                                        className={`p-0.5 transition-all ${
                                          mainEditMode ? 'active:scale-110' : ''
                                        }`}
                                      >
                                        <Star
                                          size={18}
                                          className={`${
                                            (ex.rating || 0) >= star
                                              ? 'fill-amber-400 text-amber-400'
                                              : 'text-zinc-700'
                                          } transition-colors`}
                                        />
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="bg-zinc-900/80 rounded-lg p-2 text-[11px] flex justify-between items-center border border-zinc-800/50">
                                  {prevRecord ? (
                                    <div className="flex items-center gap-1.5 text-zinc-400">
                                      <History
                                        size={12}
                                        className="text-zinc-500"
                                      />
                                      <span>
                                        上次 ({prevRecord.date.substring(5)}):{' '}
                                        {prevRecord.weight}kg x{' '}
                                        {prevRecord.sets}組 x{' '}
                                        {prevRecord.reps || 0}下
                                      </span>
                                      {prevRecord.rating > 0 && (
                                        <span className="flex items-center gap-0.5 text-amber-400/70">
                                          <Star
                                            size={10}
                                            className="fill-amber-400/70"
                                          />
                                          {prevRecord.rating}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5 text-zinc-600">
                                      <History size={12} />
                                      <span>無歷史紀錄</span>
                                    </div>
                                  )}
                                  {progressStatus === 'up' && (
                                    <div className="flex items-center gap-1 text-yellow-400 font-bold bg-yellow-400/10 px-2 py-0.5 rounded-full">
                                      <TrendingUp size={12} /> 進步 {diff}kg
                                    </div>
                                  )}
                                  {progressStatus === 'down' && (
                                    <div className="flex items-center gap-1 text-red-400 font-bold bg-red-400/10 px-2 py-0.5 rounded-full">
                                      <TrendingDown size={12} /> 退步{' '}
                                      {Math.abs(diff)}kg
                                    </div>
                                  )}
                                  {progressStatus === 'same' && (
                                    <div className="flex items-center gap-1 text-zinc-500 font-bold bg-zinc-800 px-2 py-0.5 rounded-full">
                                      <Minus size={12} /> 持平
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 今日總訓練量 */}
                {(() => {
                  const totalVolume = dailyExercises.reduce(
                    (sum, ex) =>
                      sum +
                      (Number(ex.weight) || 0) *
                        (Number(ex.sets) || 0) *
                        (Number(ex.reps) || 0),
                    0
                  );
                  return totalVolume > 0 ? (
                    <div className="mt-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                        <Flame size={16} /> 今日總訓練量
                      </span>
                      <span className="text-lg font-black text-emerald-400 font-mono">
                        {totalVolume.toLocaleString()} kg
                      </span>
                    </div>
                  ) : null;
                })()}
              </section>
            )}

            {/* 補給品清單 (依排序後的 supplementPeriods 顯示) */}
            <section className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm text-zinc-400 font-medium flex items-center gap-2">
                  <Pill size={16} /> 今日補給清單
                </h2>
              </div>
              {Object.keys(settings.supplements || {}).length === 0 ||
              Object.values(settings.supplements).every(
                (arr) => arr.length === 0
              ) ? (
                <p className="text-zinc-500 text-sm text-center py-4 bg-zinc-950/30 rounded-xl border border-dashed border-zinc-800">
                  尚未設定補給品，請至後台新增。
                </p>
              ) : (
                <div className="space-y-4">
                  {(settings.supplementPeriods || []).map((period) => {
                    const supps = settings.supplements[period];
                    if (!supps || supps.length === 0) return null;
                    return (
                      <div
                        key={period}
                        className="bg-zinc-950/50 rounded-xl p-3 border border-zinc-800/50"
                      >
                        <div className="text-xs font-bold text-zinc-500 mb-2 flex items-center gap-1">
                          <Clock size={12} /> {period}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {supps.map((supp) => {
                            const isChecked =
                              !!supplements[`${period}_${supp}`];
                            return (
                              <button
                                key={supp}
                                onClick={() =>
                                  mainEditMode && toggleSupplement(period, supp)
                                }
                                className={`flex items-center justify-between p-2.5 rounded-lg border transition-all duration-200 ${
                                  isChecked
                                    ? 'bg-blue-500/20 border-blue-500/50 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.1)]'
                                    : `bg-zinc-900 border-zinc-800 text-zinc-400 ${
                                        mainEditMode
                                          ? 'hover:border-zinc-600'
                                          : ''
                                      }`
                                }`}
                              >
                                <span className="text-sm font-medium truncate">
                                  {supp}
                                </span>
                                {isChecked && (
                                  <CheckCircle2
                                    size={16}
                                    className="text-blue-500 shrink-0"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 今日體重 */}
            <section className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-pink-500/10 rounded-lg">
                  <Weight className="text-pink-400" size={20} />
                </div>
                <div>
                  <h2 className="text-sm text-zinc-300 font-bold">今日體重</h2>
                  {settings.targetWeight && (
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      目標: {settings.targetWeight} kg
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={dailyWeight}
                  onChange={(e) => {
                    setDailyWeight(e.target.value);
                    setIsDirty(true);
                  }}
                  disabled={!mainEditMode}
                  placeholder="0.0"
                  className={`w-24 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-right text-lg font-bold text-pink-400 transition-colors shadow-inner ${
                    mainEditMode
                      ? 'focus:outline-none focus:border-pink-500'
                      : 'opacity-70'
                  }`}
                />
                <span className="text-sm font-medium text-zinc-500">kg</span>
              </div>
            </section>
          </>
        ) : view === 'trainingAnalytics' ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* 訓練日誌 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-zinc-100 mb-4 flex items-center gap-2">
                <CalendarDays size={18} className="text-zinc-400" /> 訓練日誌{' '}
                <span className="text-xs font-normal text-zinc-500">
                  近 7 日
                </span>
              </h3>
              {(() => {
                const logEntries = Object.keys(allLogs)
                  .sort((a, b) => b.localeCompare(a))
                  .reduce((acc, date) => {
                    const log = allLogs[date];
                    if (
                      !log.trainingParts ||
                      log.trainingParts.length === 0 ||
                      (log.trainingParts.length === 1 &&
                        log.trainingParts[0] === '休息')
                    )
                      return acc;
                    const parts = log.trainingParts.filter((p) => p !== '休息');
                    const totalVolume = (log.exercises || []).reduce(
                      (sum, ex) =>
                        sum +
                        Number(ex.sets) *
                          Number(ex.weight) *
                          Number(ex.reps || 0),
                      0
                    );
                    const partVolumes = parts.map((p) => ({
                      part: p,
                      volume: (log.exercises || [])
                        .filter((ex) => ex.part === p)
                        .reduce(
                          (sum, ex) =>
                            sum +
                            Number(ex.sets) *
                              Number(ex.weight) *
                              Number(ex.reps || 0),
                          0
                        ),
                    }));
                    const time = log.updatedAt
                      ? new Date(log.updatedAt).toLocaleTimeString('zh-TW', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '--:--';
                    acc.push({ date, parts, partVolumes, totalVolume, time });
                    return acc;
                  }, []);

                if (logEntries.length === 0) {
                  return (
                    <div className="text-center py-10 text-zinc-500 text-sm bg-zinc-950/50 rounded-xl border border-dashed border-zinc-800">
                      還沒有任何訓練紀錄，
                      <br />
                      回到首頁開始記錄你的訓練吧！
                    </div>
                  );
                }

                const cutoff = (() => {
                  const d = new Date(getTodayString());
                  d.setDate(d.getDate() - 6);
                  return d.toISOString().split('T')[0];
                })();
                const recentEntries = logEntries.filter(
                  (e) => e.date >= cutoff
                );
                const olderEntries = logEntries.filter((e) => e.date < cutoff);
                const renderCard = (entry) => (
                  <div
                    key={entry.date}
                    className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3.5 flex items-center gap-3"
                  >
                    <div className="shrink-0 w-14 text-center">
                      <div className="text-[10px] text-zinc-600 leading-tight">
                        {entry.date.substring(0, 4)}
                      </div>
                      <div className="text-sm font-bold text-zinc-300 leading-tight">
                        {entry.date.substring(5)}
                      </div>
                      <div className="text-[10px] text-zinc-600 leading-tight">
                        {entry.time}
                      </div>
                    </div>
                    <div className="w-px h-10 bg-zinc-800 shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap gap-1.5">
                        {entry.partVolumes.map(({ part: p, volume }) => (
                          <button
                            key={p}
                            onClick={() =>
                              setJournalDetail({ date: entry.date, part: p })
                            }
                            className="flex flex-col items-start px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:scale-95 transition-all text-left"
                          >
                            <span className="text-[11px] font-bold text-zinc-200 leading-tight">
                              {p}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-400 leading-tight">
                              {volume.toLocaleString()} kg
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="shrink-0 text-right pl-2">
                      <div className="text-[10px] text-zinc-500 leading-tight">
                        總重量
                      </div>
                      <div className="text-base font-bold text-emerald-400 font-mono leading-tight">
                        {entry.totalVolume.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-zinc-500 leading-tight">
                        kg
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div className="space-y-2">
                    {recentEntries.length === 0 ? (
                      <div className="text-center py-4 text-zinc-500 text-xs bg-zinc-950/50 rounded-xl border border-dashed border-zinc-800">
                        近 7 日沒有訓練紀錄
                      </div>
                    ) : (
                      recentEntries.map(renderCard)
                    )}
                    {journalExpanded && olderEntries.map(renderCard)}
                    {olderEntries.length > 0 && (
                      <button
                        onClick={() => setJournalExpanded((v) => !v)}
                        className="w-full flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-bold text-zinc-400 bg-zinc-950/50 border border-zinc-800 hover:text-emerald-400 hover:border-zinc-700 transition-colors"
                      >
                        {journalExpanded ? (
                          <>
                            收合{' '}
                            <ChevronRight size={14} className="-rotate-90" />
                          </>
                        ) : (
                          <>
                            顯示更早的紀錄（{olderEntries.length} 筆）{' '}
                            <ChevronRight size={14} className="rotate-90" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })()}
            </section>

            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="text-emerald-400" size={20} />
                <h2 className="font-bold text-zinc-100">部位重量分析</h2>
              </div>
              <div className="mb-6">
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {settings.parts.map((part) => {
                    if (part === '休息') return null;
                    return (
                      <button
                        key={part}
                        onClick={() => setAnalysisPart(part)}
                        className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                          analysisPart === part
                            ? 'bg-emerald-500 text-zinc-950 shadow-md'
                            : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:border-zinc-600'
                        }`}
                      >
                        {part}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="bg-zinc-950/50 rounded-xl border border-zinc-800 p-4 space-y-4">
                <h3 className="text-sm text-zinc-400 text-center font-medium">
                  【{analysisPart}】訓練總量比較
                </h3>
                <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center">
                  <div className="text-center bg-zinc-900 rounded-lg p-3 border border-zinc-800">
                    <div className="text-[10px] text-zinc-500 mb-1">
                      上次紀錄 ({partAnalytics.previous.date})
                    </div>
                    <div className="text-xl font-bold text-zinc-300">
                      {partAnalytics.previous.volume.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-zinc-600">
                    <ArrowLeft size={20} className="rotate-180" />
                  </div>
                  <div className="text-center bg-zinc-900 rounded-lg p-3 border border-emerald-500/30">
                    <div className="text-[10px] text-emerald-500 mb-1">
                      最新紀錄 ({partAnalytics.current.date})
                    </div>
                    <div className="text-xl font-bold text-emerald-400">
                      {partAnalytics.current.volume.toLocaleString()}
                    </div>
                  </div>
                </div>
                {/* 動作明細 */}
                <div className="space-y-3">
                  {[
                    {
                      label: '上次紀錄明細',
                      data: partAnalytics.previous,
                      accent: false,
                    },
                    {
                      label: '最新紀錄明細',
                      data: partAnalytics.current,
                      accent: true,
                    },
                  ].map(({ label, data, accent }) => (
                    <div
                      key={label}
                      className={`rounded-lg border p-3 ${
                        accent
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'border-zinc-800 bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-xs font-bold ${
                            accent ? 'text-emerald-400' : 'text-zinc-400'
                          }`}
                        >
                          {label}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {data.date}
                        </span>
                      </div>
                      {data.details.length === 0 ? (
                        <div className="text-xs text-zinc-600 text-center py-2">
                          無紀錄
                        </div>
                      ) : (
                        <>
                          <div className="divide-y divide-zinc-800">
                            {data.details.map((d, i) => (
                              <div
                                key={d.id || i}
                                className="flex items-center justify-between gap-2 py-1.5"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm text-zinc-200 truncate">
                                    {d.name}
                                  </div>
                                  <div className="text-[11px] text-zinc-500 font-mono">
                                    {d.sets} 組 × {d.weight} kg × {d.reps} 下
                                  </div>
                                </div>
                                <div
                                  className={`text-sm font-bold font-mono shrink-0 ${
                                    accent
                                      ? 'text-emerald-400'
                                      : 'text-zinc-300'
                                  }`}
                                >
                                  {d.volume.toLocaleString()}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between pt-2 mt-1 border-t border-zinc-700">
                            <span className="text-xs text-zinc-400">合計</span>
                            <span
                              className={`text-sm font-black font-mono ${
                                accent ? 'text-emerald-400' : 'text-zinc-200'
                              }`}
                            >
                              {data.volume.toLocaleString()} kg
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
                <div className="pt-2 flex justify-center">
                  {partAnalytics.current.date === '--' &&
                  partAnalytics.previous.date === '--' ? (
                    <span className="text-sm text-zinc-500">尚無訓練紀錄</span>
                  ) : partAnalytics.isIncrease ? (
                    <div className="flex items-center gap-1 text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full text-sm font-medium">
                      <TrendingUp size={16} /> 進步了{' '}
                      {partAnalytics.diff.toLocaleString()} kg!
                    </div>
                  ) : partAnalytics.isDecrease ? (
                    <div className="flex items-center gap-1 text-red-400 bg-red-400/10 px-3 py-1 rounded-full text-sm font-medium">
                      <TrendingDown size={16} /> 退步了{' '}
                      {partAnalytics.diff.toLocaleString()} kg
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-zinc-400 bg-zinc-800 px-3 py-1 rounded-full text-sm font-medium">
                      <Minus size={16} /> 持平
                    </div>
                  )}
                </div>
              </div>
            </section>
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-zinc-100 mb-4 flex items-center gap-2">
                <History size={18} className="text-zinc-400" />{' '}
                各部位近期重量紀錄
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {settings.parts.map((part) => {
                  if (part === '休息') return null;
                  const record = latestPartsVolume[part];
                  return (
                    <div
                      key={part}
                      className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 flex flex-col justify-center"
                    >
                      <span className="text-xs text-zinc-400 mb-1 flex items-center justify-between">
                        {part}
                        <span className="text-[10px] text-zinc-600">
                          {record ? record.date.substring(5) : '--'}
                        </span>
                      </span>
                      <span className="font-bold text-zinc-200 text-xl leading-none">
                        {record ? record.volume.toLocaleString() : 0}{' '}
                        <span className="text-xs font-medium text-zinc-500">
                          kg
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : view === 'weightAnalytics' ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <TrendingUp className="text-pink-400" size={20} />
                <h2 className="font-bold text-zinc-100">體重趨勢分析</h2>
              </div>
              {weightAnalytics.data.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-sm bg-zinc-950/50 rounded-xl border border-dashed border-zinc-800">
                  <Weight className="mx-auto mb-2 opacity-50" size={32} />
                  目前還沒有任何體重紀錄喔！
                  <br />
                  回到首頁輸入體重開始追蹤。
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-zinc-950/50 p-3 rounded-xl border border-zinc-800">
                      <div className="text-xs text-zinc-500 mb-1">最新體重</div>
                      <div className="text-xl font-bold text-pink-400">
                        {weightAnalytics.latest} kg
                      </div>
                    </div>
                    <div className="bg-zinc-950/50 p-3 rounded-xl border border-zinc-800">
                      <div className="text-xs text-zinc-500 mb-1">
                        距離目標 ({settings.targetWeight}kg)
                      </div>
                      <div className="text-xl font-bold text-zinc-200">
                        {settings.targetWeight
                          ? weightAnalytics.latest - settings.targetWeight > 0
                            ? `+${(
                                weightAnalytics.latest - settings.targetWeight
                              ).toFixed(1)} kg`
                            : `${(
                                weightAnalytics.latest - settings.targetWeight
                              ).toFixed(1)} kg`
                          : '--'}
                      </div>
                    </div>
                    <div className="bg-zinc-950/50 p-3 rounded-xl border border-zinc-800">
                      <div className="text-xs text-zinc-500 mb-1">歷史最高</div>
                      <div className="text-lg font-bold text-zinc-300">
                        {weightAnalytics.highest} kg
                      </div>
                    </div>
                    <div className="bg-zinc-950/50 p-3 rounded-xl border border-zinc-800">
                      <div className="text-xs text-zinc-500 mb-1">歷史最低</div>
                      <div className="text-lg font-bold text-zinc-300">
                        {weightAnalytics.lowest} kg
                      </div>
                    </div>
                  </div>
                  {weightAnalytics.data.length >= 2 ? (
                    <div className="h-64 w-full bg-zinc-950/80 p-4 rounded-xl border border-zinc-800 pt-8">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={weightAnalytics.data}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#27272a"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="date"
                            stroke="#71717a"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            domain={['dataMin - 1', 'dataMax + 1']}
                            stroke="#71717a"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            width={30}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#18181b',
                              border: '1px solid #27272a',
                              borderRadius: '8px',
                            }}
                            itemStyle={{ color: '#f472b6' }}
                          />
                          {settings.targetWeight && (
                            <ReferenceLine
                              y={settings.targetWeight}
                              stroke="#10b981"
                              strokeDasharray="3 3"
                              label={{
                                position: 'top',
                                value: '目標',
                                fill: '#10b981',
                                fontSize: 10,
                              }}
                            />
                          )}
                          <Line
                            type="monotone"
                            dataKey="weight"
                            stroke="#f472b6"
                            strokeWidth={3}
                            dot={{ fill: '#f472b6', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-zinc-500 text-xs bg-zinc-950/50 rounded-xl border border-zinc-800">
                      需要至少兩天的體重紀錄才能繪製趨勢線喔！
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. 訓練大部位管理 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target size={18} className="text-orange-400" />
                  <h2 className="font-bold">1. 自訂大部位清單</h2>
                </div>
                <button
                  onClick={() => toggleEdit('parts')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.parts
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.parts ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                {editSection.parts && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newPart}
                      onChange={(e) => setNewPart(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddPart()}
                      placeholder="新增部位 (如：前臂)..."
                      className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-orange-500"
                    />
                    <button
                      onClick={handleAddPart}
                      className="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                    >
                      新增
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {settings.parts.map((part) => (
                    <div
                      key={part}
                      className="flex items-center gap-1.5 bg-zinc-800 border border-zinc-700 rounded-lg pl-3 pr-1 py-1 shadow-sm"
                    >
                      <span className="text-sm text-zinc-300 font-medium">
                        {part}
                      </span>
                      {editSection.parts && (
                        <button
                          onClick={() => handleRemovePart(part)}
                          className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-700 rounded-md transition-colors"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. 訓練動作管理 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Dumbbell size={18} className="text-emerald-400" />
                  <h2 className="font-bold">2. 各部位動作菜單</h2>
                </div>
                <button
                  onClick={() => toggleEdit('exercises')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.exercises
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.exercises ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {settings.parts.map((part) => (
                    <button
                      key={part}
                      onClick={() => setSettingActivePart(part)}
                      className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                        settingActivePart === part
                          ? 'bg-emerald-500 text-zinc-950 shadow-md'
                          : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {part}
                    </button>
                  ))}
                </div>
                {settingActivePart ? (
                  <div className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800/80 space-y-4">
                    {editSection.exercises && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newExercise}
                          onChange={(e) => setNewExercise(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === 'Enter' && handleAddExerciseToSettings()
                          }
                          placeholder="新增動作..."
                          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          onClick={handleAddExerciseToSettings}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                        >
                          新增
                        </button>
                      </div>
                    )}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                      {(settings.exercises[settingActivePart] || []).map(
                        (ex) => (
                          <div
                            key={ex}
                            className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg p-3"
                          >
                            <span className="text-sm text-zinc-200">{ex}</span>
                            {editSection.exercises && (
                              <button
                                onClick={() =>
                                  handleRemoveExerciseFromSettings(
                                    settingActivePart,
                                    ex
                                  )
                                }
                                className="text-zinc-500 hover:text-red-400 p-1.5 hover:bg-zinc-800 rounded-md transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-zinc-500 text-sm">請先在上方建立部位。</p>
                )}
              </div>
            </section>

            {/* 3. 補給品時段管理 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-blue-400" />
                  <h2 className="font-bold">3. 補給品時段管理</h2>
                </div>
                <button
                  onClick={() => toggleEdit('periods')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.periods
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.periods ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                {editSection.periods && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newPeriod}
                      onChange={(e) => setNewPeriod(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddPeriod()}
                      placeholder="新增時段..."
                      className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                    />
                    <button
                      onClick={handleAddPeriod}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                    >
                      新增
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {(settings.supplementPeriods || []).map((period) => (
                    <div
                      key={period}
                      className="flex items-center gap-1.5 bg-zinc-800 border border-zinc-700 rounded-lg pl-3 pr-1 py-1 shadow-sm"
                    >
                      <span className="text-sm text-zinc-300 font-medium">
                        {period}
                      </span>
                      {editSection.periods && (
                        <button
                          onClick={() => handleRemovePeriod(period)}
                          className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-700 rounded-md transition-colors"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 4. 分段補給品設定 (支援拖曳排序) */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pill size={18} className="text-blue-400" />
                  <h2 className="font-bold">4. 分段補給品設定 (可拖曳排序)</h2>
                </div>
                <button
                  onClick={() => toggleEdit('supps')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.supps
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.supps ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                {editSection.supps && (
                  <div className="flex gap-2">
                    <select
                      value={settingActivePeriod}
                      onChange={(e) => setSettingActivePeriod(e.target.value)}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-blue-500"
                    >
                      {(settings.supplementPeriods || []).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newSupp}
                      onChange={(e) => setNewSupp(e.target.value)}
                      className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-zinc-200"
                    >
                      <option value="">選擇補給品...</option>
                      {(
                        settings.supplementDictionary || SUPPLEMENT_DICTIONARY
                      ).map((supp) => (
                        <option key={supp} value={supp}>
                          {supp}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddSupplement}
                      disabled={!newSupp}
                      className="bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors shrink-0"
                    >
                      新增
                    </button>
                  </div>
                )}
                <div className="space-y-3">
                  {(settings.supplementPeriods || []).map((period) => {
                    const supps = settings.supplements[period];
                    if (!supps || supps.length === 0) return null;
                    return (
                      <div
                        key={period}
                        draggable={editSection.supps}
                        onDragStart={(e) =>
                          editSection.supps && handleDragStart(e, period)
                        }
                        onDragOver={
                          editSection.supps ? handleDragOver : undefined
                        }
                        onDrop={(e) =>
                          editSection.supps && handleDrop(e, period)
                        }
                        className={`bg-zinc-950/50 rounded-xl p-3 border ${
                          draggedPeriod === period
                            ? 'border-blue-500/50 opacity-50'
                            : 'border-zinc-800/50 hover:border-zinc-700'
                        } transition-all`}
                      >
                        <div className="text-xs font-bold text-zinc-400 mb-2 flex items-center gap-2">
                          {editSection.supps && (
                            <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400">
                              <GripVertical size={14} />
                            </div>
                          )}
                          {period}
                        </div>
                        <div
                          className={`flex flex-wrap gap-2 ${
                            editSection.supps ? 'pl-6' : ''
                          }`}
                        >
                          {supps.map((supp) => (
                            <div
                              key={supp}
                              className="flex items-center gap-1 bg-zinc-800 border border-zinc-700 rounded-lg pl-3 pr-1 py-1"
                            >
                              <span className="text-sm text-zinc-200">
                                {supp}
                              </span>
                              {editSection.supps && (
                                <button
                                  onClick={() =>
                                    handleRemoveSupplement(period, supp)
                                  }
                                  className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-700 rounded-md transition-colors"
                                >
                                  <X size={14} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 5. 補給品清單管理 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pill size={18} className="text-green-400" />
                  <h2 className="font-bold">5. 補給品清單管理</h2>
                </div>
                <button
                  onClick={() => toggleEdit('dict')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.dict
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.dict ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                {editSection.dict && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newDictSupp}
                      onChange={(e) => setNewDictSupp(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && handleAddDictSupp()
                      }
                      placeholder="新增補給品名稱..."
                      className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-green-500 transition-colors"
                    />
                    <button
                      onClick={handleAddDictSupp}
                      className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                    >
                      新增
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {(settings.supplementDictionary || SUPPLEMENT_DICTIONARY).map(
                    (supp) => (
                      <div
                        key={supp}
                        className="flex items-center gap-1.5 bg-zinc-800 border border-zinc-700 rounded-lg pl-3 pr-1 py-1 shadow-sm"
                      >
                        <span className="text-sm text-zinc-300 font-medium">
                          {supp}
                        </span>
                        {editSection.dict && (
                          <button
                            onClick={() => handleRemoveDictSupp(supp)}
                            className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-700 rounded-md transition-colors"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>
            </section>

            {/* 6. 休息計時器設定 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center gap-2">
                <Timer size={18} className="text-yellow-400" />
                <h2 className="font-bold">6. 休息計時器設定</h2>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-4 bg-zinc-950/50 rounded-xl p-3 border border-zinc-800/50">
                  <div className="flex-1">
                    <div className="text-sm font-bold text-zinc-300">
                      預設倒數時間
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      value={settings.restTimer || 60}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val > 0)
                          saveSettingsToDB({ ...settings, restTimer: val });
                      }}
                      className="w-20 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-center text-sm font-mono text-yellow-400 focus:outline-none focus:border-yellow-500 shadow-inner"
                    />
                    <span className="text-sm text-zinc-500 font-medium">
                      秒
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. 目標體重設定 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center gap-2">
                <Weight size={18} className="text-pink-400" />
                <h2 className="font-bold">7. 目標體重設定</h2>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-4 bg-zinc-950/50 rounded-xl p-3 border border-zinc-800/50">
                  <div className="flex-1">
                    <div className="text-sm font-bold text-zinc-300">
                      設定目標體重
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={settings.targetWeight || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        saveSettingsToDB({
                          ...settings,
                          targetWeight: val ? Number(val) : '',
                        });
                      }}
                      className="w-20 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-center text-sm font-mono text-pink-400 focus:outline-none focus:border-pink-500 shadow-inner"
                    />
                    <span className="text-sm text-zinc-500 font-medium">
                      kg
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* 7. 週期性計畫設定 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-zinc-800/40 p-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Repeat size={18} className="text-blue-400" />
                  <h2 className="font-bold">8. 週期性補給計畫 (如肌酸循環)</h2>
                </div>
                <button
                  onClick={() => toggleEdit('cycles')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    editSection.cycles
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700/50 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {editSection.cycles ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={12} /> 編輯
                    </>
                  )}
                </button>
              </div>
              <div className="p-4 space-y-4">
                {editSection.cycles && (
                  <button
                    onClick={addDefaultCreatineCycle}
                    className="w-full bg-blue-600/20 text-blue-400 border border-blue-500/50 hover:bg-blue-600/30 py-3 rounded-xl text-sm font-bold transition-all flex justify-center items-center gap-2"
                  >
                    <Plus size={16} /> 新增標準肌酸循環範本
                    (補充7天/維持45天/休息30天)
                  </button>
                )}

                {settings.cycles &&
                  settings.cycles.map((cycle) => (
                    <div
                      key={cycle.id}
                      className="bg-zinc-950/50 rounded-xl p-4 border border-zinc-800/50 space-y-3"
                    >
                      <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                        <span className="font-bold text-zinc-200">
                          {cycle.name}
                        </span>
                        {editSection.cycles && (
                          <button
                            onClick={() => removeCycle(cycle.id)}
                            className="text-zinc-500 hover:text-red-400 p-1 rounded transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-400">
                        起始日期:{' '}
                        {editSection.cycles ? (
                          <input
                            type="date"
                            value={cycle.startDate}
                            onChange={(e) => {
                              const updated = settings.cycles.map((c) =>
                                c.id === cycle.id
                                  ? { ...c, startDate: e.target.value }
                                  : c
                              );
                              saveSettingsToDB({
                                ...settings,
                                cycles: updated,
                              });
                            }}
                            className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200 outline-none focus:border-blue-500"
                          />
                        ) : (
                          <span className="text-zinc-200">
                            {cycle.startDate}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1 mt-2">
                        {cycle.phases.map((p, i) => (
                          <div
                            key={i}
                            className="text-xs text-zinc-500 flex justify-between bg-zinc-900 px-2 py-1.5 rounded"
                          >
                            <span>
                              {p.name} ({p.days}天)
                            </span>
                            <span className="text-zinc-300 font-medium">
                              {p.dosage}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </section>

            {/* 鎖定 */}
            <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4">
                <button
                  onClick={handleLock}
                  className="w-full bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30 py-3 rounded-xl font-bold text-sm transition-colors"
                >
                  🔒 鎖定 App
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Floating Save/Timer Button */}
      {view === 'main' && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-zinc-950 via-zinc-950 to-transparent pointer-events-none z-10">
          <div className="max-w-md mx-auto pointer-events-auto flex gap-3">
            <button
              onClick={startTimer}
              className={`flex-1 h-[60px] rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg overflow-hidden relative shrink-0 ${
                isTimerRunning
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 active:scale-95'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700 hover:bg-zinc-700'
              }`}
            >
              <Timer
                size={20}
                className={isTimerRunning ? 'animate-pulse' : ''}
              />
              <span className="text-base">
                {isTimerRunning
                  ? `休息中 ${formatTime(timeLeft)}`
                  : `計時 (${settings.restTimer}s)`}
              </span>
              {isTimerRunning && (
                <span className="text-xs text-yellow-500/70 absolute bottom-1.5">
                  點擊重新計時
                </span>
              )}
            </button>
            <button
              onClick={() => handleSaveLog(false)}
              disabled={saving || (!isDirty && saveSuccess)}
              className={`flex-1 h-[60px] rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all duration-300 shadow-xl ${
                saveSuccess && !isDirty
                  ? 'bg-emerald-900/40 border border-emerald-500/30 text-emerald-400'
                  : isDirty
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                  : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
              }`}
            >
              {saving ? (
                <Loader2 className="animate-spin" size={20} />
              ) : saveSuccess && !isDirty ? (
                <>
                  <CheckCircle2 size={20} />
                  資料已自動同步
                </>
              ) : isDirty ? (
                <>
                  <Save size={20} />
                  未同步 (將自動儲存)
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  資料已自動同步
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ====================================================================
// 品牌籌備清單：大分類 → 中分類 → 小分類（後方可貼連結）
// 資料存在 Firestore：artifacts/{appId}/users/{FIXED_USER_ID}/config/brandPrep
// 結構：tree = [{ id, name, middles: [{ id, name, minors: [{ id, name, link }] }] }]
// ====================================================================
const brandUid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function normalizeLink(link) {
  const t = (link || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

// 舊版（平面清單 items）轉成新版樹狀結構
function itemsToTree(items) {
  const tree = [];
  (items || []).forEach((i) => {
    let major = tree.find((m) => m.name === i.major);
    if (!major) {
      major = { id: brandUid(), name: i.major, middles: [] };
      tree.push(major);
    }
    let middle = major.middles.find((m) => m.name === i.middle);
    if (!middle) {
      middle = { id: brandUid(), name: i.middle, minors: [] };
      major.middles.push(middle);
    }
    middle.minors.push({
      id: i.id || brandUid(),
      name: i.minor,
      link: i.link || '',
    });
  });
  return tree;
}

// 小工具：一行「輸入框 + 新增按鈕」
function BrandAddRow({ placeholder, onAdd, size = 'md' }) {
  const [text, setText] = useState('');
  const submit = () => {
    const t = text.trim();
    if (!t) return;
    if (onAdd(t) !== false) setText('');
  };
  const small = size === 'sm';
  return (
    <div className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder={placeholder}
        className={`flex-1 min-w-0 bg-zinc-950 border border-dashed border-zinc-700 rounded-lg ${
          small ? 'px-2.5 py-1.5 text-sm' : 'px-3 py-2.5 text-base'
        } focus:outline-none focus:border-solid focus:border-amber-500 transition-colors`}
      />
      <button
        onClick={submit}
        disabled={!text.trim()}
        className={`shrink-0 flex items-center gap-1 rounded-lg font-bold transition-colors ${
          small ? 'px-2.5 text-xs' : 'px-4 text-sm'
        } bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-600`}
      >
        <Plus size={small ? 14 : 16} /> 新增
      </button>
    </div>
  );
}

// 小工具：可點擊改名的標題
function BrandEditableTitle({ value, onSave, className, editable = true }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  useEffect(() => {
    if (!editing) setText(value);
  }, [value, editing]);
  const commit = () => {
    const t = text.trim();
    if (t && t !== value) onSave(t);
    setEditing(false);
  };
  if (!editable) {
    return <span className={`min-w-0 truncate ${className}`}>{value}</span>;
  }
  if (editing) {
    return (
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setText(value);
            setEditing(false);
          }
        }}
        className="flex-1 min-w-0 bg-zinc-950 border border-amber-500 rounded-md px-2 py-0.5 text-base text-zinc-100 focus:outline-none"
      />
    );
  }
  return (
    <button
      onClick={() => setEditing(true)}
      className={`min-w-0 text-left truncate hover:underline decoration-dotted underline-offset-4 ${className}`}
      title="點一下可修改名稱"
    >
      {value}
    </button>
  );
}

// 小工具：小分類後方的連結輸入框（離開輸入框或按 Enter 即儲存）
function BrandLinkInput({ value, onSave }) {
  const [text, setText] = useState(value || '');
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(value || '');
  }, [value, focused]);
  const commit = () => {
    const next = normalizeLink(text);
    setText(next);
    if (next !== (value || '')) onSave(next);
  };
  return (
    <input
      type="url"
      inputMode="url"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        commit();
      }}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      placeholder="貼上連結"
      className={`flex-1 min-w-0 bg-zinc-900 border rounded-md px-2 py-1 text-xs font-mono focus:outline-none focus:border-amber-500 transition-colors ${
        value
          ? 'border-sky-500/30 text-sky-300'
          : 'border-zinc-700 text-zinc-300'
      }`}
    />
  );
}

function BrandPrepApp({ user, onExit }) {
  const [tree, setTree] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [collapsed, setCollapsed] = useState({});
  const [editMode, setEditMode] = useState(false); // 編輯模式：關閉時只能瀏覽，避免誤刪

  const brandRef = useMemo(
    () =>
      doc(
        db,
        'artifacts',
        firestoreAppId,
        'users',
        FIXED_USER_ID,
        'config',
        'brandPrep'
      ),
    []
  );

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(
      brandRef,
      (snap) => {
        const data = snap.exists() ? snap.data() : {};
        setTree(data.tree || itemsToTree(data.items));
        setLoaded(true);
      },
      (err) => {
        console.error('Brand load error:', err);
        setLoaded(true);
      }
    );
    return () => unsubscribe();
  }, [user, brandRef]);

  const saveTree = async (next) => {
    setTree(next);
    try {
      await setDoc(brandRef, {
        tree: next,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Brand save error:', err);
      alert('儲存失敗，請檢查網路連線。');
    }
  };

  // ---- 大分類 ----
  const addMajor = (name) => {
    if (tree.some((m) => m.name === name)) {
      alert(`大分類「${name}」已存在`);
      return false;
    }
    saveTree([...tree, { id: brandUid(), name, middles: [] }]);
  };
  const renameMajor = (id, name) =>
    saveTree(tree.map((m) => (m.id === id ? { ...m, name } : m)));
  const removeMajor = (major) => {
    const n = major.middles.reduce((s, m) => s + m.minors.length, 0);
    if (
      !window.confirm(
        `確定刪除大分類「${major.name}」？${
          n
            ? `\n底下的 ${major.middles.length} 個中分類、${n} 個小分類也會一起刪除。`
            : ''
        }`
      )
    )
      return;
    saveTree(tree.filter((m) => m.id !== major.id));
  };

  // ---- 中分類 ----
  const updateMajor = (majorId, fn) =>
    saveTree(tree.map((m) => (m.id === majorId ? fn(m) : m)));
  const addMiddle = (majorId, name) => {
    const major = tree.find((m) => m.id === majorId);
    if (major.middles.some((m) => m.name === name)) {
      alert(`中分類「${name}」已存在`);
      return false;
    }
    updateMajor(majorId, (m) => ({
      ...m,
      middles: [...m.middles, { id: brandUid(), name, minors: [] }],
    }));
  };
  const renameMiddle = (majorId, midId, name) =>
    updateMajor(majorId, (m) => ({
      ...m,
      middles: m.middles.map((x) => (x.id === midId ? { ...x, name } : x)),
    }));
  const removeMiddle = (majorId, middle) => {
    if (
      !window.confirm(
        `確定刪除中分類「${middle.name}」？${
          middle.minors.length
            ? `\n底下的 ${middle.minors.length} 個小分類也會一起刪除。`
            : ''
        }`
      )
    )
      return;
    updateMajor(majorId, (m) => ({
      ...m,
      middles: m.middles.filter((x) => x.id !== middle.id),
    }));
  };

  // ---- 小分類 ----
  const updateMiddle = (majorId, midId, fn) =>
    updateMajor(majorId, (m) => ({
      ...m,
      middles: m.middles.map((x) => (x.id === midId ? fn(x) : x)),
    }));
  const addMinor = (majorId, midId, name) =>
    updateMiddle(majorId, midId, (x) => ({
      ...x,
      minors: [...x.minors, { id: brandUid(), name, link: '' }],
    }));
  const updateMinor = (majorId, midId, minorId, patch) =>
    updateMiddle(majorId, midId, (x) => ({
      ...x,
      minors: x.minors.map((i) => (i.id === minorId ? { ...i, ...patch } : i)),
    }));
  const removeMinor = (majorId, midId, minor) => {
    if (!window.confirm(`確定刪除「${minor.name}」？`)) return;
    updateMiddle(majorId, midId, (x) => ({
      ...x,
      minors: x.minors.filter((i) => i.id !== minor.id),
    }));
  };

  const totalMinors = tree.reduce(
    (s, m) => s + m.middles.reduce((t, x) => t + x.minors.length, 0),
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-zinc-900/90 backdrop-blur border-b border-zinc-800">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={onExit}
            className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-lg font-bold text-amber-400 flex items-center gap-2">
            <Package size={22} /> 品牌籌備清單{' '}
            <span className="text-xs font-normal text-zinc-500">
              {totalMinors} 項
            </span>
          </h1>
          <button
            onClick={() => setEditMode((v) => !v)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              editMode
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700'
            }`}
          >
            {editMode ? (
              <>
                <CheckCircle2 size={14} /> 完成
              </>
            ) : (
              <>
                <Pencil size={14} /> 編輯
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-5 pb-10 space-y-4">
        {/* 新增大分類（編輯模式才顯示） */}
        {editMode && (
          <section className="bg-zinc-900 border border-amber-500/30 rounded-2xl p-4">
            <BrandAddRow placeholder="新增大分類，例：器材" onAdd={addMajor} />
          </section>
        )}

        {!loaded ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : tree.length === 0 ? (
          <div className="text-center py-10 text-zinc-500 text-sm bg-zinc-900/50 rounded-2xl border border-dashed border-zinc-800">
            還沒有任何分類，
            <br />
            {editMode
              ? '先從上方新增一個大分類吧！'
              : '點右上角「編輯」開始新增'}
          </div>
        ) : (
          tree.map((major) => {
            const isCollapsed = !!collapsed[major.id];
            const count = major.middles.reduce(
              (s, m) => s + m.minors.length,
              0
            );
            return (
              <section
                key={major.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden"
              >
                {/* 大分類標題 */}
                <div className="flex items-center gap-2 px-4 py-3.5 border-b border-zinc-800/70">
                  <button
                    onClick={() =>
                      setCollapsed((c) => ({ ...c, [major.id]: !c[major.id] }))
                    }
                    className="p-1 -ml-1 text-zinc-500 hover:text-zinc-300"
                  >
                    <ChevronDown
                      size={18}
                      className={`transition-transform ${
                        isCollapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>
                  <BrandEditableTitle
                    value={major.name}
                    onSave={(n) => renameMajor(major.id, n)}
                    editable={editMode}
                    className="flex-1 text-lg font-bold text-amber-400"
                  />
                  <span className="shrink-0 text-xs text-zinc-500">
                    {count} 項
                  </span>
                  {editMode && (
                    <button
                      onClick={() => removeMajor(major)}
                      className="shrink-0 p-1.5 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="p-4 space-y-3">
                    {major.middles.map((middle) => (
                      <div
                        key={middle.id}
                        className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 space-y-2.5"
                      >
                        {/* 中分類標題 */}
                        <div className="flex items-center gap-2">
                          <div className="w-1 h-4 rounded-full bg-amber-500/70 shrink-0"></div>
                          <BrandEditableTitle
                            value={middle.name}
                            onSave={(n) => renameMiddle(major.id, middle.id, n)}
                            editable={editMode}
                            className="flex-1 text-base font-bold text-zinc-100"
                          />
                          {editMode && (
                            <button
                              onClick={() => removeMiddle(major.id, middle)}
                              className="shrink-0 p-1 rounded-md text-zinc-600 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>

                        {/* 小分類 + 連結 */}
                        {middle.minors.length > 0 && (
                          <div className="space-y-1.5 pl-3">
                            {middle.minors.map((minor) => (
                              <div
                                key={minor.id}
                                className="flex items-center gap-2"
                              >
                                <BrandEditableTitle
                                  value={minor.name}
                                  editable={editMode}
                                  onSave={(n) =>
                                    updateMinor(major.id, middle.id, minor.id, {
                                      name: n,
                                    })
                                  }
                                  className="shrink-0 max-w-[38%] text-sm text-zinc-200"
                                />
                                {editMode ? (
                                  <>
                                    <BrandLinkInput
                                      value={minor.link}
                                      onSave={(link) =>
                                        updateMinor(
                                          major.id,
                                          middle.id,
                                          minor.id,
                                          { link }
                                        )
                                      }
                                    />
                                    <button
                                      onClick={() =>
                                        removeMinor(major.id, middle.id, minor)
                                      }
                                      className="shrink-0 p-1 rounded-md text-zinc-600 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </>
                                ) : minor.link ? (
                                  <a
                                    href={minor.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 min-w-0 flex items-center gap-1.5 bg-sky-500/10 border border-sky-500/20 hover:bg-sky-500/20 rounded-md px-2 py-1 text-xs font-mono text-sky-300 transition-colors"
                                    title="開啟連結"
                                  >
                                    <span className="truncate">
                                      {minor.link}
                                    </span>
                                    <ExternalLink
                                      size={13}
                                      className="shrink-0 ml-auto"
                                    />
                                  </a>
                                ) : (
                                  <span className="flex-1 text-xs text-zinc-600">
                                    （尚無連結）
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {editMode && (
                          <div className="pl-3">
                            <BrandAddRow
                              size="sm"
                              placeholder={`新增「${middle.name}」的小分類`}
                              onAdd={(n) => addMinor(major.id, middle.id, n)}
                            />
                          </div>
                        )}
                      </div>
                    ))}

                    {editMode && (
                      <BrandAddRow
                        size="sm"
                        placeholder={`新增「${major.name}」的中分類`}
                        onAdd={(n) => addMiddle(major.id, n)}
                      />
                    )}
                    {!editMode && major.middles.length === 0 && (
                      <div className="text-xs text-zinc-600 text-center py-2">
                        尚無中分類
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })
        )}

        {editMode && tree.length > 0 && (
          <p className="text-center text-[11px] text-zinc-600 pt-2">
            點分類名稱可以修改名稱；貼上連結後點旁邊空白處就會自動儲存
          </p>
        )}
      </main>
      <footer className="py-4 text-center text-xs text-zinc-600">
        {SITE_FOOTER}
      </footer>
    </div>
  );
}
