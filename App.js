import React, { useState, useEffect, useMemo, useRef, createContext, useContext, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  StatusBar,
  ActivityIndicator,
  Switch,
  Alert,
  Platform,
  Share,
  Image,
  Vibration,
  Linking,
  AppState,
  useWindowDimensions,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import MapView, { Marker, Circle } from 'react-native-maps';

// =================================================================
// WEEK 11 – ANGGOTA 3: Notification Handler (Module Level)
// Harus diatur di luar komponen agar notifikasi foreground dapat
// ditangani meskipun aplikasi sedang di latar depan.
// =================================================================
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// =================================================================
// 1. DESIGN SYSTEM: COLOR PALETTE & TOKENS (STUDYMATE IDENTITY)
// WEEK 12 – ANGGOTA 2: Light Mode & Dark Mode Theme Tokens
// =================================================================
const LIGHT_COLORS = {
  isDark: false,
  // Brand Colors
  primary: '#4F46E5', // Indigo 600 (Warna Utama StudyMate)
  primaryLight: '#EEF2FF', // Indigo 50
  primaryDark: '#3730A3', // Indigo 800
  primaryBorder: '#C7D2FE',
  secondary: '#0EA5E9', // Sky 500
  secondaryLight: '#E0F2FE', // Sky 50
  accent: '#8B5CF6', // Purple 500 (AI Feature Accent)
  accentLight: '#F3E8FF', // Purple 50
  violet: '#7C3AED',
  violetLight: '#EDE9FE',

  // Semantic
  emerald: '#10B981', // Success / Sudah Dipelajari
  emeraldLight: '#D1FAE5',
  emeraldText: '#065F46',
  emeraldSubtext: '#047857',
  amber: '#F59E0B', // Warning / PPT / Deadline Dekat
  amberLight: '#FEF3C7',
  amberText: '#B45309',
  amberSubtext: '#92400E',
  amberBorder: '#FDE68A',
  rose: '#EF4444', // Danger / PDF / Urgent
  roseLight: '#FEE2E2',
  roseText: '#9F1239',
  roseBorder: '#FECACA',

  // Neutrals (Accessible & High Contrast - WCAG AAA)
  background: '#F8FAFC', // Slate 50
  card: '#FFFFFF',
  cardBorder: '#E2E8F0', // Slate 200
  textPrimary: '#0F172A', // Slate 900
  textSecondary: '#475569', // Slate 600
  textMuted: '#94A3B8', // Slate 400
  inputBackground: '#F1F5F9', // Slate 100
  divider: '#F1F5F9',
};

const DARK_COLORS = {
  isDark: true,
  // Brand Colors (Adjusted for Dark Surface Contrast)
  primary: '#6366F1', // Indigo 500
  primaryLight: '#ffffffff', // Indigo 950
  primaryDark: '#000000ff', // Indigo 200 (for text on dark surface)
  primaryBorder: '#3730A3', // Indigo 800
  secondary: '#38BDF8', // Sky 400
  secondaryLight: '#0C4A6E', // Sky 900
  accent: '#A78BFA', // Purple 400
  accentLight: '#2E1065', // Purple 950
  violet: '#C4B5FD', // Violet 300 (high contrast on dark violet)
  violetLight: '#2E1065', // Violet 950

  // Semantic
  emerald: '#34D399',
  emeraldLight: '#064E3B',
  emeraldText: '#6EE7B7',
  emeraldSubtext: '#A7F3D0',
  amber: '#FBBF24',
  amberLight: '#451A03',
  amberText: '#FCD34D',
  amberSubtext: '#FDE68A',
  amberBorder: '#78350F',
  rose: '#F87171',
  roseLight: '#450A0A',
  roseText: '#FDA4AF',
  roseBorder: '#7F1D1D',

  // Neutrals (High Contrast Dark Mode)
  background: '#0F172A', // Slate 900
  card: '#1E293B', // Slate 800
  cardBorder: '#334155', // Slate 700
  textPrimary: '#0760baff', // Slate 50
  textSecondary: '#CBD5E1', // Slate 300
  textMuted: '#94A3B8', // Slate 400
  inputBackground: '#0F172A', // Slate 900
  divider: '#334155', // Slate 700
};

// Default fallback palette for module-level helpers
const COLORS = LIGHT_COLORS;

const STORAGE_KEYS = {
  COURSES: '@studymate_courses_v2',
  MATERIALS: '@studymate_materials_v2',
  TASKS: '@studymate_tasks_v2',
  NOTIFICATIONS: '@studymate_notifications_v2',
  SETTINGS: '@studymate_settings_v2',
  USER_PROFILE: '@studymate_profile_v2',
  THEME_MODE: '@studymate_theme_mode_v1', // WEEK 12: Global Theme Persistence
};

// =================================================================
// WEEK 8 – ANGGOTA 1: User-Namespaced Storage Keys
// Setiap pengguna memiliki namespace AsyncStorage tersendiri
// berdasarkan user_id untuk memastikan data tidak tercampur
// =================================================================
const getUserStorageKeys = (userId) => ({
  COURSES: `@studymate_u${userId}_courses_v3`,
  MATERIALS: `@studymate_u${userId}_materials_v3`,
  TASKS: `@studymate_u${userId}_tasks_v3`,
  NOTIFICATIONS: `@studymate_u${userId}_notifications_v3`,
  SETTINGS: `@studymate_u${userId}_settings_v3`,
  USER_PROFILE: `@studymate_u${userId}_profile_v3`,
  GEOFENCES: `@studymate_u${userId}_geofences_v1`, // WEEK 10 – Geofence per-user
});

// =================================================================
// SPRINT 04 – ANGGOTA 1 (Backend Config)
// API_URL: Ganti denga
// n IP lokal laptop Anda agar Expo Go di HP
//          dapat mengakses backend XAMPP di jaringan Wi-Fi yang sama.
//          JANGAN gunakan 'localhost' atau '127.0.0.1' dari HP.
//
// Cara cek IP lokal: buka CMD → ketik: ipconfig
// Contoh: 'http://192.168.1.10/studymate-api'
// =================================================================
const API_URL = 'http://172.16.43.153/studymate-api'; // ← GANTI IP INI

// Secure key untuk menyimpan token di SecureStore
const SECURE_KEYS = {
  ACCESS_TOKEN: 'studymate_access_token',
  USER_DATA: 'studymate_user_data',
};

// =================================================================
// WEEK 12 – GLOBAL STATE MANAGEMENT, PERSISTENCE & APP LIFECYCLE
// =================================================================
// Anggota 1: Context API sebagai satu sumber kebenaran (Single Source of Truth)
//            untuk data pengguna & status autentikasi antarhalaman.
// Anggota 2: Persistence preferensi non-sensitif (tema Light/Dark) menggunakan
//            AsyncStorage dengan hydration saat startup (tanpa menyimpan JWT).
// Anggota 3: App Lifecycle menggunakan AppState ('active' | 'inactive' | 'background')
//            dengan cleanup listener menggunakan subscription.remove().
// =================================================================
const DEFAULT_GLOBAL_USER = {
  id: null,
  name: '',
  email: '',
  university: '',
  major: '',
  semester: null,
  avatar_path: null,
  avatarUri: null,
  studyStreakDays: 14,
};

const StudyMateContext = createContext(null);

const useStudyMate = () => {
  const ctx = useContext(StudyMateContext);
  if (!ctx) {
    return {
      user: DEFAULT_GLOBAL_USER,
      setUser: () => { },
      updateUserProfile: () => { },
      clearUserSession: () => { },
      isAuthenticated: false,
      setIsAuthenticated: () => { },
      themeMode: 'light',
      isDarkMode: false,
      themeColors: LIGHT_COLORS,
      styles: createStyles(LIGHT_COLORS),
      setThemeMode: () => { },
      toggleTheme: () => { },
      isHydrated: true,
      appState: 'active',
      lastBackgroundAt: null,
      lastActiveRefreshAt: null,
      setLastActiveRefreshAt: () => { },
    };
  }
  return ctx;
};

function StudyMateProvider({ children }) {
  // ── Task 01 (Anggota 1): Global User & Auth State ─────────────
  const [user, setUser] = useState(DEFAULT_GLOBAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // ── Task 02 (Anggota 2): Global Theme State & Hydration ───────
  const [themeMode, setThemeModeState] = useState('light');
  const [isHydrated, setIsHydrated] = useState(false);

  // ── Task 03 (Anggota 3): App Lifecycle State ──────────────────
  const [appState, setAppState] = useState(AppState.currentState || 'active');
  const [lastBackgroundAt, setLastBackgroundAt] = useState(null);
  const [lastActiveRefreshAt, setLastActiveRefreshAt] = useState(null);

  // Task 02: Hydrate preferensi tema dari AsyncStorage saat startup
  useEffect(() => {
    let isMounted = true;
    const hydrateTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
        if (isMounted && (savedTheme === 'light' || savedTheme === 'dark')) {
          setThemeModeState(savedTheme);
        }
      } catch (e) {
        console.warn('[Week12 Persistence] Gagal memuat preferensi tema:', e?.message);
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    };
    hydrateTheme();
    return () => {
      isMounted = false;
    };
  }, []);

  // Task 03: Pantau AppState ('active', 'inactive', 'background') dengan cleanup
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setAppState((prevState) => {
        if (prevState !== nextAppState) {
          console.log(`[Week12 AppState] Transisi: ${prevState} -> ${nextAppState}`);
        }
        return nextAppState;
      });
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setLastBackgroundAt(Date.now());
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const setThemeMode = useCallback(async (nextMode) => {
    const validMode = nextMode === 'dark' ? 'dark' : 'light';
    setThemeModeState(validMode);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, validMode);
    } catch (e) {
      console.warn('[Week12 Persistence] Gagal menyimpan tema:', e?.message);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, next).catch((e) =>
        console.warn('[Week12 Persistence] Gagal menyimpan tema:', e?.message)
      );
      return next;
    });
  }, []);

  const updateUserProfile = useCallback((partial) => {
    setUser((prev) => ({
      ...prev,
      ...(typeof partial === 'function' ? partial(prev) : partial),
    }));
  }, []);

  const clearUserSession = useCallback(() => {
    setUser({ ...DEFAULT_GLOBAL_USER, studyStreakDays: 0 });
    setIsAuthenticated(false);
  }, []);

  const isDarkMode = themeMode === 'dark';
  const themeColors = isDarkMode ? DARK_COLORS : LIGHT_COLORS;
  const styles = useMemo(() => createStyles(themeColors), [themeColors]);

  const contextValue = useMemo(
    () => ({
      user,
      setUser,
      updateUserProfile,
      clearUserSession,
      isAuthenticated,
      setIsAuthenticated,
      themeMode,
      isDarkMode,
      themeColors,
      styles,
      setThemeMode,
      toggleTheme,
      isHydrated,
      appState,
      lastBackgroundAt,
      lastActiveRefreshAt,
      setLastActiveRefreshAt,
    }),
    [
      user,
      updateUserProfile,
      clearUserSession,
      isAuthenticated,
      themeMode,
      isDarkMode,
      themeColors,
      styles,
      setThemeMode,
      toggleTheme,
      isHydrated,
      appState,
      lastBackgroundAt,
      lastActiveRefreshAt,
    ]
  );

  return (
    <StudyMateContext.Provider value={contextValue}>
      {children}
    </StudyMateContext.Provider>
  );
}

// =================================================================
// SPRINT 04 – ANGGOTA 2: Secure Token Storage Helpers
// Menyimpan, mengambil, dan menghapus token menggunakan Expo SecureStore
// (BUKAN AsyncStorage, karena token adalah data kriptografis sensitif)
// =================================================================

/**
 * Simpan access token ke Expo SecureStore (encrypted on-device storage)
 */
const saveAccessToken = async (token) => {
  try {
    await SecureStore.setItemAsync(SECURE_KEYS.ACCESS_TOKEN, token);
    return true;
  } catch (e) {
    console.error('[SecureStore] Gagal menyimpan token:', e.message);
    return false;
  }
};

/**
 * Ambil access token dari SecureStore.
 * Mengembalikan string token atau null jika tidak ada / error.
 */
const getAccessToken = async () => {
  try {
    return await SecureStore.getItemAsync(SECURE_KEYS.ACCESS_TOKEN);
  } catch (e) {
    console.error('[SecureStore] Gagal mengambil token:', e.message);
    return null;
  }
};

/**
 * Hapus access token dari SecureStore (dipanggil saat logout).
 */
const deleteAccessToken = async () => {
  try {
    await SecureStore.deleteItemAsync(SECURE_KEYS.ACCESS_TOKEN);
    return true;
  } catch (e) {
    console.error('[SecureStore] Gagal menghapus token:', e.message);
    return false;
  }
};

/**
 * Simpan data user ke SecureStore (nama, email, id)
 */
const saveUserData = async (userData) => {
  try {
    await SecureStore.setItemAsync(SECURE_KEYS.USER_DATA, JSON.stringify(userData));
    return true;
  } catch (e) {
    console.error('[SecureStore] Gagal menyimpan user data:', e.message);
    return false;
  }
};

/**
 * Ambil data user dari SecureStore.
 * Mengembalikan objek user atau null.
 */
const getUserData = async () => {
  try {
    const raw = await SecureStore.getItemAsync(SECURE_KEYS.USER_DATA);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('[SecureStore] Gagal mengambil user data:', e.message);
    return null;
  }
};

/**
 * Hapus semua data user dari SecureStore (dipanggil saat logout).
 */
const deleteUserData = async () => {
  try {
    await SecureStore.deleteItemAsync(SECURE_KEYS.USER_DATA);
    return true;
  } catch (e) {
    return false;
  }
};

// =================================================================
// WEEK 7 – DEVICE SENSORS & SMART MATERIAL SCANNER HELPERS
// Anggota 1: Camera & Permission Integration
// Anggota 2: Persistent Local Storage for Scanned Material Photos
// Anggota 3: Accelerometer Shake Detection & Haptic Feedback
// =================================================================

/**
 * persistImageAsync:
 * Anggota 2 – Menyimpan foto hasil scan kamera ke direktori dokumen lokal perangkat.
 * File yang disimpan di documentDirectory bersifat permanen (tidak dibersihkan oleh OS)
 * dan dapat diakses kapan saja secara offline meskipun aplikasi ditutup.
 */
const persistImageAsync = async (sourceUri) => {
  if (!sourceUri) return null;
  try {
    const docDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    // Jika foto sudah berada di documentDirectory, langsung kembalikan tanpa menyalin ulang
    if (FileSystem.documentDirectory && sourceUri.startsWith(FileSystem.documentDirectory)) {
      return sourceUri;
    }
    const filename = `studymate_scan_${Date.now()}.jpg`;
    if (docDir) {
      const destinationUri = `${docDir}${filename}`;
      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });
      return destinationUri;
    }
    return sourceUri;
  } catch (e) {
    console.warn('[WEEK 7] Gagal menyalin foto ke documentDirectory, menggunakan URI fallback:', e.message);
    return sourceUri;
  }
};

/**
 * normalizeMaterialItem:
 * WEEK 12 FIX: Menyamakan format objek materi dari backend PHP (snake_case: photo_uri, file_type, dll.)
 * dan state lokal/AsyncStorage (camelCase: imageUri, fileType, dll.) agar gambar hasil scan/foto
 * tidak pernah hilang saat refresh data atau pergantian tema.
 */
const normalizeMaterialItem = (m, existingLocal = null) => {
  if (!m) return m;
  const resolvedImageUri =
    m.imageUri || m.photo_uri || existingLocal?.imageUri || existingLocal?.photo_uri || null;
  const resolvedCourseName = m.courseName || m.course_name || existingLocal?.courseName || 'Mata Kuliah';
  const resolvedMeetingNum = m.meetingNumber ?? m.meeting_number ?? existingLocal?.meetingNumber ?? 1;
  const resolvedMeetingTopic = m.meetingTopic || m.meeting_topic || existingLocal?.meetingTopic || '';
  const resolvedFileType = m.fileType || m.file_type || existingLocal?.fileType || (resolvedImageUri ? 'SCAN' : 'PDF');
  const resolvedUserNotes = m.userNotes ?? m.user_notes ?? existingLocal?.userNotes ?? '';

  return {
    ...existingLocal,
    ...m,
    id: m.id ?? existingLocal?.id,
    title: m.title || existingLocal?.title || 'Materi Kuliah',
    courseId: m.courseId ?? m.course_id ?? existingLocal?.courseId ?? null,
    courseName: resolvedCourseName,
    meetingNumber: resolvedMeetingNum,
    meetingTopic: resolvedMeetingTopic,
    fileType: resolvedFileType,
    fileName: m.fileName || m.file_name || existingLocal?.fileName || '',
    fileSize: m.fileSize || m.file_size || existingLocal?.fileSize || '',
    imageUri: resolvedImageUri,
    photo_uri: resolvedImageUri,
    isStudied: m.isStudied ?? Boolean(m.is_studied),
    isScanned: m.isScanned ?? Boolean(m.is_scanned) ?? Boolean(resolvedImageUri),
    userNotes: resolvedUserNotes,
    dateAdded: m.dateAdded || (m.created_at ? String(m.created_at).split(' ')[0] : existingLocal?.dateAdded || ''),
    summary:
      m.summary ||
      existingLocal?.summary ||
      `Ringkasan materi ${m.title || ''} untuk mata kuliah ${resolvedCourseName} pertemuan ke-${resolvedMeetingNum}.`,
    keyPoints:
      m.keyPoints ||
      existingLocal?.keyPoints || [
        `Pembahasan utama: ${resolvedMeetingTopic || m.title || 'Materi Perkuliahan'}.`,
        resolvedUserNotes ? `Catatan: ${resolvedUserNotes}` : 'Siap untuk dipelajari.',
      ],
    quiz: m.quiz || existingLocal?.quiz || [],
  };
};

/**
 * mergeServerAndLocalMaterials:
 * Menggabungkan materi dari server dengan cache lokal agar imageUri foto scan
 * serta materi scan offline-only tidak pernah terhapus saat sinkronisasi.
 */
const mergeServerAndLocalMaterials = (serverMaterials = [], currentMaterials = [], cachedMaterials = []) => {
  const localMap = new Map();
  [...cachedMaterials, ...currentMaterials].forEach((item) => {
    if (item && item.id !== undefined && item.id !== null) {
      localMap.set(String(item.id), item);
    }
  });

  const normalizedServer = (serverMaterials || []).map((srv) =>
    normalizeMaterialItem(srv, localMap.get(String(srv.id)) || null)
  );
  const serverIds = new Set(normalizedServer.map((item) => String(item.id)));

  // Pertahankan materi scan lokal yang belum tersinkron ke server (id prefix 'scan_' atau 'mat_')
  const localOnly = [...currentMaterials, ...cachedMaterials]
    .filter((item) => {
      if (!item || !item.id) return false;
      const idStr = String(item.id);
      return !serverIds.has(idStr) && (idStr.startsWith('scan_') || idStr.startsWith('mat_'));
    })
    .reduce((acc, item) => {
      if (!acc.some((x) => String(x.id) === String(item.id))) {
        acc.push(normalizeMaterialItem(item));
      }
      return acc;
    }, []);

  return [...localOnly, ...normalizedServer];
};

/**
 * triggerShakeFeedback:
 * Anggota 3 – Memberikan feedback getaran singkat saat goyangan perangkat terdeteksi.
 * Menggunakan expo-haptics dengan fallback React Native Vibration.
 */
const triggerShakeFeedback = async () => {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    try {
      Vibration.vibrate(150);
    } catch { }
  }
};

// =================================================================
// WEEK 6 – ANGGOTA 1: REUSABLE API ERROR HANDLER & CLIENT
// Menangani: HTTP 2xx, 4xx, 5xx, Network Error, Timeout, Invalid JSON
// =================================================================

/**
 * getFriendlyErrorMessage:
 * Memetakan kode status HTTP dan kondisi error ke pesan bahasa Indonesia yang ramah pengguna.
 * Menghindari pesan teknis mentah atau stack trace yang membingungkan mahasiswa.
 */
const getFriendlyErrorMessage = (status, responseData, errorType) => {
  // Jika backend mengembalikan pesan error kustom dalam JSON (misal { success: false, message: "..." })
  if (responseData && responseData.message) {
    return responseData.message;
  }
  if (errorType === 'TIMEOUT') {
    return 'Server membutuhkan waktu terlalu lama untuk merespons (Request Timeout). Silakan coba beberapa saat lagi.';
  }
  if (errorType === 'NETWORK' || errorType === 'OFFLINE') {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda dan pastikan server XAMPP sedang aktif.';
  }
  if (errorType === 'PARSE_ERROR') {
    return 'Respons server tidak sesuai format yang diharapkan (Invalid JSON format).';
  }

  switch (status) {
    case 400:
      return 'Permintaan tidak valid (Bad Request). Silakan periksa kembali data Anda.';
    case 401:
      return 'Sesi login telah berakhir atau tidak sah. Silakan login kembali.';
    case 403:
      return 'Akses ditolak. Anda tidak memiliki izin untuk melihat atau mengubah data ini.';
    case 404:
      return 'Layanan atau data yang diminta tidak ditemukan di server (404 Not Found).';
    case 408:
      return 'Waktu permintaan habis (Request Timeout).';
    case 409:
      return 'Terjadi konflik data (misalnya email sudah terdaftar dalam sistem).';
    case 422:
      return 'Validasi input gagal. Pastikan seluruh kolom terisi dengan format yang benar.';
    case 500:
      return 'Terjadi masalah pada server backend. Silakan coba beberapa saat lagi (500 Internal Error).';
    case 502:
      return 'Gateway server mengalami gangguan (502 Bad Gateway). Periksa web server Apache.';
    case 503:
      return 'Layanan server sedang tidak tersedia atau dalam pemeliharaan (503 Service Unavailable).';
    case 504:
      return 'Gateway server kehabisan waktu respons (504 Gateway Timeout).';
    default:
      return `Terjadi kesalahan saat berkomunikasi dengan server (Status: ${status || 'Unknown'}).`;
  }
};

/**
 * requestApi:
 * Fungsi reusable utama untuk menangani semua request API di StudyMate.
 * - Otomatis menambahkan header Content-Type & Accept
 * - Otomatis menyertakan Bearer Token jika requiresAuth=true
 * - Membatasi request dengan AbortController timeout (default: 10000ms)
 * - Melakukan parsing JSON yang aman dengan proteksi terhadap HTML output
 * - Mengembalikan objek terstruktur: { ok, status, data, error, isTimeout, isOffline }
 */
const requestApi = async (endpoint, options = {}) => {
  const {
    method = 'GET',
    body = null,
    requiresAuth = true,
    timeoutMs = 10000,
    headers: customHeaders = {},
  } = options;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;
  console.log(`[API REQUEST] ➜ ${method} ${url}`);

  try {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...customHeaders,
    };

    if (requiresAuth) {
      const token = await getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const fetchConfig = {
      method,
      headers,
      signal: controller.signal,
    };

    if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      fetchConfig.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const response = await fetch(url, fetchConfig);
    const rawText = await response.text();
    console.log(`[API RESPONSE] ◀ HTTP ${response.status} | Body length: ${rawText.length}`);

    let data = null;
    let parseFailed = false;
    try {
      data = JSON.parse(rawText);
    } catch {
      parseFailed = true;
      console.warn('[API] Non-JSON response received:', rawText.substring(0, 200));
    }

    if (parseFailed) {
      return {
        ok: false,
        status: response.status,
        data: null,
        error: getFriendlyErrorMessage(response.status, null, 'PARSE_ERROR'),
        isTimeout: false,
        isOffline: false,
        rawText: rawText.substring(0, 300),
      };
    }

    if (!response.ok) {
      const friendlyError = getFriendlyErrorMessage(response.status, data);
      return {
        ok: false,
        status: response.status,
        data,
        error: friendlyError,
        isTimeout: false,
        isOffline: false,
      };
    }

    return {
      ok: true,
      status: response.status,
      data,
      error: null,
      isTimeout: false,
      isOffline: false,
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn(`[API TIMEOUT] Request ke ${url} melebihi batas ${timeoutMs}ms`);
      return {
        ok: false,
        status: 408,
        data: null,
        error: getFriendlyErrorMessage(408, null, 'TIMEOUT'),
        isTimeout: true,
        isOffline: false,
      };
    }

    console.warn(`[API NETWORK ERROR] Gagal menghubungi ${url}:`, err.message);
    return {
      ok: false,
      status: 0,
      data: null,
      error: getFriendlyErrorMessage(0, null, 'NETWORK'),
      isTimeout: false,
      isOffline: true,
    };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Backward compatibility helpers yang membungkus requestApi
 */
const apiPost = (endpoint, body) => requestApi(endpoint, { method: 'POST', body, requiresAuth: false });
const apiPostAuth = (endpoint, body = {}) => requestApi(endpoint, { method: 'POST', body, requiresAuth: true });
const apiGetAuth = (endpoint) => requestApi(endpoint, { method: 'GET', requiresAuth: true });

// =================================================================
// 2. INITIAL SEED DATA (MAHASISWA REALISTIS)
// =================================================================
const INITIAL_COURSES = [
  {
    id: 'crs_1',
    code: 'IF3101',
    name: 'Pemrograman Mobile',
    lecturer: 'Dr. Ir. Hendra Wijaya, M.Kom',
    day: 'Senin',
    time: '08:00 - 10:30',
    room: 'Lab Komputasi 3',
    sks: 3,
    color: '#4F46E5',
  },
  {
    id: 'crs_2',
    code: 'IF3102',
    name: 'Basis Data Lanjut',
    lecturer: 'Prof. Sri Rahayu, Ph.D',
    day: 'Selasa',
    time: '10:45 - 13:15',
    room: 'R. Seminar 204',
    sks: 3,
    color: '#0EA5E9',
  },
  {
    id: 'crs_3',
    code: 'IF3103',
    name: 'Kecerdasan Buatan (AI)',
    lecturer: 'Budi Santoso, S.T., M.Sc',
    day: 'Rabu',
    time: '13:30 - 16:00',
    room: 'Gd. Fasilkom 301',
    sks: 3,
    color: '#8B5CF6',
  },
  {
    id: 'crs_4',
    code: 'IF3104',
    name: 'Rekayasa Perangkat Lunak',
    lecturer: 'Dewi Lestari, M.T',
    day: 'Kamis',
    time: '08:00 - 10:30',
    room: 'Ruang Teori 102',
    sks: 3,
    color: '#10B981',
  },
];

const INITIAL_MATERIALS = [
  {
    id: 'mat_1',
    courseId: 'crs_1',
    courseName: 'Pemrograman Mobile',
    meetingNumber: 1,
    meetingTopic: 'Pengenalan React Native & Expo Ecosystem',
    title: 'Modul 1: React Native Architecture & Setup',
    fileType: 'PDF',
    fileName: 'Modul_01_ReactNative_Setup.pdf',
    fileSize: '4.2 MB',
    dateAdded: '2026-10-12',
    isStudied: true,
    userNotes: 'Catatan penting: Jangan lupa gunakan Bun atau npm yang kompatibel dengan React 19. Expo Go sangat memudahkan live testing via QR Code.',
    summary: 'Materi ini membahas fundamental arsitektur React Native (JavaScript Thread, Native Bridge, dan Fabric Renderer). Menjelaskan perbedaan pengembangan native vs cross-platform, instalasi CLI, serta keunggulan Expo Go dalam mempercepat prototyping aplikasi mobile tanpa kompilasi native yang berat.',
    keyPoints: [
      'React Native menggunakan konsep declarative UI dengan komponen native di iOS & Android.',
      'Expo Go mengemas dependensi native siap pakai sehingga tidak butuh Xcode/Android Studio saat tahap belajar dasar.',
      'JSX mengizinkan penulisan sintaks mirip HTML di dalam kode JavaScript murni.',
      'State & Props adalah fondasi manajemen data komponen dalam React.',
    ],
    quiz: [
      {
        question: 'Apa fungsi utama Fabric Renderer di arsitektur modern React Native?',
        options: ['Mengubah file PDF menjadi teks', 'Melakukan render UI secara efisien langsung ke komponen native', 'Mengkompresi gambar kamera', 'Menyimpan database lokal SQLite'],
        correctIndex: 1,
        explanation: 'Fabric renderer mengoptimalkan komunikasi antara JavaScript thread dan native view thread sehingga perpindahan UI terasa instan 60 FPS.',
      },
      {
        question: 'Kapan sebaiknya menggunakan Expo Go dibanding Bare React Native?',
        options: ['Saat membutuhkan custom library C++ native tingkat lanjut', 'Untuk prototyping cepat dan belajar tanpa konfigurasi native yang rumit', 'Ketika tidak memiliki koneksi internet sama sekali', 'Saat membuat aplikasi sistem operasi baru'],
        correctIndex: 1,
        explanation: 'Expo Go dirancang agar mahasiswa langsung fokus ke logika aplikasi tanpa pusing konfigurasi Gradle atau CocoaPods.',
      },
    ],
  },
  {
    id: 'mat_2',
    courseId: 'crs_1',
    courseName: 'Pemrograman Mobile',
    meetingNumber: 2,
    meetingTopic: 'Komponen UI, Flexbox & State Management',
    title: 'Slide Kuliah: Flexbox Responsive & State React',
    fileType: 'PPT',
    fileName: 'Pertemuan_2_Flexbox_State.pptx',
    fileSize: '12.8 MB',
    dateAdded: '2026-10-19',
    isStudied: true,
    userNotes: 'Ingat! default flexDirection di React Native adalah "column", bukan "row" seperti di CSS web standar.',
    summary: 'Membahas perancangan layout responsif mobile menggunakan Flexbox. Fokus pada properti alignItems, justifyContent, flexWrap, serta pengelolaan State lokal dengan React Hook useState dan useEffect untuk siklus hidup komponen.',
    keyPoints: [
      'Default flexDirection pada React Native adalah column (vertikal).',
      'justifyContent mengatur perataan sepanjang main axis.',
      'alignItems mengatur perataan tegak lurus terhadap cross axis.',
      'useState memicu re-render UI setiap kali setter function dipanggil dengan state baru.',
    ],
    quiz: [
      {
        question: 'Apa nilai default dari flexDirection di React Native?',
        options: ['row', 'column', 'row-reverse', 'grid'],
        correctIndex: 1,
        explanation: 'Berbeda dari CSS web yang default-nya row, React Native secara default berorientasi vertikal (column) sesuai layar smartphone.',
      },
    ],
  },
  {
    id: 'mat_3',
    courseId: 'crs_1',
    courseName: 'Pemrograman Mobile',
    meetingNumber: 3,
    meetingTopic: 'Navigasi Antar Halaman & Async Storage',
    title: 'Hands-on: React Navigation & Offline Persistence',
    fileType: 'PDF',
    fileName: 'Modul_03_AsyncStorage_BottomTabs.pdf',
    fileSize: '3.5 MB',
    dateAdded: '2026-10-26',
    isStudied: false,
    userNotes: 'Perlu latihan ulang: cara serialisasi JSON.stringify dan JSON.parse saat menyimpan array object ke AsyncStorage.',
    summary: 'Mempelajari navigasi multi-layar (Stack Navigation, Bottom Tab Navigation) dan teknik penyimpanan offline-first menggunakan AsyncStorage. Mengupas siklus simpan-ambil data user secara asinkron.',
    keyPoints: [
      'AsyncStorage hanya dapat menyimpan data dalam format String nilai tunggal (gunakan JSON.stringify).',
      'Bottom Tab Navigation memberikan akses cepat ke 4-5 menu utama aplikasi seluler.',
      'Gunakan try-catch block untuk menangani error saat I/O AsyncStorage.',
    ],
    quiz: [
      {
        question: 'Tipe data apa yang didukung langsung oleh AsyncStorage React Native?',
        options: ['Array murni', 'String murni', 'Binary Buffer murni', 'Boolean murni'],
        correctIndex: 1,
        explanation: 'AsyncStorage berbasis key-value string. Object atau array harus dikonversi via JSON.stringify() terlebih dahulu.',
      },
    ],
  },
  {
    id: 'mat_4',
    courseId: 'crs_2',
    courseName: 'Basis Data Lanjut',
    meetingNumber: 1,
    meetingTopic: 'Query Optimization & Indexing B-Tree',
    title: 'Slide: Konsep Indexing & Execution Plan',
    fileType: 'PPT',
    fileName: 'Pertemuan1_Database_Indexing.pptx',
    fileSize: '8.4 MB',
    dateAdded: '2026-10-13',
    isStudied: true,
    userNotes: 'Catatan dosen: Indeks mempercepat SELECT namun memperlambat INSERT/UPDATE karena pohon indeks harus direorganisasi.',
    summary: 'Ringkasan mengenai struktur data B-Tree pada RDBMS (PostgreSQL/MySQL), cara membaca Query Execution Plan (EXPLAIN ANALYZE), dan strategi memilih kolom untuk composite indexing.',
    keyPoints: [
      'Clustered Index menentukan urutan fisik penyimpanan data pada disk.',
      'Non-clustered Index membuat pointer penunjuk ke lokasi data aktual.',
      'EXPLAIN ANALYZE digunakan untuk melihat estimasi cost vs actual runtime eksekusi query.',
    ],
    quiz: [
      {
        question: 'Apa dampak penambahan terlalu banyak indeks pada tabel database?',
        options: ['Operasi SELECT menjadi sangat lambat', 'Operasi INSERT dan UPDATE membutuhkan waktu lebih lama', 'Database kehilangan data secara acak', 'Ukuran disk berkurang 50%'],
        correctIndex: 1,
        explanation: 'Setiap operasi penulisan (INSERT/UPDATE/DELETE) mewajibkan database memperbarui semua pohon indeks terkait.',
      },
    ],
  },
  {
    id: 'mat_5',
    courseId: 'crs_3',
    courseName: 'Kecerdasan Buatan (AI)',
    meetingNumber: 2,
    meetingTopic: 'Heuristic Search & Algoritma A*',
    title: 'Catatan Kuliah: A* Search vs Dijkstra Algorithm',
    fileType: 'DOC',
    fileName: 'Catatan_Pribadi_Algoritma_A_Star.txt',
    fileSize: '145 KB',
    dateAdded: '2026-10-20',
    isStudied: false,
    userNotes: 'Rumus f(n) = g(n) + h(n). g(n) = cost riil dari start ke n, h(n) = estimasi heuristik ke tujuan.',
    summary: 'Komparasi algoritma pencarian rute terpendek. Algoritma A* menggunakan fungsi evaluasi f(n) = g(n) + h(n) di mana h(n) harus admissible (tidak pernah overestimasi biaya ke target) agar menjamin solusi optimal.',
    keyPoints: [
      'Algoritma Dijkstra adalah kasus khusus dari A* di mana nilai heuristik h(n) bernilai 0.',
      'Heuristik admissible menjamin A* selalu menemukan jalur terpendek pertama kali.',
      'A* banyak diaplikasikan dalam game development, GPS navigasi, dan robotika pathfinding.',
    ],
    quiz: [
      {
        question: 'Apa syarat agar fungsi heuristik h(n) disebut Admissible?',
        options: ['h(n) harus selalu bernilai negatif', 'h(n) tidak boleh melebihi biaya riil sebenarnya ke tujuan', 'h(n) harus sama dengan nol di semua node', 'h(n) harus dihitung dengan machine learning'],
        correctIndex: 1,
        explanation: 'Jika h(n) tidak pernah mengestimasi lebih tinggi dari jarak sebenarnya, maka rute terpendek dijamin ditemukan.',
      },
    ],
  },
];

const INITIAL_TASKS = [
  {
    id: 'tsk_1',
    courseId: 'crs_1',
    courseName: 'Pemrograman Mobile',
    title: 'Tugas 1: Bangun UI Aplikasi StudyMate',
    deadline: '2026-11-06',
    priority: 'Tinggi',
    completed: false,
    description: 'Selesaikan layout dashboard, navigasi tab, dan modularisasi modal AI Assistant.',
  },
  {
    id: 'tsk_2',
    courseId: 'crs_2',
    courseName: 'Basis Data Lanjut',
    title: 'Praktikum SQL: Analisis Indexing EXPLAIN',
    deadline: '2026-11-08',
    priority: 'Sedang',
    completed: true,
    description: 'Buat laporan perbandingan waktu eksekusi query sebelum dan sesudah dibuatkan B-Tree Index.',
  },
  {
    id: 'tsk_3',
    courseId: 'crs_3',
    courseName: 'Kecerdasan Buatan (AI)',
    title: 'Resume Paper: Large Language Models for Education',
    deadline: '2026-11-12',
    priority: 'Rendah',
    completed: false,
    description: 'Buat resume 2 halaman tentang penerapan generative AI untuk ringkasan materi otomatis.',
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif_1',
    title: 'Jadwal Kuliah Hari Ini!',
    message: 'Mata Kuliah Pemrograman Mobile (Pertemuan 3) dimulai pukul 08:00 WIB di Lab Komputasi 3.',
    time: '30 menit yang lalu',
    read: false,
    type: 'class',
  },
  {
    id: 'notif_2',
    title: 'Materi Belum Dibaca ⚠️',
    message: 'Kamu belum membaca materi "Hands-on: React Navigation & Offline Persistence". Klik untuk pelajari.',
    time: '2 jam yang lalu',
    read: false,
    type: 'material',
  },
  {
    id: 'notif_3',
    title: 'Deadline Tugas H-4',
    message: 'Tugas 1: Bangun UI Aplikasi StudyMate tenggat tanggal 06 November 2026.',
    time: 'Kemarin',
    read: true,
    type: 'task',
  },
];

// =================================================================
// 3. REUSABLE ATOMIC & MOLECULAR UI COMPONENTS
// =================================================================

// Reusable Header Component with Safe Status Bar Handling (Anggota 1)
// WEEK 13 – ANGGOTA 2: React.memo untuk mencegah re-render saat props tidak berubah
const AppHeader = React.memo(({ title, subtitle, onOpenNotif, unreadCount, onOpenScheduleUpload }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerTextGroup}>
        <Text style={styles.headerSubtitle} numberOfLines={1}>
          {subtitle || 'Halo Mahasiswa! 👋'}
        </Text>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title || 'StudyMate'}
        </Text>
      </View>
      <View style={styles.headerActions}>
        {onOpenScheduleUpload && (
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={onOpenScheduleUpload}
            accessibilityLabel="Unggah Jadwal Kuliah"
            activeOpacity={0.7}
          >
            <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.headerIconButton}
          onPress={onOpenNotif}
          accessibilityLabel="Pusat Notifikasi"
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.textPrimary} />
          {unreadCount > 0 && (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});

// Reusable Badge Chip
const Badge = React.memo(({ label, color, bg, icon }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={[styles.badgeContainer, { backgroundColor: bg || COLORS.primaryLight }]}>
      {icon && <Ionicons name={icon} size={11} color={color || COLORS.primary} style={{ marginRight: 4 }} />}
      <Text style={[styles.badgeText, { color: color || COLORS.primary }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
});

// Dynamic Stat Card for Dashboard (Anggota 1)
const StatCard = React.memo(({ title, value, subtitle, icon, iconColor, bgColor, cardWidth }) => {
  const { styles } = useStudyMate();
  return (
    <View style={[styles.statCard, { width: cardWidth, borderLeftColor: iconColor, borderLeftWidth: 4 }]}>
      <View style={[styles.statIconBox, { backgroundColor: bgColor }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.statContentCol}>
        <Text style={styles.statValue} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.statTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.statSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

// Material Card Component (Anggota 2 & Week 7 Upgrade)
// WEEK 13 – ANGGOTA 2: React.memo untuk optimasi daftar materi
const MaterialCard = React.memo(({
  material,
  onPress,
  onToggleStudied,
  onOpenAi,
  onOpenNotes,
  onDelete,
  onPreviewImage,
}) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  const resolvedImageUri = material?.imageUri || material?.photo_uri || null;
  const getFileBadge = (type) => {
    switch (type) {
      case 'SCAN':
        return { color: COLORS.violet, bg: COLORS.violetLight, icon: 'camera' };
      case 'PDF':
        return { color: COLORS.rose, bg: COLORS.roseLight, icon: 'document-text' };
      case 'PPT':
        return { color: COLORS.amber, bg: COLORS.amberLight, icon: 'easel' };
      case 'DOC':
      default:
        return { color: COLORS.secondary, bg: COLORS.secondaryLight, icon: 'newspaper' };
    }
  };

  const badgeInfo = getFileBadge(material.fileType);

  return (
    <View style={styles.materialCard}>
      {/* Top Meta Header */}
      <View style={styles.materialCardTop}>
        <View style={styles.materialMetaRow}>
          <Badge
            label={material.fileType === 'SCAN' ? 'SCAN HP' : material.fileType}
            color={badgeInfo.color}
            bg={badgeInfo.bg}
            icon={badgeInfo.icon}
          />
          <Badge
            label={`Pertemuan ${material.meetingNumber}`}
            color={COLORS.textSecondary}
            bg={COLORS.inputBackground}
          />
          <Text style={styles.materialCourseTag} numberOfLines={1}>
            {material.courseName}
          </Text>
        </View>

        {/* Studied Toggle Button */}
        <TouchableOpacity
          onPress={() => onToggleStudied(material.id)}
          style={styles.checkCircleButton}
          accessibilityLabel="Tandai Sudah Dipelajari"
          activeOpacity={0.7}
        >
          <Ionicons
            name={material.isStudied ? 'checkmark-circle' : 'ellipse-outline'}
            size={24}
            color={material.isStudied ? COLORS.emerald : COLORS.textMuted}
          />
        </TouchableOpacity>
      </View>

      {/* Main Material Title & Topic */}
      <TouchableOpacity activeOpacity={0.75} onPress={() => onPress(material)}>
        <Text style={styles.materialTitle} numberOfLines={2}>
          {material.title}
        </Text>
        <Text style={styles.materialTopicText} numberOfLines={1}>
          📌 {material.meetingTopic}
        </Text>
        <Text style={styles.materialFileMeta} numberOfLines={1}>
          {material.fileName} • {material.fileSize || 'Ukuran normal'}
        </Text>
      </TouchableOpacity>

      {/* WEEK 7 – Smart Material Scanner: Thumbnail Preview for Scanned Photos */}
      {resolvedImageUri && (
        <TouchableOpacity
          style={styles.materialPhotoThumbBox}
          onPress={() => (onPreviewImage ? onPreviewImage(material) : onPress(material))}
          activeOpacity={0.85}
        >
          <Image
            key={`${material.id}_${resolvedImageUri}`}
            source={{ uri: resolvedImageUri }}
            style={styles.materialPhotoThumbImage}
            resizeMode="cover"
          />
          <View style={styles.materialPhotoThumbOverlay}>
            <View style={styles.materialPhotoThumbBadge}>
              <Ionicons name="camera" size={12} color="#FFFFFF" />
              <Text style={styles.materialPhotoThumbBadgeText}>Hasil Scan Kamera</Text>
            </View>
            <View style={styles.materialPhotoExpandBtn}>
              <Ionicons name="expand-outline" size={14} color="#FFFFFF" />
              <Text style={styles.materialPhotoExpandText}>Buka Foto</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}

      {/* Action Footer */}
      <View style={styles.materialCardFooter}>
        {/* WEEK 7: Buka Foto Button jika ada foto scan */}
        {resolvedImageUri && (
          <TouchableOpacity
            style={styles.actionPillScan}
            onPress={() => onPreviewImage && onPreviewImage(material)}
            activeOpacity={0.7}
          >
            <Ionicons name="image-outline" size={13} color={COLORS.violet} />
            <Text style={styles.actionPillScanText}>Lihat Foto</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.actionPillAi}
          onPress={() => onOpenAi(material)}
          activeOpacity={0.7}
        >
          <Ionicons name="sparkles" size={13} color={COLORS.violet} />
          <Text style={styles.actionPillAiText}>StudyMate AI</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionPillNotes}
          onPress={() => onOpenNotes(material)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={material.userNotes ? 'document-text' : 'create-outline'}
            size={13}
            color={COLORS.primary}
          />
          <Text style={styles.actionPillNotesText}>
            {material.userNotes ? 'Lihat Catatan' : '+ Catatan'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionDeleteButton}
          onPress={() => onDelete(material.id)}
          activeOpacity={0.7}
          accessibilityLabel="Hapus Materi"
        >
          <Ionicons name="trash-outline" size={17} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

// Course Card Component (Anggota 2)
// WEEK 13 – ANGGOTA 2: React.memo untuk mencegah re-render kartu mata kuliah
const CourseCard = React.memo(({ course, materialCount, studiedCount, onPress }) => {
  const { styles } = useStudyMate();
  const progressPercent =
    materialCount > 0 ? Math.round((studiedCount / materialCount) * 100) : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.courseCard, { borderTopColor: course.color, borderTopWidth: 4 }]}
      onPress={() => onPress(course)}
    >
      <View style={styles.courseCardTop}>
        <View style={styles.courseMainInfo}>
          <View style={styles.courseBadgeRow}>
            <Text style={[styles.courseCodeBadge, { backgroundColor: course.color + '18', color: course.color }]}>
              {course.code}
            </Text>
            <Text style={styles.courseSksText}>{course.sks} SKS</Text>
          </View>
          <Text style={styles.courseNameText} numberOfLines={2}>
            {course.name}
          </Text>
          <Text style={styles.courseLecturerText} numberOfLines={1}>
            👨‍🏫 {course.lecturer}
          </Text>
        </View>

        <View style={styles.courseSchedulePill}>
          <Text style={styles.courseDayText}>{course.day}</Text>
          <Text style={styles.courseTimeText}>{course.time}</Text>
          <Text style={styles.courseRoomText} numberOfLines={1}>
            📍 {course.room}
          </Text>
        </View>
      </View>

      {/* Progress Bar Material Organizer */}
      <View style={styles.courseProgressContainer}>
        <View style={styles.courseProgressRow}>
          <Text style={styles.courseProgressLabel}>Progres Materi Terpelajari</Text>
          <Text style={styles.courseProgressValue}>
            {studiedCount}/{materialCount} ({progressPercent}%)
          </Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.min(100, Math.max(0, progressPercent))}%`, backgroundColor: course.color },
            ]}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
});

// Task Item Component (Anggota 2)
// WEEK 13 – ANGGOTA 2: React.memo untuk mencegah re-render item tugas
const TaskItem = React.memo(({ task, onToggle, onDelete }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={[styles.taskItemCard, task.completed && styles.taskItemCardCompleted]}>
      <TouchableOpacity
        style={styles.taskCheckboxTouch}
        onPress={() => onToggle(task.id)}
        accessibilityLabel="Selesaikan Tugas"
        activeOpacity={0.7}
      >
        <Ionicons
          name={task.completed ? 'checkmark-circle' : 'square-outline'}
          size={24}
          color={task.completed ? COLORS.emerald : COLORS.textMuted}
        />
      </TouchableOpacity>

      <View style={styles.taskDetailsCol}>
        <Text
          style={[
            styles.taskTitle,
            task.completed && styles.taskTitleCompleted,
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>
        <Text style={styles.taskCourseSubtitle} numberOfLines={1}>
          {task.courseName}
        </Text>
        {task.description ? (
          <Text style={styles.taskDescText} numberOfLines={1}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.taskMetaRow}>
          <Badge
            label={`Deadline: ${task.deadline}`}
            color={task.completed ? COLORS.textMuted : COLORS.rose}
            bg={task.completed ? COLORS.inputBackground : COLORS.roseLight}
            icon="calendar-outline"
          />
          <Badge
            label={`Prioritas: ${task.priority}`}
            color={
              task.priority === 'Tinggi'
                ? COLORS.rose
                : task.priority === 'Sedang'
                  ? COLORS.amber
                  : COLORS.emerald
            }
            bg={
              task.priority === 'Tinggi'
                ? COLORS.roseLight
                : task.priority === 'Sedang'
                  ? COLORS.amberLight
                  : COLORS.emeraldLight
            }
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.taskDeleteTouch}
        onPress={() => onDelete(task.id)}
        accessibilityLabel="Hapus Tugas"
        activeOpacity={0.7}
      >
        <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
      </TouchableOpacity>
    </View>
  );
});

// =================================================================
// WEEK 6 – ANGGOTA 2: UI STATE COMPONENTS (Loading, Success, Error, Empty, Offline)
// =================================================================

/**
 * OfflineBanner:
 * Indikator di bagian atas layar ketika perangkat tidak terhubung ke jaringan
 * atau server XAMPP tidak dapat dijangkau. Menyediakan tombol "Coba Lagi".
 */
const OfflineBanner = ({ isOffline, onRetry, isRetrying }) => {
  const { styles } = useStudyMate();
  if (!isOffline) return null;
  return (
    <View style={styles.offlineBannerContainer}>
      <Ionicons name="cloud-offline-outline" size={20} color="#D97706" />
      <View style={{ flex: 1, marginHorizontal: 10 }}>
        <Text style={styles.offlineBannerTitle}>Mode Offline Aktif</Text>
        <Text style={styles.offlineBannerSubtitle}>
          Koneksi server terputus. Menampilkan data dari penyimpanan lokal perangkat.
        </Text>
      </View>
      {onRetry && (
        <TouchableOpacity
          style={styles.offlineRetryButton}
          onPress={onRetry}
          disabled={isRetrying}
          activeOpacity={0.7}
        >
          {isRetrying ? (
            <ActivityIndicator size="small" color="#D97706" />
          ) : (
            <Text style={styles.offlineRetryText}>Cek Ulang</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

/**
 * ApiErrorCard:
 * Kondisi UI Error ketika request gagal, menampilkan pesan ramah pengguna
 * dan tombol "Coba Lagi" (Retry) untuk mengulang pengambilan data.
 */
const ApiErrorCard = ({ title = 'Gagal Memuat Data', message, onRetry, isRetrying }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={styles.apiErrorCardContainer}>
      <View style={styles.apiErrorIconCircle}>
        <Ionicons name="alert-circle-outline" size={32} color={COLORS.rose} />
      </View>
      <Text style={styles.apiErrorTitle}>{title}</Text>
      <Text style={styles.apiErrorMessage}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          style={styles.apiErrorRetryButton}
          onPress={onRetry}
          disabled={isRetrying}
          activeOpacity={0.8}
        >
          {isRetrying ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="refresh-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.apiErrorRetryText}>Coba Lagi</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

/**
 * InlineLoadingIndicator:
 * Kondisi UI Loading saat aplikasi sedang memproses atau mengambil data.
 */
const InlineLoadingIndicator = ({ message = 'Memuat data perkuliahan...' }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={styles.inlineLoadingContainer}>
      <ActivityIndicator size="small" color={COLORS.primary} />
      <Text style={styles.inlineLoadingText}>{message}</Text>
    </View>
  );
};

// Empty State View (Kondisi UI Empty: data kosong tetapi request berhasil)
const EmptyState = ({ title, subtitle, icon, actionText, onAction }) => {
  const { themeColors: COLORS, styles } = useStudyMate();
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name={icon || 'folder-open-outline'} size={36} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>
      {actionText && (
        <TouchableOpacity style={styles.emptyActionButton} onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.emptyActionText}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// =================================================================
// WEEK 10 – LocationScreen: Komponen React proper (bukan render func)
// Menerima semua state & handler dari StudyMateApp sebagai props.
// useRef dan useEffect dipanggil di dalam komponen ini (Rules of Hooks OK).
// =================================================================
function LocationScreen({
  scrollContentPaddingBottom,
  unreadNotifCount,
  onOpenNotif,
  locationPermStatus,
  currentLocation,
  isLocationLoading,
  locationError,
  reverseAddress,
  isGeocodingLoading,
  geofences,
  geofenceStatuses,
  isAddGeofenceVisible,
  newGeofenceName,
  newGeofenceRadius,
  onSetNewGeofenceName,
  onSetNewGeofenceRadius,
  onSetIsAddGeofenceVisible,
  onRequestPermission,
  onGetCurrentLocation,
  onAddGeofence,
  onDeleteGeofence,
  calculateDistance,
  apiUserId,
  onLoadGeofences,
  onStartLocationWatch,
  onStopLocationWatch,
}) {
  const { themeColors: COLORS, styles } = useStudyMate();
  // ── useRef untuk MapView (sah di dalam komponen React) ────────
  const mapRef = useRef(null);

  // ── useEffect: inisialisasi saat komponen mount ───────────────
  // Dijalankan ketika tab Lokasi dibuka (mount) dan dibersihkan saat unmount.
  // BATTERY OPTIMIZATION: watch position hanya aktif di tab ini.
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      if (!mounted) return;
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (!mounted) return;
        // Update permission status di parent via handler
        if (status === 'granted' && !currentLocation) {
          await onGetCurrentLocation();
        } else if (status !== 'granted') {
          // Trigger cek permission agar UI permission screen terupdate
          await onRequestPermission().catch(() => { });
        }
      } catch (_) { }
      if (apiUserId && mounted) {
        await onLoadGeofences(apiUserId);
      }
      if (mounted) await onStartLocationWatch();
    };
    init();
    return () => {
      mounted = false;
      onStopLocationWatch();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasLocation = currentLocation !== null;

  // ── Permission belum diberikan ────────────────────────────────
  if (locationPermStatus !== 'granted') {
    return (
      <ScrollView
        style={styles.screenContainer}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: scrollContentPaddingBottom }]}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title="Lokasi Belajar"
          subtitle="GPS, Peta & Area Studi"
          unreadCount={unreadNotifCount}
          onOpenNotif={onOpenNotif}
        />

        <View style={styles.locPermCard}>
          <View style={styles.locPermIconCircle}>
            <Ionicons name="location" size={36} color={COLORS.primary} />
          </View>
          <Text style={styles.locPermTitle}>Izin Lokasi Diperlukan</Text>
          <Text style={styles.locPermDesc}>
            StudyMate membutuhkan akses lokasi untuk menampilkan posisi kamu pada peta,
            mengetahui alamat sekitar, dan mendeteksi area kampus atau lokasi belajar yang ditentukan.
          </Text>
          <Text style={styles.locPermInfo}>
            Izin ini hanya digunakan selama aplikasi aktif (foreground). Lokasi tidak dipantau di latar belakang.
          </Text>

          {locationPermStatus === 'denied' && (
            <View style={styles.locPermDeniedBox}>
              <Ionicons name="warning-outline" size={16} color={COLORS.amber} />
              <Text style={styles.locPermDeniedText}>
                Izin ditolak. Buka Pengaturan HP → Aplikasi → StudyMate → Izin → Lokasi.
              </Text>
            </View>
          )}

          {locationError ? (
            <View style={[styles.locPermDeniedBox, { borderColor: COLORS.rose, backgroundColor: COLORS.roseLight }]}>
              <Ionicons name="alert-circle-outline" size={16} color={COLORS.rose} />
              <Text style={[styles.locPermDeniedText, { color: COLORS.rose }]}>{locationError}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.locPermGrantBtn}
            onPress={onRequestPermission}
            activeOpacity={0.8}
            disabled={isLocationLoading}
          >
            {isLocationLoading
              ? <ActivityIndicator size="small" color="#FFFFFF" />
              : <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
            }
            <Text style={styles.locPermGrantBtnText}>
              {isLocationLoading ? 'Memproses...' : 'Izinkan Akses Lokasi'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // ── Permission diberikan – tampilkan fitur penuh ──────────────
  return (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: scrollContentPaddingBottom }]}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
    >
      <AppHeader
        title="Lokasi Belajar"
        subtitle="GPS, Peta & Area Studi"
        unreadCount={unreadNotifCount}
        onOpenNotif={onOpenNotif}
      />

      {/* ── TASK 01: GPS LOCATION ─────────────────────── */}
      <View style={styles.locSectionCard}>
        <View style={styles.locSectionHeader}>
          <View style={[styles.locSectionIconCircle, { backgroundColor: COLORS.primaryLight }]}>
            <Ionicons name="navigate" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.locSectionTitle}>Lokasi Saat Ini</Text>
          <View style={[styles.locStatusPill, { backgroundColor: COLORS.emeraldLight }]}>
            <Ionicons name="checkmark-circle" size={12} color={COLORS.emerald} />
            <Text style={[styles.locStatusPillText, { color: COLORS.emerald }]}>GPS Aktif</Text>
          </View>
        </View>

        {isLocationLoading ? (
          <View style={styles.locLoadingRow}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.locLoadingText}>Mengambil lokasi GPS...</Text>
          </View>
        ) : null}

        {locationError && !isLocationLoading ? (
          <View style={styles.locErrorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={COLORS.rose} />
            <Text style={styles.locErrorText}>{locationError}</Text>
          </View>
        ) : null}

        {!hasLocation && !isLocationLoading && !locationError ? (
          <View style={styles.locEmptyState}>
            <Ionicons name="location-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.locEmptyText}>Lokasi belum diambil. Tekan "Perbarui Lokasi" untuk mulai.</Text>
          </View>
        ) : null}

        {hasLocation ? (
          <View style={styles.locCoordGrid}>
            <View style={styles.locCoordItem}>
              <Text style={styles.locCoordLabel}>Latitude</Text>
              <Text style={styles.locCoordValue}>{currentLocation.latitude.toFixed(6)}°</Text>
            </View>
            <View style={styles.locCoordDivider} />
            <View style={styles.locCoordItem}>
              <Text style={styles.locCoordLabel}>Longitude</Text>
              <Text style={styles.locCoordValue}>{currentLocation.longitude.toFixed(6)}°</Text>
            </View>
            <View style={styles.locCoordDivider} />
            <View style={styles.locCoordItem}>
              <Text style={styles.locCoordLabel}>Accuracy</Text>
              <Text style={styles.locCoordValue}>
                {currentLocation.accuracy ? `±${Math.round(currentLocation.accuracy)} m` : 'N/A'}
              </Text>
            </View>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.locRefreshBtn}
          onPress={onGetCurrentLocation}
          activeOpacity={0.8}
          disabled={isLocationLoading}
        >
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.locRefreshBtnText}>Perbarui Lokasi</Text>
        </TouchableOpacity>
      </View>

      {/* ── TASK 02: MAP ──────────────────────────────── */}
      <View style={styles.locSectionCard}>
        <View style={styles.locSectionHeader}>
          <View style={[styles.locSectionIconCircle, { backgroundColor: COLORS.secondaryLight }]}>
            <Ionicons name="map" size={18} color={COLORS.secondary} />
          </View>
          <Text style={styles.locSectionTitle}>Peta Lokasi</Text>
        </View>

        {!hasLocation ? (
          <View style={styles.locMapPlaceholder}>
            <Ionicons name="map-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.locMapPlaceholderText}>Ambil lokasi GPS terlebih dahulu untuk menampilkan peta.</Text>
          </View>
        ) : (
          <View>
            <View style={styles.locMapContainer}>
              <MapView
                ref={mapRef}
                style={styles.locMap}
                initialRegion={{
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                }}
                region={{
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                }}
                showsUserLocation={false}
                showsMyLocationButton={false}
                showsCompass
                loadingEnabled
              >
                <Marker
                  coordinate={{ latitude: currentLocation.latitude, longitude: currentLocation.longitude }}
                  title="Posisi Kamu"
                  description={`${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`}
                  pinColor={COLORS.primary}
                />

                {currentLocation.accuracy ? (
                  <Circle
                    center={{ latitude: currentLocation.latitude, longitude: currentLocation.longitude }}
                    radius={currentLocation.accuracy}
                    strokeColor="rgba(79,70,229,0.4)"
                    fillColor="rgba(79,70,229,0.08)"
                  />
                ) : null}

                {geofences.map((fence) => (
                  <React.Fragment key={fence.id}>
                    <Marker
                      coordinate={{ latitude: fence.latitude, longitude: fence.longitude }}
                      title={fence.name}
                      description={`Radius: ${fence.radius} m`}
                      pinColor={geofenceStatuses[fence.id] === 'inside' ? '#10B981' : '#F59E0B'}
                    />
                    <Circle
                      center={{ latitude: fence.latitude, longitude: fence.longitude }}
                      radius={fence.radius}
                      strokeColor={geofenceStatuses[fence.id] === 'inside' ? 'rgba(16,185,129,0.6)' : 'rgba(245,158,11,0.6)'}
                      fillColor={geofenceStatuses[fence.id] === 'inside' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.08)'}
                    />
                  </React.Fragment>
                ))}
              </MapView>
            </View>

            <TouchableOpacity
              style={styles.locCenterMapBtn}
              onPress={() => {
                if (mapRef.current && currentLocation) {
                  mapRef.current.animateToRegion({
                    latitude: currentLocation.latitude,
                    longitude: currentLocation.longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                  }, 500);
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="locate" size={16} color={COLORS.primary} />
              <Text style={styles.locCenterMapBtnText}>Pusatkan ke Lokasi Saya</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ── TASK 03A: REVERSE GEOCODING ───────────────── */}
      <View style={styles.locSectionCard}>
        <View style={styles.locSectionHeader}>
          <View style={[styles.locSectionIconCircle, { backgroundColor: COLORS.accentLight }]}>
            <Ionicons name="pin" size={18} color={COLORS.accent} />
          </View>
          <Text style={styles.locSectionTitle}>Alamat Saat Ini</Text>
          {isGeocodingLoading ? (
            <ActivityIndicator size="small" color={COLORS.accent} style={{ marginLeft: 8 }} />
          ) : null}
        </View>

        {!hasLocation && !isGeocodingLoading ? (
          <Text style={styles.locEmptyInlineText}>Ambil lokasi GPS untuk melihat alamat.</Text>
        ) : null}

        {hasLocation && !reverseAddress && !isGeocodingLoading ? (
          <View style={styles.locErrorBox}>
            <Ionicons name="wifi-outline" size={15} color={COLORS.textMuted} />
            <Text style={[styles.locErrorText, { color: COLORS.textSecondary }]}>
              Alamat tidak dapat ditemukan. Pastikan koneksi internet aktif.
            </Text>
          </View>
        ) : null}

        {reverseAddress ? (
          <View style={styles.locAddressBox}>
            {reverseAddress.name && reverseAddress.name !== reverseAddress.street ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="business-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>{reverseAddress.name}</Text>
              </View>
            ) : null}
            {reverseAddress.street ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="trail-sign-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>{reverseAddress.street}</Text>
              </View>
            ) : null}
            {reverseAddress.district ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="grid-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>{reverseAddress.district}</Text>
              </View>
            ) : null}
            {reverseAddress.city ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="storefront-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>{reverseAddress.city}</Text>
              </View>
            ) : null}
            {reverseAddress.region ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="map-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>{reverseAddress.region}</Text>
              </View>
            ) : null}
            {reverseAddress.postalCode ? (
              <View style={styles.locAddressRow}>
                <Ionicons name="mail-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locAddressValue}>Kode Pos: {reverseAddress.postalCode}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* ── TASK 03B: GEOFENCING ──────────────────────── */}
      <View style={styles.locSectionCard}>
        <View style={styles.locSectionHeader}>
          <View style={[styles.locSectionIconCircle, { backgroundColor: COLORS.amberLight }]}>
            <Ionicons name="radio-button-on" size={18} color={COLORS.amber} />
          </View>
          <Text style={styles.locSectionTitle}>Area Studi (Geofencing)</Text>
        </View>

        <Text style={styles.locGeofenceDesc}>
          Tambahkan area kampus atau lokasi belajar. Aplikasi akan mendeteksi ketika kamu memasuki atau meninggalkan area tersebut.
        </Text>

        {geofences.length === 0 ? (
          <View style={styles.locEmptyState}>
            <Ionicons name="radio-button-off-outline" size={28} color={COLORS.textMuted} />
            <Text style={styles.locEmptyText}>Belum ada area yang ditambahkan.</Text>
          </View>
        ) : (
          geofences.map((fence) => {
            const status = geofenceStatuses[fence.id];
            const isInside = status === 'inside';
            const distText = currentLocation
              ? `${Math.round(calculateDistance(currentLocation.latitude, currentLocation.longitude, fence.latitude, fence.longitude))} m dari titik pusat`
              : 'Ambil lokasi untuk melihat jarak';
            return (
              <View key={fence.id} style={[styles.locGeofenceItem, isInside && styles.locGeofenceItemActive]}>
                <View style={styles.locGeofenceItemLeft}>
                  <View style={[styles.locGeofenceStatusDot, { backgroundColor: isInside ? COLORS.emerald : COLORS.textMuted }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.locGeofenceName}>{fence.name}</Text>
                    <Text style={styles.locGeofenceInfo}>Radius: {fence.radius} m · {distText}</Text>
                    <View style={[styles.locGeofenceStatusPill, { backgroundColor: isInside ? COLORS.emeraldLight : COLORS.inputBackground }]}>
                      <Text style={[styles.locGeofenceStatusText, { color: isInside ? COLORS.emerald : COLORS.textMuted }]}>
                        {status === 'inside' ? '✓ Di Dalam Area' : status === 'outside' ? '✗ Di Luar Area' : '— Belum Diperiksa'}
                      </Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Hapus Area', `Hapus area "${fence.name}"?`, [
                      { text: 'Batal', style: 'cancel' },
                      { text: 'Hapus', style: 'destructive', onPress: () => onDeleteGeofence(fence.id) },
                    ])
                  }
                  style={styles.locGeofenceDeleteBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.rose} />
                </TouchableOpacity>
              </View>
            );
          })
        )}

        {isAddGeofenceVisible ? (
          <View style={styles.locAddGeofenceForm}>
            <Text style={styles.locAddGeofenceFormTitle}>Area Baru</Text>
            <TextInput
              style={styles.locGeofenceInput}
              placeholder="Nama area (cth: Kampus, Perpustakaan)"
              placeholderTextColor={COLORS.textMuted}
              value={newGeofenceName}
              onChangeText={onSetNewGeofenceName}
              maxLength={50}
            />
            <TextInput
              style={styles.locGeofenceInput}
              placeholder="Radius (meter, cth: 200)"
              placeholderTextColor={COLORS.textMuted}
              value={newGeofenceRadius}
              onChangeText={onSetNewGeofenceRadius}
              keyboardType="numeric"
              maxLength={6}
            />
            {!hasLocation ? (
              <View style={styles.locErrorBox}>
                <Ionicons name="warning-outline" size={14} color={COLORS.amber} />
                <Text style={[styles.locErrorText, { color: COLORS.amber }]}>
                  Ambil lokasi GPS terlebih dahulu. Titik pusat area ditentukan dari posisi kamu saat ini.
                </Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity style={[styles.locGeofenceSaveBtn, { flex: 1 }]} onPress={onAddGeofence} activeOpacity={0.8}>
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                <Text style={styles.locGeofenceSaveBtnText}>Simpan Area</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.locGeofenceCancelBtn, { flex: 1 }]}
                onPress={() => { onSetIsAddGeofenceVisible(false); onSetNewGeofenceName(''); onSetNewGeofenceRadius('200'); }}
                activeOpacity={0.8}
              >
                <Text style={styles.locGeofenceCancelBtnText}>Batal</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.locAddGeofenceBtn}
            onPress={() => onSetIsAddGeofenceVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.locAddGeofenceBtnText}>Tambah Area Baru (Gunakan Lokasi Saat Ini)</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── BATTERY OPTIMIZATION INFO ─────────────────── */}
      <View style={[styles.locSectionCard, { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primaryBorder }]}>
        <View style={styles.locSectionHeader}>
          <View style={[styles.locSectionIconCircle, { backgroundColor: COLORS.card }]}>
            <Ionicons name="battery-charging" size={18} color={COLORS.primary} />
          </View>
          <Text style={[styles.locSectionTitle, { color: COLORS.primaryDark }]}>Optimasi Baterai</Text>
        </View>
        <Text style={styles.locBatteryInfo}>
          {'• '}<Text style={{ fontWeight: '700' }}>Akurasi Balanced</Text>{' — tidak menguras GPS secara berlebihan.\n'}
          {'• '}<Text style={{ fontWeight: '700' }}>Update minimal 15 detik atau 20 meter</Text>{' perpindahan.\n'}
          {'• '}<Text style={{ fontWeight: '700' }}>Foreground only</Text>{' — tracking berhenti ketika tab berpindah.\n'}
          {'• '}<Text style={{ fontWeight: '700' }}>Subscription dibersihkan otomatis</Text>{' saat meninggalkan halaman ini.'}
        </Text>
      </View>
    </ScrollView>
  );
}

// =================================================================
// 4. MAIN INNER APP COMPONENT (INTEGRASI 3 ANGGOTA)
// =================================================================
function StudyMateApp() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // =================================================================
  // WEEK 12 – GLOBAL STATE, PERSISTENCE & APP LIFECYCLE
  // Satu sumber kebenaran (Context API) untuk user, auth, theme, & AppState
  // =================================================================
  const {
    user,
    updateUserProfile,
    clearUserSession,
    isAuthenticated,
    setIsAuthenticated,
    themeMode,
    isDarkMode,
    themeColors: COLORS,
    styles,
    setThemeMode,
    toggleTheme,
    isHydrated,
    appState,
    lastBackgroundAt,
    setLastActiveRefreshAt,
  } = useStudyMate();

  // Single Source of Truth aliases (menghindari duplikasi state user antarhalaman)
  const apiUser = user?.id ? user : null;
  const userProfile = user;
  const setApiUser = useCallback(
    (nextOrUpdater) => {
      if (nextOrUpdater === null) {
        clearUserSession();
      } else {
        updateUserProfile(nextOrUpdater);
      }
    },
    [clearUserSession, updateUserProfile]
  );
  const setUserProfile = updateUserProfile;

  // Responsive flags
  const isSmallScreen = width < 360;
  const isTabletOrLandscape = width > 600;

  // Dynamic bottom padding to ensure zero bottom-nav overlap (Anggota 3)
  const bottomNavHeight = 58 + Math.max(insets.bottom, 8);
  const scrollContentPaddingBottom = bottomNavHeight + 16;

  // Stat card dynamic width
  const statCardWidth = useMemo(() => {
    if (isTabletOrLandscape) {
      return (width - 32 - 36) / 4; // 4 columns
    }
    return (width - 32 - 12) / 2; // 2 columns
  }, [width, isTabletOrLandscape]);

  // Navigation Tabs: 'Home' | 'Courses' | 'Materials' | 'Tasks' | 'Schedule'
  const [currentTab, setCurrentTab] = useState('Home');

  // =================================================================
  // SPRINT 04 – ANGGOTA 2: Authentication UI State (Local)
  // authScreen: 'login' | 'register'
  // =================================================================
  const [authScreen, setAuthScreen] = useState('login');

  // =================================================================
  // WEEK 8 – ANGGOTA 3: Profile Management States
  // Edit profil, foto avatar, dan penyimpanan per-pengguna
  // =================================================================
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false);
  const [editProfilePhotoUri, setEditProfilePhotoUri] = useState(null);
  const [editProfilePhotoPreview, setEditProfilePhotoPreview] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileAvatarUri, setProfileAvatarUri] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Auth form fields
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  // Sprint 04 – Anggota 3: Protected API test state
  const [apiTestResult, setApiTestResult] = useState(null);
  const [isApiTesting, setIsApiTesting] = useState(false);

  // =================================================================
  // WEEK 6 – ANGGOTA 3: Offline Handling & Network Status State
  // =================================================================
  const [isOffline, setIsOffline] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // =================================================================
  // WEEK 6 – ANGGOTA 2: Feature-Level UI States (Loading, Error, Retry)
  // =================================================================
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState(null);

  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState(null);

  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState(null);
  const [isSavingTask, setIsSavingTask] = useState(false);

  // Core Data States
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Loading & Filter States
  const [isLoading, setIsLoading] = useState(true);
  const [materialSearchQuery, setMaterialSearchQuery] = useState('');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('ALL');
  const [selectedMeetingFilter, setSelectedMeetingFilter] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');

  // Modals Visibility
  const [materialModalVisible, setMaterialModalVisible] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  const [courseModalVisible, setCourseModalVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);

  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [notesModalVisible, setNotesModalVisible] = useState(false);
  const [activeNotesMaterial, setActiveNotesMaterial] = useState(null);
  const [currentNoteText, setCurrentNoteText] = useState('');

  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [activeAiMaterial, setActiveAiMaterial] = useState(null);
  const [aiSubTab, setAiSubTab] = useState('summary');
  const [quizRevealedMap, setQuizRevealedMap] = useState({});

  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);
  const [isParsingSchedule, setIsParsingSchedule] = useState(false);

  const [notifModalVisible, setNotifModalVisible] = useState(false);

  // =================================================================
  // WEEK 7 – ANGGOTA 1 & 2: Smart Material Scanner States
  // =================================================================
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [viewingPhotoMaterial, setViewingPhotoMaterial] = useState(null);

  // =================================================================
  // WEEK 7 – ANGGOTA 3: Accelerometer & Shake to Refresh States & Refs
  // =================================================================
  const [isShakeRefreshing, setIsShakeRefreshing] = useState(false);
  const [shakeBanner, setShakeBanner] = useState(null); // { visible, message, status }

  // =================================================================
  // WEEK 10 – ANGGOTA 1: GPS Location States
  // expo-location: permission, koordinat, accuracy
  // =================================================================
  const [locationPermStatus, setLocationPermStatus] = useState(null); // null | 'undetermined' | 'granted' | 'denied'
  const [currentLocation, setCurrentLocation] = useState(null); // { latitude, longitude, accuracy }
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState(null);

  // =================================================================
  // WEEK 10 – ANGGOTA 3: Reverse Geocoding & Geofence States
  // =================================================================
  const [reverseAddress, setReverseAddress] = useState(null); // { street, district, subregion, city, region }
  const [isGeocodingLoading, setIsGeocodingLoading] = useState(false);
  const [geofences, setGeofences] = useState([]); // array of { id, name, latitude, longitude, radius }
  const [geofenceStatuses, setGeofenceStatuses] = useState({}); // { [id]: 'inside' | 'outside' }
  const [geofenceAlerted, setGeofenceAlerted] = useState({}); // { [id]: 'inside' | 'outside' } – last alerted state
  const [isAddGeofenceVisible, setIsAddGeofenceVisible] = useState(false);
  const [newGeofenceName, setNewGeofenceName] = useState('');
  const [newGeofenceRadius, setNewGeofenceRadius] = useState('200');
  const locationSubRef = useRef(null); // ref for location subscription cleanup
  const isLocationWatchWantedRef = useRef(false); // WEEK 13: cegah race condition async watchPositionAsync

  // =================================================================
  // WEEK 11 – ANGGOTA 1: Push Notification States & Refs
  // =================================================================
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [pushNotifPermStatus, setPushNotifPermStatus] = useState(null); // null | 'granted' | 'denied' | 'undetermined'
  const [isPushTokenRegistered, setIsPushTokenRegistered] = useState(false);
  const [pushRegistrationError, setPushRegistrationError] = useState(null);
  const [lastPushNotification, setLastPushNotification] = useState(null); // last received notification

  // Refs for notification listeners (must persist across renders)
  const notificationListenerRef = useRef(null);
  const notificationResponseRef = useRef(null);

  // Settings State (with Week 7 shakeToRefresh default true)
  const [settings, setSettings] = useState({
    notifyBeforeClass: true,
    notifyDeadlines: true,
    autoSummarizeAi: true,
    shakeToRefresh: true,
  });

  // Mutable refs untuk mencegah stale closure & memory leak timer/sensor
  const lastShakeTimeRef = useRef(0);
  const lastAccRef = useRef({ x: 0, y: 0, z: 0 });
  const isShakeRefreshingRef = useRef(false);
  const shakeTimerRef = useRef(null);
  const scheduleTimerRef = useRef(null);

  // WEEK 13 – ANGGOTA 3: Unmount cleanup untuk semua timer aktif
  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) {
        clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
      if (scheduleTimerRef.current) {
        clearTimeout(scheduleTimerRef.current);
        scheduleTimerRef.current = null;
      }
    };
  }, []);
  const activeTabRef = useRef(currentTab);
  const isModalActiveRef = useRef(false);

  // Sinkronisasi refs setiap kali render
  activeTabRef.current = currentTab;
  isModalActiveRef.current =
    materialModalVisible ||
    courseModalVisible ||
    taskModalVisible ||
    notesModalVisible ||
    aiModalVisible ||
    scheduleModalVisible ||
    notifModalVisible ||
    isScannerVisible ||
    viewingPhotoMaterial !== null ||
    isEditProfileVisible;

  // =================================================================
  // 5. DATA PERSISTENCE & INITIALIZATION
  // Sprint 04 – Anggota 2: Session Recovery (restore token & user from SecureStore)
  // =================================================================
  // =================================================================
  // WEEK 6 – ANGGOTA 3: Real-Time Network & Offline Listener
  // =================================================================
  useEffect(() => {
    // 1. Subscribe ke NetInfo untuk deteksi konektivitas jaringan perangkat
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = !state.isConnected || state.isInternetReachable === false;
      setIsOffline(offline);
      if (!offline) {
        // Ketika koneksi kembali, verifikasi keterjangkauan server XAMPP
        checkServerConnectivity();
      }
    });

    // 2. Inisialisasi data & pemulihan sesi aplikasi
    initializeApp();

    return () => {
      unsubscribe();
    };
  }, []);

  // =================================================================
  // WEEK 12 – ANGGOTA 3: App Lifecycle Reaction (AppState)
  // Menangani transisi Active / Inactive / Background:
  // - Saat masuk background: simpan preferensi lokal agar aman dari terminasi OS
  // - Saat kembali ke active: perbarui izin notifikasi & sinkronkan data jika perlu
  // =================================================================
  const prevAppStateRef = useRef(appState);
  useEffect(() => {
    const prevState = prevAppStateRef.current;
    prevAppStateRef.current = appState;

    if (prevState === appState) return;

    if (appState === 'background' || appState === 'inactive') {
      if (isAuthenticated && user?.id) {
        persistData(STORAGE_KEYS.SETTINGS, settings);
      }
      return;
    }

    if ((prevState === 'background' || prevState === 'inactive') && appState === 'active') {
      if (isAuthenticated && user?.id) {
        // Perbarui status izin notifikasi (jika user mengubahnya di Pengaturan HP)
        Notifications.getPermissionsAsync()
          .then(({ status }) => setPushNotifPermStatus(status))
          .catch(() => { });

        // Refresh data dari backend jika kembali dari background (> 5 detik) dan online
        const awayMs = lastBackgroundAt ? Date.now() - lastBackgroundAt : 0;
        if (prevState === 'background' && awayMs >= 5000) {
          handleLoadProfile();
          handleRefreshHome();
          setLastActiveRefreshAt(new Date().toLocaleTimeString('id-ID'));
        }
      }
    }
  }, [appState, isAuthenticated, user?.id, lastBackgroundAt]);

  /**
   * checkServerConnectivity:
   * Menguji apakah server XAMPP API benar-benar dapat dijangkau
   * (karena terkoneksi Wi-Fi belum tentu server lokal aktif).
   */
  const checkServerConnectivity = async () => {
    setIsCheckingConnection(true);
    try {
      const result = await requestApi('/index.php', {
        method: 'GET',
        requiresAuth: false,
        timeoutMs: 4000,
      });
      setIsOffline(!result.ok);
      if (result.ok) {
        setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
      }
      return result.ok;
    } catch {
      setIsOffline(true);
      return false;
    } finally {
      setIsCheckingConnection(false);
    }
  };

  /**
   * initializeApp:
   * BUG FIX Sprint 04:
   * - Tambahkan outer try-finally untuk MEMASTIKAN setIsLoading(false) selalu terpanggil
   * - Tambahkan timeout pada validasi backend saat startup
   * - Jika backend tidak bisa dijangkau saat startup, jangan hapus token –
   *   tampilkan login tapi pertahankan token di SecureStore untuk retry berikutnya
   */
  /**
   * initializeApp:
   * WEEK 6 UPGRADE – Offline Session Preservation
   * Jika server sedang offline saat aplikasi dibuka, pertahankan data sesi lokal
   * sehingga pengguna tetap dapat membuka aplikasi dan membaca materi offline!
   */
  const initializeApp = async () => {
    try {
      let storedToken = null;
      let storedUser = null;
      try {
        [storedToken, storedUser] = await Promise.all([
          getAccessToken(),
          getUserData(),
        ]);
      } catch (secureStoreErr) {
        console.warn('[Init] SecureStore read error:', secureStoreErr.message);
      }

      if (storedToken && storedUser) {
        // Coba validasi token ke backend
        const result = await requestApi('/users/me.php', {
          method: 'GET',
          requiresAuth: true,
          timeoutMs: 5000,
        });

        if (result.ok && result.data && result.data.success) {
          // Token valid & online
          const freshUser = result.data.user;
          setIsAuthenticated(true);
          setApiUser(freshUser);
          setIsOffline(false);
          setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
          // Muat avatar dari cache per-user
          const cachedAvatar = await AsyncStorage.getItem(`@studymate_avatar_${freshUser.id}`);
          if (cachedAvatar) setProfileAvatarUri(cachedAvatar);
          await loadAllData(freshUser.id);
          return;
        } else if (result.status === 401) {
          // Token terbukti tidak valid (401 Unauthorized) – bersihkan sesi
          console.warn('[Init] Token kadaluwarsa/tidak valid (401), hapus sesi.');
          await deleteAccessToken().catch(() => { });
          await deleteUserData().catch(() => { });
        } else {
          // Server offline atau timeout – TETAP izinkan akses offline menggunakan data lokal!
          console.warn('[Init] Server tidak terjangkau saat startup. Membuka mode offline.');
          setIsOffline(true);
          setIsAuthenticated(true);
          setApiUser(storedUser);
          // Muat avatar dari cache per-user
          const cachedAvatar = await AsyncStorage.getItem(`@studymate_avatar_${storedUser.id}`);
          if (cachedAvatar) setProfileAvatarUri(cachedAvatar);
          await loadAllData(storedUser.id);
          return;
        }
      }
    } catch (outerErr) {
      console.error('[Init] Error inisialisasi aplikasi:', outerErr.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAllData = async (userId = null) => {
    // =================================================================
    // WEEK 8 – ANGGOTA 2: Async API Integration + Promise.allSettled
    // Data diambil dari REST API server (per-user), dengan fallback ke
    // user-namespaced AsyncStorage cache saat offline.
    // =================================================================
    const uid = userId || apiUser?.id;
    if (!uid) {
      setIsLoading(false);
      return;
    }
    const userKeys = getUserStorageKeys(uid);

    try {
      setIsLoading(true);
      setCoursesLoading(true);
      setMaterialsLoading(true);
      setTasksLoading(true);

      // 1. Muat pengaturan & notifikasi dari cache (tidak ada endpoint server untuk ini)
      const [storedSettings, storedNotifs] = await Promise.all([
        AsyncStorage.getItem(userKeys.SETTINGS),
        AsyncStorage.getItem(userKeys.NOTIFICATIONS),
      ]);

      if (storedSettings) {
        const parsedSettings = JSON.parse(storedSettings);
        setSettings({
          notifyBeforeClass: true,
          notifyDeadlines: true,
          autoSummarizeAi: true,
          shakeToRefresh: true,
          ...parsedSettings,
        });
      }
      if (storedNotifs) {
        setNotifications(JSON.parse(storedNotifs));
      } else {
        setNotifications(INITIAL_NOTIFICATIONS);
      }

      // 2. Muat avatar dari cache per-user
      const cachedAvatar = await AsyncStorage.getItem(`@studymate_avatar_${uid}`);
      if (cachedAvatar) setProfileAvatarUri(cachedAvatar);

      // 3. Ambil data utama dari API secara paralel menggunakan Promise.allSettled
      // Promise.allSettled: jika satu gagal, yang lain tetap berhasil dimuat
      const [coursesRes, tasksRes, materialsRes] = await Promise.allSettled([
        requestApi('/courses/index.php', { method: 'GET', requiresAuth: true }),
        requestApi('/tasks/index.php', { method: 'GET', requiresAuth: true }),
        requestApi('/materials/index.php', { method: 'GET', requiresAuth: true }),
      ]);

      // 4. Proses hasil courses
      if (coursesRes.status === 'fulfilled' && coursesRes.value.ok && coursesRes.value.data?.courses) {
        const apiCourses = coursesRes.value.data.courses;
        setCourses(apiCourses);
        setCoursesError(null);
        await AsyncStorage.setItem(userKeys.COURSES, JSON.stringify(apiCourses));
      } else {
        // Fallback ke cache user-namespaced
        const cached = await AsyncStorage.getItem(userKeys.COURSES);
        if (cached) {
          setCourses(JSON.parse(cached));
        } else {
          setCourses([]); // Akun baru: kosong, bukan data dummy
        }
        if (coursesRes.status === 'fulfilled' && !coursesRes.value.ok) {
          setCoursesError(coursesRes.value.error);
        }
      }

      // 5. Proses hasil tasks
      if (tasksRes.status === 'fulfilled' && tasksRes.value.ok && tasksRes.value.data?.tasks) {
        const apiTasks = tasksRes.value.data.tasks;
        setTasks(apiTasks);
        setTasksError(null);
        await AsyncStorage.setItem(userKeys.TASKS, JSON.stringify(apiTasks));
      } else {
        const cached = await AsyncStorage.getItem(userKeys.TASKS);
        if (cached) {
          setTasks(JSON.parse(cached));
        } else {
          setTasks([]); // Akun baru: kosong
        }
        if (tasksRes.status === 'fulfilled' && !tasksRes.value.ok) {
          setTasksError(tasksRes.value.error);
        }
      }

      // 6. Proses hasil materials (WEEK 12 FIX: normalize photo_uri -> imageUri & merge local scans)
      const cachedRaw = await AsyncStorage.getItem(userKeys.MATERIALS);
      const cachedList = cachedRaw ? JSON.parse(cachedRaw) : [];
      if (materialsRes.status === 'fulfilled' && materialsRes.value.ok && materialsRes.value.data?.materials) {
        const mergedMaterials = mergeServerAndLocalMaterials(
          materialsRes.value.data.materials,
          materials,
          cachedList
        );
        setMaterials(mergedMaterials);
        setMaterialsError(null);
        await AsyncStorage.setItem(userKeys.MATERIALS, JSON.stringify(mergedMaterials));
      } else {
        if (cachedList.length > 0) {
          setMaterials(cachedList.map((m) => normalizeMaterialItem(m)));
        } else {
          setMaterials([]); // Akun baru: kosong
        }
        if (materialsRes.status === 'fulfilled' && !materialsRes.value.ok) {
          setMaterialsError(materialsRes.value.error);
        }
      }
    } catch (error) {
      console.error('[Week 8] Error loading data:', error.message);
    } finally {
      setIsLoading(false);
      setCoursesLoading(false);
      setMaterialsLoading(false);
      setTasksLoading(false);
    }
  };

  // =================================================================
  // WEEK 6 – ANGGOTA 2: Feature-Level Refresh & Retry Handlers
  // =================================================================

  /**
   * handleRefreshCourses:
   * WEEK 8 – ANGGOTA 2: Asynchronous API Request with Tri-State & Per-User Cache
   */
  const handleRefreshCourses = async () => {
    setCoursesLoading(true);
    setCoursesError(null);
    const uid = apiUser?.id;
    const userKeys = uid ? getUserStorageKeys(uid) : STORAGE_KEYS;

    try {
      const result = await requestApi('/courses/index.php', { method: 'GET', requiresAuth: true });
      if (result.ok && result.data?.courses) {
        setCourses(result.data.courses);
        setCoursesError(null);
        await AsyncStorage.setItem(userKeys.COURSES, JSON.stringify(result.data.courses));
      } else {
        // Fallback ke cache lokal jika server tidak merespons
        const stored = await AsyncStorage.getItem(userKeys.COURSES);
        if (stored) setCourses(JSON.parse(stored));
        setCoursesError(result.error || 'Gagal memuat mata kuliah dari server.');
      }
    } catch (e) {
      const stored = await AsyncStorage.getItem(userKeys.COURSES);
      if (stored) setCourses(JSON.parse(stored));
      setCoursesError('Gagal memuat mata kuliah: ' + e.message);
    } finally {
      setCoursesLoading(false);
    }
  };

  /**
   * handleRefreshMaterials:
   * WEEK 8 – ANGGOTA 2: Asynchronous API Request with Tri-State & Per-User Cache
   */
  const handleRefreshMaterials = async () => {
    setMaterialsLoading(true);
    setMaterialsError(null);
    const uid = apiUser?.id;
    const userKeys = uid ? getUserStorageKeys(uid) : STORAGE_KEYS;

    try {
      const storedRaw = await AsyncStorage.getItem(userKeys.MATERIALS);
      const cachedList = storedRaw ? JSON.parse(storedRaw) : [];
      const result = await requestApi('/materials/index.php', { method: 'GET', requiresAuth: true });
      if (result.ok && result.data?.materials) {
        const mergedMaterials = mergeServerAndLocalMaterials(
          result.data.materials,
          materials,
          cachedList
        );
        setMaterials(mergedMaterials);
        setMaterialsError(null);
        await AsyncStorage.setItem(userKeys.MATERIALS, JSON.stringify(mergedMaterials));
      } else {
        if (cachedList.length > 0) setMaterials(cachedList.map((m) => normalizeMaterialItem(m)));
        setMaterialsError(result.error || 'Gagal memuat materi dari server.');
      }
    } catch (e) {
      const stored = await AsyncStorage.getItem(userKeys.MATERIALS);
      if (stored) setMaterials(JSON.parse(stored).map((m) => normalizeMaterialItem(m)));
      setMaterialsError('Gagal memuat katalog materi: ' + e.message);
    } finally {
      setMaterialsLoading(false);
    }
  };

  /**
   * handleRefreshTasks:
   * WEEK 8 – ANGGOTA 2: Asynchronous API Request for Tasks (Todo List)
   */
  const handleRefreshTasks = async () => {
    setTasksLoading(true);
    setTasksError(null);
    const uid = apiUser?.id;
    const userKeys = uid ? getUserStorageKeys(uid) : STORAGE_KEYS;

    try {
      const result = await requestApi('/tasks/index.php', { method: 'GET', requiresAuth: true });
      if (result.ok && result.data?.tasks) {
        setTasks(result.data.tasks);
        setTasksError(null);
        await AsyncStorage.setItem(userKeys.TASKS, JSON.stringify(result.data.tasks));
      } else {
        const stored = await AsyncStorage.getItem(userKeys.TASKS);
        if (stored) setTasks(JSON.parse(stored));
        setTasksError(result.error || 'Gagal memuat tugas dari server.');
      }
    } catch (e) {
      const stored = await AsyncStorage.getItem(userKeys.TASKS);
      if (stored) setTasks(JSON.parse(stored));
      setTasksError('Gagal memuat daftar tugas: ' + e.message);
    } finally {
      setTasksLoading(false);
    }
  };

  const persistData = async (key, data) => {
    try {
      // Jika key adalah salah satu storage keys global, map ke user-namespaced key jika user login
      let resolvedKey = key;
      if (apiUser?.id) {
        const userKeys = getUserStorageKeys(apiUser.id);
        if (key === STORAGE_KEYS.COURSES) resolvedKey = userKeys.COURSES;
        else if (key === STORAGE_KEYS.MATERIALS) resolvedKey = userKeys.MATERIALS;
        else if (key === STORAGE_KEYS.TASKS) resolvedKey = userKeys.TASKS;
        else if (key === STORAGE_KEYS.NOTIFICATIONS) resolvedKey = userKeys.NOTIFICATIONS;
        else if (key === STORAGE_KEYS.SETTINGS) resolvedKey = userKeys.SETTINGS;
        else if (key === STORAGE_KEYS.USER_PROFILE) resolvedKey = userKeys.USER_PROFILE;
      }
      await AsyncStorage.setItem(resolvedKey, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to persist to AsyncStorage:', key, e);
    }
  };

  // =================================================================
  // WEEK 7 – ANGGOTA 3: ACCELEROMETER & SHAKE TO REFRESH IMPLEMENTATION
  // =================================================================

  /**
   * handleRefreshHome:
   * Memperbarui seluruh ringkasan data pembelajaran (Courses, Materials, Tasks)
   */
  const handleRefreshHome = async () => {
    await Promise.all([
      handleRefreshCourses(),
      handleRefreshMaterials(),
      handleRefreshTasks(),
    ]);
  };

  /**
   * handleTriggerShakeRefresh:
   * Mengatur alur pembaruan data saat goyangan perangkat terdeteksi:
   * 1. Getaran haptic feedback singkat (expo-haptics / Vibration)
   * 2. Notifikasi visual "Goyangan terdeteksi! Memperbarui data..."
   * 3. Menjalankan refresh sesuai tab aktif
   * 4. Memberikan feedback keberhasilan / status offline
   */
  const handleTriggerShakeRefresh = async () => {
    if (isShakeRefreshingRef.current) return;
    isShakeRefreshingRef.current = true;
    setIsShakeRefreshing(true);

    // 1. Berikan feedback getaran singkat
    await triggerShakeFeedback();

    // 2. Tampilkan banner floating "Goyangan terdeteksi! Memperbarui data..."
    setShakeBanner({
      visible: true,
      message: '📳 Goyangan terdeteksi! Memperbarui data...',
      status: 'loading',
    });

    const activeTab = activeTabRef.current;
    let targetName = 'Data Belajar';

    try {
      const isOnline = await checkServerConnectivity();

      if (activeTab === 'Courses') {
        targetName = 'Mata Kuliah';
        await handleRefreshCourses();
      } else if (activeTab === 'Materials') {
        targetName = 'Katalog Materi';
        await handleRefreshMaterials();
      } else if (activeTab === 'Tasks') {
        targetName = 'Daftar Tugas';
        await handleRefreshTasks();
      } else {
        // Tab Home atau Schedule
        targetName = 'Dashboard Belajar';
        await handleRefreshHome();
      }

      if (isOnline) {
        setShakeBanner({
          visible: true,
          message: `✅ Data ${targetName} berhasil diperbarui via Shake to Refresh!`,
          status: 'success',
        });
      } else {
        setShakeBanner({
          visible: true,
          message: `⚠️ Mode Offline: Data ${targetName} dimuat dari penyimpanan lokal.`,
          status: 'warning',
        });
      }
    } catch (err) {
      setShakeBanner({
        visible: true,
        message: `❌ Gagal memperbarui: ${err.message}`,
        status: 'error',
      });
    } finally {
      isShakeRefreshingRef.current = false;
      setIsShakeRefreshing(false);
      // Auto-hide floating toast setelah 2.8 detik (dibersihkan jika dipicu ulang / unmount)
      if (shakeTimerRef.current) {
        clearTimeout(shakeTimerRef.current);
      }
      shakeTimerRef.current = setTimeout(() => {
        shakeTimerRef.current = null;
        setShakeBanner((prev) => (prev ? { ...prev, visible: false } : null));
      }, 2800);
    }
  };

  /**
   * Accelerometer Shake Detection Listener:
   * Membaca nilai sensor X, Y, Z secara internal tanpa menampilkan angka pada UI.
   * Menggunakan perhitungan magnitude dan delta dengan threshold dan cooldown.
   * WEEK 13 – ANGGOTA 3: Hanya aktif saat user login & aplikasi di foreground ('active')
   * agar tidak menguras CPU/baterai di background.
   */
  useEffect(() => {
    if (settings.shakeToRefresh === false || !isAuthenticated || appState !== 'active') {
      return;
    }

    // Set interval 100ms (10Hz) - efisien baterai dan responsif
    Accelerometer.setUpdateInterval(100);

    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      // Jangan jalankan refresh jika modal sedang aktif atau sedang proses refresh
      if (isModalActiveRef.current || isShakeRefreshingRef.current) {
        lastAccRef.current = { x, y, z };
        return;
      }

      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const last = lastAccRef.current;
      const delta = Math.abs(x - last.x) + Math.abs(y - last.y) + Math.abs(z - last.z);
      lastAccRef.current = { x, y, z };

      const now = Date.now();
      // Threshold: magnitude > 1.85g atau delta goyangan cepat > 1.7g, dengan cooldown 2.5s
      if ((magnitude > 1.85 || delta > 1.7) && (now - lastShakeTimeRef.current > 2500)) {
        lastShakeTimeRef.current = now;
        handleTriggerShakeRefresh();
      }
    });

    return () => {
      subscription && subscription.remove();
    };
  }, [settings.shakeToRefresh, isAuthenticated, appState]);

  // =================================================================
  // WEEK 8 – ANGGOTA 2: Asynchronous useEffect dengan Tab Synchronization & Cleanup
  // Mengambil data spesifik saat pengguna berpindah tab dengan proteksi isMounted
  // untuk mencegah state updates pada unmounted component atau setelah logout.
  // =================================================================
  useEffect(() => {
    if (!isAuthenticated || !apiUser) return;
    let isCurrent = true;

    const syncTabData = async () => {
      try {
        if (currentTab === 'Courses') {
          await handleRefreshCourses();
        } else if (currentTab === 'Materials') {
          await handleRefreshMaterials();
        } else if (currentTab === 'Tasks') {
          await handleRefreshTasks();
        } else if (currentTab === 'Schedule') {
          await handleLoadProfile();
        }
      } catch (err) {
        if (isCurrent) console.warn('[Tab Sync Error]', err.message);
      }
    };

    syncTabData();

    return () => {
      isCurrent = false;
    };
  }, [currentTab, isAuthenticated, apiUser?.id]);

  // =================================================================
  // WEEK 11 – ANGGOTA 1: Push Notification Registration & Listeners
  // =================================================================

  /**
   * registerForPushNotificationsAsync:
   * 1. Minta izin notifikasi dari pengguna
   * 2. Dapatkan Expo Push Token dari perangkat
   * 3. Atur notification channel untuk Android
   */
  const registerForPushNotificationsAsync = async () => {
    try {
      // Periksa izin notifikasi saat ini
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      setPushNotifPermStatus(existingStatus);

      // Minta izin jika belum diberikan
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        setPushNotifPermStatus(status);
      }

      if (finalStatus !== 'granted') {
        console.warn('[Push] Izin notifikasi tidak diberikan:', finalStatus);
        setPushRegistrationError('Izin notifikasi tidak diberikan oleh pengguna.');
        return null;
      }

      // Atur notification channel untuk Android (SEBELUM ambil token)
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('studymate-notifications', {
          name: 'StudyMate Notifications',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#4F46E5',
          enableVibrate: true,
          enableLights: true,
          showBadge: true,
          description: 'Notifikasi untuk pengingat tugas, materi, dan jadwal kuliah StudyMate.',
        });
      }

      // Dapatkan Expo Push Token
      // WEEK 11 FIX: Pada Expo SDK 53+, remote push notification tidak didukung di Expo Go.
      // getExpoPushTokenAsync() akan melempar error di Expo Go Android.
      // Gunakan Development Build (expo-dev-client) untuk menguji push notification.
      let token = null;
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        token = tokenData.data;
        console.log('[Push] Expo Push Token:', token);
      } catch (tokenError) {
        const errMsg = tokenError?.message || '';
        // Deteksi error spesifik Expo Go limitation
        if (errMsg.includes('removed from Expo Go') || errMsg.includes('development build')) {
          console.warn('[Push] Expo Go tidak mendukung remote push notification pada SDK 53+.');
          setPushRegistrationError(
            'Push Notification remote tidak didukung di Expo Go (SDK 53+). ' +
            'Gunakan Development Build untuk menguji fitur ini. ' +
            'Jalankan: npx expo run:android'
          );
        } else {
          console.warn('[Push] Gagal mendapatkan Expo Push Token:', errMsg);
          setPushRegistrationError(errMsg || 'Gagal mendapatkan Expo Push Token.');
        }
        return null;
      }

      if (token) {
        setExpoPushToken(token);
      }

      return token;
    } catch (error) {
      console.error('[Push] Error pada proses registrasi push notification:', error);
      setPushRegistrationError(error.message || 'Gagal mendapatkan push token.');
      return null;
    }
  };

  /**
   * sendPushTokenToBackend:
   * WEEK 11 – ANGGOTA 1: Kirim push token ke backend PHP untuk disimpan
   * di tabel device_tokens agar server dapat mengirim notifikasi.
   */
  const sendPushTokenToBackend = async (token) => {
    if (!token || !isAuthenticated) return;
    try {
      const result = await requestApi('/notifications/register-device.php', {
        method: 'POST',
        body: {
          push_token: token,
          platform: Platform.OS,
        },
        requiresAuth: true,
      });

      if (result.ok && result.data?.success) {
        console.log('[Push] Token berhasil didaftarkan ke backend:', result.data);
        setIsPushTokenRegistered(true);
        setPushRegistrationError(null);
      } else {
        console.warn('[Push] Gagal mendaftarkan token:', result.error || result.data?.message);
        setPushRegistrationError(result.data?.message || 'Gagal mendaftarkan token ke server.');
      }
    } catch (error) {
      console.warn('[Push] Error saat kirim token ke backend:', error.message);
      setPushRegistrationError('Gagal menghubungi server untuk mendaftarkan token.');
    }
  };

  /**
   * unregisterPushToken:
   * WEEK 11 – ANGGOTA 1: Nonaktifkan push token di backend saat logout
   * agar pengguna tidak menerima notifikasi setelah keluar.
   */
  const unregisterPushToken = async () => {
    if (!expoPushToken) return;
    try {
      await requestApi('/notifications/unregister-device.php', {
        method: 'POST',
        body: { push_token: expoPushToken },
        requiresAuth: true,
      });
      console.log('[Push] Token berhasil dinonaktifkan di backend.');
    } catch (error) {
      console.warn('[Push] Error saat unregister token:', error.message);
    }
    // Reset state apapun yang terjadi
    setIsPushTokenRegistered(false);
  };

  /**
   * handleSendTestNotification:
   * WEEK 11 – ANGGOTA 2: Mengirim push notification melalui backend
   * untuk menguji fitur notifikasi end-to-end.
   */
  const handleSendTestNotification = async () => {
    if (!isAuthenticated) return;

    try {
      const result = await requestApi('/notifications/send.php', {
        method: 'POST',
        body: {
          title: '📚 StudyMate Reminder',
          body: `Hai ${apiUser?.name || 'Mahasiswa'}! Jangan lupa pelajari materi untuk kuliah besok.`,
          data: {
            type: 'study_reminder',
            destination: 'Materials',
            timestamp: new Date().toISOString(),
          },
        },
        requiresAuth: true,
      });

      if (result.ok && result.data?.success) {
        Alert.alert('Notifikasi Terkirim! ✅', 'Push notification berhasil dikirim melalui Expo Push Service.');
      } else {
        Alert.alert('Gagal', result.data?.message || 'Tidak dapat mengirim notifikasi.');
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal menghubungi server: ' + error.message);
    }
  };

  // =================================================================
  // WEEK 11 – ANGGOTA 3: Notification Listeners useEffect
  // Setup listener untuk notifikasi foreground dan response (tap).
  // Harus unconditional di top-level, tidak di dalam conditional.
  // =================================================================
  useEffect(() => {
    // Listener 1: Notifikasi diterima saat aplikasi di foreground
    notificationListenerRef.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('[Push] Notifikasi diterima (foreground):', notification.request.content.title);
        setLastPushNotification(notification);

        // Tambahkan ke in-app notifications list
        const content = notification.request.content;
        const newNotif = {
          id: `push_${Date.now()}`,
          title: content.title || 'Notifikasi StudyMate',
          message: content.body || '',
          time: 'Baru saja',
          read: false,
          type: content.data?.type || 'push',
        };
        setNotifications((prev) => [newNotif, ...prev]);
      }
    );

    // Listener 2: Pengguna mengetuk notifikasi (dari background/terminated)
    notificationResponseRef.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data || {};
        console.log('[Push] Notifikasi di-tap, data:', JSON.stringify(data));

        // Navigasi berdasarkan tipe notifikasi
        const destination = data.destination || data.type || '';
        switch (destination.toLowerCase()) {
          case 'tasks':
          case 'task_reminder':
            setCurrentTab('Tasks');
            break;
          case 'materials':
          case 'material_announcement':
          case 'study_reminder':
            setCurrentTab('Materials');
            break;
          case 'schedule':
          case 'schedule_reminder':
            setCurrentTab('Schedule');
            break;
          case 'courses':
            setCurrentTab('Courses');
            break;
          case 'location':
            setCurrentTab('Location');
            break;
          default:
            setCurrentTab('Home');
            break;
        }
      }
    );

    // Cek apakah ada notifikasi yang membuka aplikasi (dari terminated state)
    const handleInitialNotification = async () => {
      try {
        const response = typeof Notifications.getLastNotificationResponse === 'function'
          ? Notifications.getLastNotificationResponse()
          : await Notifications.getLastNotificationResponseAsync();
        if (response) {
          const data = response.notification?.request?.content?.data || {};
          console.log('[Push] Aplikasi dibuka dari notifikasi (terminated):', JSON.stringify(data));
          const destination = String(data.destination || data.type || '').toLowerCase();
          if (destination) {
            switch (destination) {
              case 'tasks':
              case 'task_reminder':
                setCurrentTab('Tasks');
                break;
              case 'materials':
              case 'material_announcement':
              case 'study_reminder':
                setCurrentTab('Materials');
                break;
              case 'schedule':
              case 'schedule_reminder':
                setCurrentTab('Schedule');
                break;
              case 'courses':
                setCurrentTab('Courses');
                break;
              case 'location':
                setCurrentTab('Location');
                break;
              default:
                break;
            }
          }
        }
      } catch (err) {
        console.warn('[Push] Gagal membaca initial notification response:', err?.message);
      }
    };
    handleInitialNotification();

    return () => {
      if (notificationListenerRef.current && typeof notificationListenerRef.current.remove === 'function') {
        notificationListenerRef.current.remove();
      }
      if (notificationResponseRef.current && typeof notificationResponseRef.current.remove === 'function') {
        notificationResponseRef.current.remove();
      }
    };
  }, []);

  // =================================================================
  // WEEK 11 – ANGGOTA 1: Auto-register push token setelah login
  // =================================================================
  useEffect(() => {
    if (!isAuthenticated || !apiUser?.id) return;
    let isCurrent = true;

    const setupPushNotifications = async () => {
      const token = await registerForPushNotificationsAsync();
      if (token && isCurrent) {
        await sendPushTokenToBackend(token);
      }
    };

    setupPushNotifications();

    return () => {
      isCurrent = false;
    };
  }, [isAuthenticated, apiUser?.id]);

  // =================================================================
  // SPRINT 04 – ANGGOTA 2: AUTH HANDLERS (Register & Login via REST API)
  // =================================================================

  /**
   * handleApiRegister:
   * BUG FIX Sprint 04:
   * - Sebelumnya memanggil handleApiLogin() di dalam try-block → double isAuthLoading
   * - Sekarang register hanya mendaftarkan akun, lalu redirect ke Login
   * - Alur lebih aman: user login sendiri → token hanya diterbitkan via /auth/login.php
   */
  const handleApiRegister = async () => {
    // Cegah double submit
    if (isAuthLoading) return;
    setAuthError('');

    // Validasi input sisi client
    if (!authName.trim() || !authEmail.trim() || !authPassword) {
      setAuthError('Semua field wajib diisi.');
      return;
    }
    if (!authEmail.includes('@') || !authEmail.includes('.')) {
      setAuthError('Format email tidak valid.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('Password minimal 6 karakter.');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      setAuthError('Password dan konfirmasi password tidak cocok.');
      return;
    }

    console.log('[REGISTER] Memulai registrasi untuk:', authEmail.trim().toLowerCase());
    console.log('[REGISTER] API_URL:', API_URL);
    setIsAuthLoading(true);
    try {
      const result = await apiPost('/auth/register.php', {
        name: authName.trim(),
        email: authEmail.trim().toLowerCase(),
        password: authPassword,
      });
      console.log('[REGISTER] Response:', JSON.stringify(result.data).substring(0, 150));

      if (result.ok && result.data.success) {
        // BUG FIX: Jangan panggil handleApiLogin() di sini (menyebabkan double loading state)
        // Tampilkan pesan sukses & arahkan ke Login agar user login sendiri
        setAuthError(''); // clear error
        Alert.alert(
          'Registrasi Berhasil! 🎉',
          'Akun berhasil dibuat. Silakan masuk menggunakan email dan password yang sudah didaftarkan.',
          [{
            text: 'Masuk Sekarang',
            onPress: () => {
              setAuthScreen('login');
              setAuthName('');
              setAuthConfirmPassword('');
              // Pertahankan email & password agar tidak perlu ketik ulang
            },
          }]
        );
      } else {
        setAuthError(result.data.message || 'Registrasi gagal. Coba lagi.');
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        setAuthError('Request timeout (10 detik). Periksa koneksi dan pastikan XAMPP berjalan.');
      } else {
        setAuthError(e.message || 'Tidak dapat terhubung ke server. Pastikan XAMPP berjalan dan IP sudah benar.');
      }
    } finally {
      // BUG FIX: finally SELALU mengembalikan loading ke false
      setIsAuthLoading(false);
    }
  };

  /**
   * handleApiLogin:
   * BUG FIX Sprint 04:
   * - Tambahkan guard: cegah double-submit jika sudah loading
   * - Tambahkan timeout message yang jelas
   * - Pisahkan penyimpanan SecureStore ke try-catch terpisah agar error SecureStore
   *   tidak menyebabkan loading stuck
   * - loadAllData() di-wrap agar error-nya tidak bubble ke catch utama
   */
  const handleApiLogin = async (emailOverride, passwordOverride) => {
    // Cegah double submit
    if (isAuthLoading) return;
    setAuthError('');

    const email = (emailOverride || authEmail).trim().toLowerCase();
    const password = passwordOverride || authPassword;

    if (!email || !password) {
      setAuthError('Email dan password wajib diisi.');
      return;
    }

    console.log('[LOGIN] Memulai login untuk:', email);
    console.log('[LOGIN] API_URL:', API_URL);
    setIsAuthLoading(true);

    // WEEK 11 FIX: Deklarasikan result di luar try agar dapat diakses di Step 4
    let loginResult = null;

    try {
      // Step 1: Kirim kredensial ke backend PHP
      loginResult = await apiPost('/auth/login.php', { email, password });
      console.log('[LOGIN] Response:', JSON.stringify(loginResult.data).substring(0, 150));

      if (loginResult.ok && loginResult.data.success) {
        const { access_token, user } = loginResult.data;

        // Step 2: Simpan token & data ke SecureStore (wrap terpisah agar error tidak stuck)
        try {
          await saveAccessToken(access_token);
          await saveUserData(user);
        } catch (secureStoreErr) {
          console.warn('[Login] SecureStore error (non-fatal):', secureStoreErr.message);
          // Tetap lanjutkan login meskipun SecureStore gagal (sesi tidak persisten)
        }

        // Step 3: Update state autentikasi – ini yang membuka Dashboard
        setApiUser(user);
        setUserProfile((prev) => ({ ...prev, name: user.name, email: user.email }));
        setIsAuthenticated(true);
        // isAuthLoading akan di-false oleh finally sebelum loadAllData
      } else {
        setAuthError(loginResult.data.message || 'Email atau password salah.');
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        setAuthError('Request timeout (10 detik). Periksa koneksi Wi-Fi dan pastikan XAMPP berjalan.');
      } else {
        setAuthError(e.message || 'Tidak dapat terhubung ke server. Pastikan API_URL sudah benar.');
      }
    } finally {
      // BUG FIX: selalu reset loading di sini – SEBELUM loadAllData agar UI tidak freeze
      setIsAuthLoading(false);
    }

    // Step 4: Muat data per-user dari API (Week 8: gunakan userId untuk namespace)
    // Muat avatar dari cache per-user terlebih dahulu
    if (loginResult?.ok && loginResult?.data?.success) {
      const userId = loginResult.data.user?.id;
      if (userId) {
        const cachedAvatar = await AsyncStorage.getItem(`@studymate_avatar_${userId}`);
        if (cachedAvatar) setProfileAvatarUri(cachedAvatar);
      }
      loadAllData(loginResult.data.user?.id).catch((e) => console.warn('[Login] loadAllData error:', e.message));
    } else {
      loadAllData().catch((e) => console.warn('[Login] loadAllData error:', e.message));
    }
  };

  /**
   * handleApiLogout:
   * Sprint 04 – Anggota 3: Session Cleared
   * 1. Kirim POST /auth/logout.php agar token dicabut di server (stateful revocation).
   * 2. Hapus token & data user dari SecureStore.
   * 3. Reset state dan arahkan ke halaman login.
   */
  const handleApiLogout = async () => {
    Alert.alert(
      'Konfirmasi Logout',
      'Apakah kamu yakin ingin keluar dari StudyMate?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            // WEEK 11: Nonaktifkan push token di server sebelum token JWT dicabut
            try {
              await unregisterPushToken();
            } catch (e) {
              console.warn('[Logout] Gagal menonaktifkan push token:', e?.message);
            }

            try {
              // Cabut token di server
              await apiPostAuth('/auth/logout.php');
            } catch (e) {
              console.warn('[Logout] Tidak bisa menghubungi server, tetap logout lokal.');
            }

            // Hapus token dari SecureStore (PENTING: dilakukan terlepas dari respons server)
            await deleteAccessToken();
            await deleteUserData();

            // =================================================================
            // WEEK 8 – ANGGOTA 1: User Data Isolation on Logout
            // Bersihkan seluruh state data pengguna dari memori aplikasi agar
            // akun berikutnya memulai dari kondisi bersih tanpa kebocoran data.
            // =================================================================
            setCourses([]);
            setMaterials([]);
            setTasks([]);
            setNotifications([]);
            setProfileAvatarUri(null);
            setSettings({
              notifyBeforeClass: true,
              notifyDeadlines: true,
              autoSummarizeAi: true,
              shakeToRefresh: true,
            });
            // WEEK 10: Reset location state on logout
            setCurrentLocation(null);
            setReverseAddress(null);
            setLocationError(null);
            setGeofences([]);
            setGeofenceStatuses({});
            setGeofenceAlerted({});
            // Stop any active location subscription
            if (locationSubRef.current) {
              locationSubRef.current.remove();
              locationSubRef.current = null;
            }

            // WEEK 11: Reset push notification state on logout (User Isolation)
            setExpoPushToken(null);
            setIsPushTokenRegistered(false);
            setPushRegistrationError(null);
            setLastPushNotification(null);

            // WEEK 12: Reset Global User & Auth Session (Single Source of Truth)
            clearUserSession();
            setAuthScreen('login');
            setAuthEmail('');
            setAuthPassword('');
            setAuthName('');
            setAuthConfirmPassword('');
            setAuthError('');
            setApiTestResult(null);
          },
        },
      ]
    );
  };

  /**
   * handleTestProtectedApi:
   * Sprint 04 – Anggota 3: Test Authenticated Request ke GET /users/me.php
   * Membuktikan bahwa Authorization Header + Bearer Token berfungsi.
   */
  /**
   * handleTestProtectedApi:
   * Sprint 04 – Test Authenticated Request ke GET /users/me.php
   * Membuktikan bahwa Authorization Header + Bearer Token berfungsi.
   */
  const handleTestProtectedApi = async () => {
    setIsApiTesting(true);
    setApiTestResult(null);

    try {
      const result = await requestApi('/users/me.php', { method: 'GET', requiresAuth: true });
      setApiTestResult({
        success: result.ok,
        status: result.status,
        friendlyError: result.error,
        data: result.data || { error: result.error },
        isTimeout: result.isTimeout,
        isOffline: result.isOffline,
        timestamp: new Date().toLocaleTimeString('id-ID'),
      });
    } catch (e) {
      setApiTestResult({
        success: false,
        status: 0,
        friendlyError: getFriendlyErrorMessage(0, null, 'NETWORK'),
        data: { message: e.message },
        timestamp: new Date().toLocaleTimeString('id-ID'),
      });
    } finally {
      setIsApiTesting(false);
    }
  };

  // =================================================================
  // WEEK 8 – ANGGOTA 3: PROFILE MANAGEMENT & EDIT PROFILE HANDLERS
  // =================================================================
  const handleLoadProfile = async () => {
    setProfileLoading(true);
    try {
      const result = await requestApi('/users/me.php', { method: 'GET', requiresAuth: true });
      if (result.ok && result.data?.user) {
        const u = result.data.user;
        setApiUser(u);
        setUserProfile((prev) => ({
          ...prev,
          name: u.name,
          email: u.email,
          university: u.university || '',
          major: u.major || '',
          semester: u.semester || null,
        }));
        if (u.avatar_path) {
          const avatarUrl = API_URL.startsWith('http')
            ? `${API_URL.replace('/studymate-api', '')}/studymate-api/${u.avatar_path}`
            : `http://192.168.1.5/studymate-api/${u.avatar_path}`;
          setProfileAvatarUri(avatarUrl);
          await AsyncStorage.setItem(`@studymate_avatar_${u.id}`, avatarUrl);
        }
      }
    } catch (e) {
      console.warn('[Profile Load Warning]', e.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePickProfilePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Izin Galeri Diperlukan',
          'StudyMate membutuhkan izin akses galeri foto untuk memilih foto profil baru.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const pickedUri = result.assets[0].uri;
        setEditProfilePhotoUri(pickedUri);
        setEditProfilePhotoPreview(pickedUri);
      }
    } catch (err) {
      Alert.alert('Gagal Membuka Galeri', 'Terjadi kesalahan saat memilih foto: ' + err.message);
    }
  };

  const handleSaveProfile = async (newName, newUniversity, newMajor, newSemester) => {
    if (!newName.trim()) {
      Alert.alert('Perhatian', 'Nama lengkap pengguna wajib diisi.');
      return;
    }
    setIsSavingProfile(true);
    try {
      // 1. Simpan nama, universitas, jurusan, semester ke server via PATCH /users/update-profile.php
      const result = await requestApi('/users/update-profile.php', {
        method: 'PATCH',
        body: {
          name: newName.trim(),
          university: (newUniversity || '').trim(),
          major: (newMajor || '').trim(),
          semester: newSemester || null,
        },
        requiresAuth: true,
      });

      if (!result.ok) {
        Alert.alert('Gagal Menyimpan Profil', result.error || 'Server menolak pembaruan profil.');
        return;
      }

      const updatedUser = result.data?.user;
      if (updatedUser) {
        setApiUser((prev) => ({ ...prev, ...updatedUser }));
        setUserProfile((prev) => ({
          ...prev,
          name: updatedUser.name,
          university: updatedUser.university || '',
          major: updatedUser.major || '',
          semester: updatedUser.semester || null,
        }));
        await saveUserData({ ...apiUser, ...updatedUser });
      }

      // 2. Unggah foto avatar ke backend jika pengguna memilih foto baru dari galeri
      if (editProfilePhotoUri) {
        const persistentAvatarUri = await persistImageAsync(editProfilePhotoUri);

        const token = await getAccessToken();
        const formData = new FormData();
        formData.append('avatar', {
          uri: persistentAvatarUri,
          name: `avatar_${apiUser?.id || 'usr'}_${Date.now()}.jpg`,
          type: 'image/jpeg',
        });

        const uploadUrl = API_URL.startsWith('http')
          ? `${API_URL}/users/upload-avatar.php`
          : `http://192.168.1.5/studymate-api/users/upload-avatar.php`;

        try {
          const uploadRes = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          });
          const uploadData = await uploadRes.json();
          if (uploadData.success && uploadData.avatar_url) {
            setProfileAvatarUri(uploadData.avatar_url);
            if (apiUser?.id) {
              await AsyncStorage.setItem(`@studymate_avatar_${apiUser.id}`, uploadData.avatar_url);
            }
          } else {
            setProfileAvatarUri(persistentAvatarUri);
            if (apiUser?.id) {
              await AsyncStorage.setItem(`@studymate_avatar_${apiUser.id}`, persistentAvatarUri);
            }
          }
        } catch (uploadErr) {
          console.warn('[Avatar Upload Network]', uploadErr.message);
          setProfileAvatarUri(persistentAvatarUri);
          if (apiUser?.id) {
            await AsyncStorage.setItem(`@studymate_avatar_${apiUser.id}`, persistentAvatarUri);
          }
        }
      }

      setIsEditProfileVisible(false);
      setEditProfilePhotoUri(null);
      Alert.alert('Profil Diperbarui 🎉', 'Profil mahasiswa Anda berhasil disimpan.');
    } catch (e) {
      Alert.alert('Gagal', 'Terjadi masalah saat menyimpan profil: ' + e.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // =================================================================
  // 6. ACTION HANDLERS (MATERIAL, NOTES, AI, TASKS, SCHEDULE)
  // =================================================================
  const handleToggleMaterialStudied = async (materialId) => {
    const updated = materials.map((m) =>
      m.id === materialId ? { ...m, isStudied: !m.isStudied } : m
    );
    setMaterials(updated);
    await persistData(STORAGE_KEYS.MATERIALS, updated);
  };

  const handleDeleteMaterial = (materialId) => {
    Alert.alert('Hapus Materi', 'Apakah kamu yakin ingin menghapus materi perkuliahan ini dari server?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const previousMaterials = [...materials];
          const updated = materials.filter((m) => m.id !== materialId);
          setMaterials(updated);
          await persistData(STORAGE_KEYS.MATERIALS, updated);
          if (viewingPhotoMaterial && viewingPhotoMaterial.id === materialId) {
            setViewingPhotoMaterial(null);
          }

          try {
            const result = await requestApi(`/materials/index.php?id=${materialId}`, {
              method: 'DELETE',
              requiresAuth: true,
            });
            if (!result.ok) {
              console.warn('[Material Delete] Server delete warning:', result.error);
            }
          } catch (e) {
            console.warn('[Material Delete] Network warning:', e.message);
          }
        },
      },
    ]);
  };

  const handleSaveMaterial = async (formData) => {
    let updated;
    const courseObj = courses.find((c) => c.id === formData.courseId) || courses[0];

    const generatedSummary =
      formData.summary ||
      `Ringkasan cerdas oleh StudyMate AI untuk mata kuliah ${courseObj.name} pada pertemuan ke-${formData.meetingNumber}. Mencakup fondasi teori, arsitektur, dan penerapan praktis untuk mendukung pembelajaran mandiri mahasiswa.`;

    const generatedKeyPoints = formData.keyPoints || [
      `Fokus utama topik adalah penguasaan ${formData.meetingTopic}.`,
      `Pahami implementasi dan pola penulisan kode pada materi pertemuan ke-${formData.meetingNumber}.`,
      'Gunakan catatan pribadi untuk mencatat penjelasan spesifik dari dosen pengampu.',
    ];

    const generatedQuiz = formData.quiz || [
      {
        question: `Apa konsep inti yang dibahas pada ${formData.title}?`,
        options: ['Pemahaman fondasi dan implementasi praktis', 'Hafalan tanpa latihan', 'Menunggu arahan asisten lab', 'Kompilasi tanpa pengujian'],
        correctIndex: 0,
        explanation: 'Pemahaman konsep dasar dan implementasi mandiri adalah kunci retensi materi kuliah jangka panjang.',
      },
    ];

    try {
      if (editingMaterial) {
        // PUT ke backend
        const result = await requestApi(`/materials/index.php?id=${editingMaterial.id}`, {
          method: 'PUT',
          body: {
            title: formData.title,
            meeting_topic: formData.meetingTopic,
            meeting_number: parseInt(formData.meetingNumber, 10) || 1,
            user_notes: formData.userNotes || '',
          },
          requiresAuth: true,
        });

        updated = materials.map((m) =>
          m.id === editingMaterial.id
            ? {
              ...m,
              ...formData,
              courseName: courseObj.name,
              summary: generatedSummary,
              keyPoints: generatedKeyPoints,
              quiz: generatedQuiz,
            }
            : m
        );
      } else {
        // POST ke backend
        const result = await requestApi('/materials/index.php', {
          method: 'POST',
          body: {
            title: formData.title,
            course_id: courseObj?.id ? parseInt(courseObj.id, 10) || null : null,
            course_name: courseObj?.name || 'Mata Kuliah',
            meeting_number: parseInt(formData.meetingNumber, 10) || 1,
            meeting_topic: formData.meetingTopic || '',
            file_type: formData.fileType || 'PDF',
            file_name: formData.fileName || '',
            file_size: formData.fileSize || '',
            user_notes: formData.userNotes || '',
            is_scanned: 0,
          },
          requiresAuth: true,
        });

        const newId = result.ok && result.data?.material?.id ? result.data.material.id : `mat_${Date.now()}`;
        const newMaterial = {
          id: newId,
          ...formData,
          courseName: courseObj.name,
          dateAdded: new Date().toISOString().split('T')[0],
          isStudied: false,
          userNotes: '',
          summary: generatedSummary,
          keyPoints: generatedKeyPoints,
          quiz: generatedQuiz,
        };
        updated = [newMaterial, ...materials];
      }

      setMaterials(updated);
      await persistData(STORAGE_KEYS.MATERIALS, updated);
      setMaterialModalVisible(false);
      setEditingMaterial(null);
    } catch (e) {
      Alert.alert('Peringatan', 'Materi disimpan ke cache lokal: ' + e.message);
      setMaterialModalVisible(false);
      setEditingMaterial(null);
    }
  };

  /**
   * handleSaveScannedMaterial:
   * WEEK 7 & 8: Menyimpan hasil pemindaian Smart Material Scanner
   * - Menyimpan foto ke direktori dokumen lokal perangkat (FileSystem.documentDirectory)
   * - Mengirim metadata ke backend REST API (/materials/index.php)
   * - Menyatukan materi ke dalam katalog mata kuliah & AsyncStorage
   */
  const handleSaveScannedMaterial = async (scannedData) => {
    try {
      const courseObj = courses.find((c) => c.id === scannedData.courseId) || courses[0];

      // 1. Salin foto dari cache kamera ke direktori dokumen persisten
      const persistentUri = await persistImageAsync(scannedData.imageUri);

      // 2. Kirim ke backend jika online
      let serverId = null;
      try {
        const result = await requestApi('/materials/index.php', {
          method: 'POST',
          body: {
            title: scannedData.title.trim(),
            course_id: courseObj?.id ? parseInt(courseObj.id, 10) || null : null,
            course_name: courseObj ? courseObj.name : 'Mata Kuliah',
            meeting_number: parseInt(scannedData.meetingNumber, 10) || 1,
            meeting_topic: scannedData.meetingTopic.trim() || `Dokumentasi Pertemuan ${scannedData.meetingNumber}`,
            file_type: 'SCAN',
            file_name: `Scan_${courseObj?.code || 'MAT'}_P${scannedData.meetingNumber}.jpg`,
            file_size: '1.4 MB (Foto Kamera)',
            photo_uri: persistentUri,
            is_scanned: 1,
            user_notes: scannedData.userNotes ? scannedData.userNotes.trim() : '',
          },
          requiresAuth: true,
        });
        if (result.ok && result.data?.material?.id) {
          serverId = result.data.material.id;
        }
      } catch (apiErr) {
        console.warn('[Scan Save] Backend API sync note:', apiErr.message);
      }

      // 3. Buat objek materi hasil scan lengkap
      const newScanned = {
        id: serverId || `scan_${Date.now()}`,
        title: scannedData.title.trim(),
        courseId: courseObj ? courseObj.id : (courses[0]?.id || 'crs_1'),
        courseName: courseObj ? courseObj.name : 'Mata Kuliah',
        meetingNumber: parseInt(scannedData.meetingNumber, 10) || 1,
        meetingTopic: scannedData.meetingTopic.trim() || `Dokumentasi Pertemuan ${scannedData.meetingNumber}`,
        fileType: 'SCAN',
        fileName: `Scan_${courseObj?.code || 'MAT'}_P${scannedData.meetingNumber}.jpg`,
        fileSize: '1.4 MB (Foto Kamera)',
        imageUri: persistentUri,
        photo_uri: persistentUri,
        isScanned: true,
        dateAdded: new Date().toISOString().split('T')[0],
        isStudied: false,
        userNotes: scannedData.userNotes ? scannedData.userNotes.trim() : '',
        summary: `Materi hasil pemindaian langsung (Smart Material Scanner) untuk mata kuliah ${courseObj?.name || ''} pada pertemuan ke-${scannedData.meetingNumber}. Dokumentasi visual papan tulis/slide dosen untuk referensi belajar mandiri.`,
        keyPoints: [
          `Dokumentasi visual langsung pertemuan ke-${scannedData.meetingNumber}.`,
          `Tersimpan secara lokal pada memori perangkat mahasiswa.`,
          scannedData.userNotes?.trim() ? `Catatan: ${scannedData.userNotes.trim()}` : 'Belum ada catatan khusus.',
        ],
        quiz: [
          {
            question: `Apa materi inti yang didokumentasikan pada foto ${scannedData.title.trim()}?`,
            options: [
              scannedData.meetingTopic.trim() || courseObj?.name || 'Materi Inti',
              'Catatan umum tanpa topik',
              'Jadwal perkuliahan',
              'Tugas kelompok',
            ],
            correctIndex: 0,
            explanation: `Materi foto ini mendokumentasikan pembahasan ${scannedData.meetingTopic.trim() || courseObj?.name}.`,
          },
        ],
      };

      const updated = [newScanned, ...materials];
      setMaterials(updated);
      await persistData(STORAGE_KEYS.MATERIALS, updated);
      setIsScannerVisible(false);

      Alert.alert(
        'Materi Scan Berhasil Disimpan! 🎉',
        `Foto materi "${newScanned.title}" telah tersimpan di katalog mata kuliah ${newScanned.courseName}. Anda dapat membukanya kembali kapan saja.`
      );
    } catch (err) {
      Alert.alert('Gagal Menyimpan', 'Terjadi kesalahan saat menyimpan foto materi: ' + err.message);
    }
  };

  const handleOpenNotes = (material) => {
    setActiveNotesMaterial(material);
    setCurrentNoteText(material.userNotes || '');
    setNotesModalVisible(true);
  };

  const handleSaveNotes = async () => {
    if (!activeNotesMaterial) return;
    const updated = materials.map((m) =>
      m.id === activeNotesMaterial.id ? { ...m, userNotes: currentNoteText } : m
    );
    setMaterials(updated);
    await persistData(STORAGE_KEYS.MATERIALS, updated);
    setNotesModalVisible(false);
    setActiveNotesMaterial(null);
  };

  const handleOpenAiAssistant = (material) => {
    setActiveAiMaterial(material);
    setAiSubTab('summary');
    setQuizRevealedMap({});
    setAiModalVisible(true);
  };

  // =================================================================
  // WEEK 8 – ANGGOTA 2: ASYNCHRONOUS TODO LIST API HANDLERS (TASKS)
  // 1. GET: Dilakukan di handleRefreshTasks() & loadAllData()
  // 2. Loading Indicator: tasksLoading & isSavingTask
  // 3. POST: handleSaveTask() menambah tugas ke REST API
  // 4. PATCH: handleToggleTaskCompleted() mengubah status via PATCH API
  // 5. DELETE: handleDeleteTask() menghapus tugas via DELETE API
  // 6. Error Handling: Try/Catch + Alert + Revert State (Optimistic Rollback)
  // =================================================================

  const handleToggleTaskCompleted = async (taskId) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const previousStatus = task.completed;
    const newStatus = !previousStatus;

    // Optimistic UI Update untuk UX responsif
    const previousTasks = [...tasks];
    const updated = tasks.map((t) =>
      t.id === taskId ? { ...t, completed: newStatus } : t
    );
    setTasks(updated);

    try {
      // 4. Mengubah Status Todo (PATCH ke server)
      const result = await requestApi(`/tasks/index.php?id=${taskId}`, {
        method: 'PATCH',
        body: { completed: newStatus },
        requiresAuth: true,
      });

      if (result.ok && result.data?.task) {
        // Sinkronisasi data resmi dari respons server
        const synced = tasks.map((t) =>
          t.id === taskId ? { ...t, completed: result.data.task.completed } : t
        );
        setTasks(synced);
        await persistData(STORAGE_KEYS.TASKS, synced);
      } else {
        // Rollback jika server menolak
        setTasks(previousTasks);
        Alert.alert('Gagal Memperbarui Status', result.error || 'Server tidak dapat memperbarui status tugas.');
      }
    } catch (e) {
      setTasks(previousTasks);
      Alert.alert('Kesalahan Jaringan', 'Gagal menghubungi server untuk memperbarui status tugas: ' + e.message);
    }
  };

  const handleDeleteTask = (taskId) => {
    Alert.alert('Hapus Tugas', 'Apakah kamu yakin ingin menghapus tugas perkuliahan ini dari server?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const previousTasks = [...tasks];
          const updated = tasks.filter((t) => t.id !== taskId);
          setTasks(updated);

          try {
            const result = await requestApi(`/tasks/index.php?id=${taskId}`, {
              method: 'DELETE',
              requiresAuth: true,
            });

            if (result.ok) {
              await persistData(STORAGE_KEYS.TASKS, updated);
            } else {
              setTasks(previousTasks);
              Alert.alert('Gagal Menghapus', result.error || 'Server menolak penghapusan tugas.');
            }
          } catch (e) {
            setTasks(previousTasks);
            Alert.alert('Kesalahan Jaringan', 'Gagal menghapus tugas dari server: ' + e.message);
          }
        },
      },
    ]);
  };

  const handleSaveTask = async (formData) => {
    if (isSavingTask) return;
    setIsSavingTask(true);
    const courseObj = courses.find((c) => c.id === formData.courseId) || courses[0];

    try {
      if (editingTask) {
        // 4. Update Todo (PATCH /tasks/index.php?id={id})
        const result = await requestApi(`/tasks/index.php?id=${editingTask.id}`, {
          method: 'PATCH',
          body: {
            title: formData.title,
            description: formData.description,
            deadline: formData.deadline,
            priority: formData.priority,
            course_id: courseObj?.id ? parseInt(courseObj.id, 10) || null : null,
            course_name: courseObj?.name || 'Mata Kuliah',
          },
          requiresAuth: true,
        });

        if (result.ok && result.data?.task) {
          const updated = tasks.map((t) =>
            t.id === editingTask.id
              ? { ...t, ...result.data.task, courseName: courseObj?.name || t.courseName }
              : t
          );
          setTasks(updated);
          await persistData(STORAGE_KEYS.TASKS, updated);
          setTaskModalVisible(false);
          setEditingTask(null);
        } else {
          Alert.alert('Gagal Menyimpan', result.error || 'Terjadi kesalahan saat memperbarui tugas.');
        }
      } else {
        // 3. Menambahkan Todo (POST /tasks/index.php)
        const result = await requestApi('/tasks/index.php', {
          method: 'POST',
          body: {
            title: formData.title,
            description: formData.description,
            deadline: formData.deadline,
            priority: formData.priority,
            course_id: courseObj?.id ? parseInt(courseObj.id, 10) || null : null,
            course_name: courseObj?.name || 'Mata Kuliah',
          },
          requiresAuth: true,
        });

        if (result.ok && result.data?.task) {
          const newTask = {
            ...result.data.task,
            courseName: courseObj?.name || 'Mata Kuliah',
          };
          const updated = [newTask, ...tasks];
          setTasks(updated);
          await persistData(STORAGE_KEYS.TASKS, updated);
          setTaskModalVisible(false);
          setEditingTask(null);
        } else {
          Alert.alert('Gagal Menambah Tugas', result.error || 'Server gagal menambahkan tugas.');
        }
      }
    } catch (e) {
      Alert.alert('Kesalahan', 'Gagal memproses penyimpanan tugas: ' + e.message);
    } finally {
      setIsSavingTask(false);
    }
  };

  const handlePickScheduleImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        processScheduleFile('Screenshot_Jadwal_KRS.png');
      }
    } catch (err) {
      processScheduleFile('Screenshot_Jadwal_Kuliah_Semester.png');
    }
  };

  const handlePickScheduleDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        processScheduleFile(result.assets[0].name || 'Jadwal_KRS_Akademik.pdf');
      }
    } catch (err) {
      processScheduleFile('Jadwal_Kuliah_Semester_Ganjil.pdf');
    }
  };

  const processScheduleFile = (fileName) => {
    setIsParsingSchedule(true);
    if (scheduleTimerRef.current) {
      clearTimeout(scheduleTimerRef.current);
    }
    scheduleTimerRef.current = setTimeout(async () => {
      scheduleTimerRef.current = null;
      setIsParsingSchedule(false);
      Alert.alert(
        'Jadwal Berhasil Dianalisis! 🚀',
        `StudyMate telah mendeteksi 4 Mata Kuliah dari dokumen "${fileName}" dan menyelaraskannya dengan jadwal belajar harian Anda.`
      );
      const newNotif = {
        id: `notif_${Date.now()}`,
        title: 'Jadwal Berhasil Disinkronkan',
        message: `Mata kuliah telah disesuaikan dengan berkas ${fileName}. Materi kini terhubung dengan hari kuliah.`,
        time: 'Baru saja',
        read: false,
        type: 'schedule',
      };
      const updatedNotifs = [newNotif, ...notifications];
      setNotifications(updatedNotifs);
      await persistData(STORAGE_KEYS.NOTIFICATIONS, updatedNotifs);
      setScheduleModalVisible(false);
    }, 1400);
  };

  // =================================================================
  // 7. COMPUTED DATA & DASHBOARD STATS
  // WEEK 13 – ANGGOTA 2: useMemo & useCallback untuk mencegah komputasi ulang
  // dan menjaga stabilitas referensi fungsi pada komponen React.memo
  // =================================================================
  const totalMaterials = materials.length;
  const studiedMaterialsCount = useMemo(
    () => materials.filter((m) => m.isStudied).length,
    [materials]
  );
  const unstudiedMaterialsCount = totalMaterials - studiedMaterialsCount;
  const studyProgressPercent =
    totalMaterials > 0 ? Math.round((studiedMaterialsCount / totalMaterials) * 100) : 0;

  const activeTasksCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // Peta statistik materi per mata kuliah (O(materials) sekali, bukan O(courses*materials))
  const courseMaterialStatsMap = useMemo(() => {
    const map = {};
    materials.forEach((m) => {
      if (!m.courseId) return;
      if (!map[m.courseId]) {
        map[m.courseId] = { total: 0, studied: 0 };
      }
      map[m.courseId].total += 1;
      if (m.isStudied) map[m.courseId].studied += 1;
    });
    return map;
  }, [materials]);

  const activeTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const completedTasks = useMemo(() => tasks.filter((t) => t.completed), [tasks]);

  const handleOpenNotifModal = useCallback(() => setNotifModalVisible(true), []);
  const handlePreviewPhoto = useCallback((m) => setViewingPhotoMaterial(m), []);
  const handleSelectCourseAndOpenMaterials = useCallback((course) => {
    setSelectedCourseFilter(course.id);
    setCurrentTab('Materials');
  }, []);

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      const query = materialSearchQuery.toLowerCase().trim();
      const matchSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.courseName.toLowerCase().includes(query) ||
        item.meetingTopic.toLowerCase().includes(query);

      const matchCourse =
        selectedCourseFilter === 'ALL' || item.courseId === selectedCourseFilter;

      const matchMeeting =
        selectedMeetingFilter === 'ALL' ||
        String(item.meetingNumber) === String(selectedMeetingFilter);

      const matchStatus =
        selectedStatusFilter === 'ALL' ||
        (selectedStatusFilter === 'STUDIED' && item.isStudied) ||
        (selectedStatusFilter === 'UNSTUDIED' && !item.isStudied);

      return matchSearch && matchCourse && matchMeeting && matchStatus;
    });
  }, [
    materials,
    materialSearchQuery,
    selectedCourseFilter,
    selectedMeetingFilter,
    selectedStatusFilter,
  ]);

  const todayCourse = useMemo(() => {
    if (!courses || courses.length === 0) return null;
    const daysMap = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const currentDay = daysMap[new Date().getDay()];
    const found = courses.find((c) => c.day && c.day.toLowerCase() === currentDay.toLowerCase());
    return found || courses[0] || null;
  }, [courses]);

  const recommendedMaterial = useMemo(() => {
    if (!materials || materials.length === 0) return null;
    if (!todayCourse) return materials[0] || null;
    const unread = materials.find(
      (m) => m.courseId === todayCourse.id && !m.isStudied
    );
    return unread || materials.find((m) => m.courseId === todayCourse.id) || materials[0] || null;
  }, [todayCourse, materials]);

  // =================================================================
  // 8. SCREEN RENDERERS WITH OPTIMAL SCROLLING & RESPONSIVENESS
  // =================================================================

  // =================================================================
  // SPRINT 04 – ANGGOTA 2: AUTH SCREENS (Login & Register)
  // Ditampilkan jika isAuthenticated === false
  // =================================================================
  const renderAuthScreen = () => {
    const isRegister = authScreen === 'register';

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={COLORS.background} />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
            paddingVertical: 32,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo & Brand */}
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 22,
                backgroundColor: COLORS.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
                shadowColor: COLORS.primary,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 8,
              }}
            >
              <Ionicons name="school" size={36} color="#FFFFFF" />
            </View>
            <Text style={{ fontSize: 26, fontWeight: '900', color: COLORS.textPrimary }}>
              StudyMate
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 4 }}>
              Personal Study Material Organizer
            </Text>
          </View>

          {/* Card Auth */}
          <View
            style={{
              backgroundColor: COLORS.card,
              borderRadius: 20,
              padding: 24,
              borderWidth: 1,
              borderColor: COLORS.cardBorder,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.06,
              shadowRadius: 12,
              elevation: 4,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                fontWeight: '800',
                color: COLORS.textPrimary,
                marginBottom: 4,
              }}
            >
              {isRegister ? 'Buat Akun Baru' : 'Selamat Datang Kembali 👋'}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: COLORS.textMuted,
                marginBottom: 20,
              }}
            >
              {isRegister
                ? 'Daftarkan akun mahasiswa untuk mulai belajar'
                : 'Masuk untuk melanjutkan belajarmu'}
            </Text>

            {/* Name (Register only) */}
            {isRegister && (
              <View style={{ marginBottom: 14 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 }}>
                  Nama Lengkap
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: COLORS.inputBackground,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.cardBorder,
                    paddingHorizontal: 14,
                    height: 48,
                  }}
                >
                  <Ionicons name="person-outline" size={18} color={COLORS.textMuted} />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 10,
                      fontSize: 15,
                      color: COLORS.textPrimary,
                    }}
                    placeholder="Nama lengkap kamu"
                    placeholderTextColor={COLORS.textMuted}
                    value={authName}
                    onChangeText={setAuthName}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            {/* Email */}
            <View style={{ marginBottom: 14 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 }}>
                Email Mahasiswa
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: COLORS.inputBackground,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  paddingHorizontal: 14,
                  height: 48,
                }}
              >
                <Ionicons name="mail-outline" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={{
                    flex: 1,
                    marginLeft: 10,
                    fontSize: 15,
                    color: COLORS.textPrimary,
                  }}
                  placeholder="email@kampus.ac.id"
                  placeholderTextColor={COLORS.textMuted}
                  value={authEmail}
                  onChangeText={setAuthEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Password */}
            <View style={{ marginBottom: isRegister ? 14 : 20 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 }}>
                Password
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: COLORS.inputBackground,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  paddingHorizontal: 14,
                  height: 48,
                }}
              >
                <Ionicons name="lock-closed-outline" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={{
                    flex: 1,
                    marginLeft: 10,
                    fontSize: 15,
                    color: COLORS.textPrimary,
                  }}
                  placeholder="Minimal 6 karakter"
                  placeholderTextColor={COLORS.textMuted}
                  value={authPassword}
                  onChangeText={setAuthPassword}
                  secureTextEntry={!showAuthPassword}
                />
                <TouchableOpacity onPress={() => setShowAuthPassword((v) => !v)}>
                  <Ionicons
                    name={showAuthPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password (Register only) */}
            {isRegister && (
              <View style={{ marginBottom: 20 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 }}>
                  Konfirmasi Password
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: COLORS.inputBackground,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.cardBorder,
                    paddingHorizontal: 14,
                    height: 48,
                  }}
                >
                  <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.textMuted} />
                  <TextInput
                    style={{
                      flex: 1,
                      marginLeft: 10,
                      fontSize: 15,
                      color: COLORS.textPrimary,
                    }}
                    placeholder="Ulangi password"
                    placeholderTextColor={COLORS.textMuted}
                    value={authConfirmPassword}
                    onChangeText={setAuthConfirmPassword}
                    secureTextEntry
                  />
                </View>
              </View>
            )}

            {/* Error Message */}
            {!!authError && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  backgroundColor: COLORS.roseLight,
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: '#FECACA',
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.rose} style={{ marginTop: 1 }} />
                <Text style={{ flex: 1, marginLeft: 8, fontSize: 13, color: COLORS.rose, fontWeight: '600' }}>
                  {authError}
                </Text>
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={{
                backgroundColor: isAuthLoading ? COLORS.textMuted : COLORS.primary,
                borderRadius: 14,
                height: 50,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
              onPress={() => (isRegister ? handleApiRegister() : handleApiLogin())}
              disabled={isAuthLoading}
              activeOpacity={0.8}
            >
              {isAuthLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons
                    name={isRegister ? 'person-add-outline' : 'log-in-outline'}
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginLeft: 8 }}>
                    {isRegister ? 'Daftar Sekarang' : 'Masuk ke StudyMate'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Switch Login/Register */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
            <Text style={{ fontSize: 14, color: COLORS.textMuted }}>
              {isRegister ? 'Sudah punya akun? ' : 'Belum punya akun? '}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setAuthScreen(isRegister ? 'login' : 'register');
                setAuthError('');
                setAuthName('');
                setAuthPassword('');
                setAuthConfirmPassword('');
              }}
            >
              <Text style={{ fontSize: 14, color: COLORS.primary, fontWeight: '800' }}>
                {isRegister ? 'Login' : 'Daftar'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Note HTTPS */}
          <Text
            style={{
              fontSize: 10,
              color: COLORS.textMuted,
              textAlign: 'center',
              marginTop: 16,
              lineHeight: 15,
            }}
          >
            {'🔒'} Koneksi lokal menggunakan HTTP (pengembangan).{'\n'}
            Deploy produksi wajib menggunakan HTTPS.
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  };

  // SCREEN 1: DASHBOARD AKTIVITAS BELAJAR (Anggota 1)
  const renderHomeScreen = () => (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: scrollContentPaddingBottom },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <AppHeader
        title="Dashboard Belajar"
        subtitle={`Semangat, ${(apiUser?.name || userProfile.name || 'Mahasiswa').trim().split(' ')[0]}! 🔥`}
        unreadCount={unreadNotifCount}
        onOpenNotif={() => setNotifModalVisible(true)}
      />

      {/* Week 6: Offline Banner */}
      <OfflineBanner
        isOffline={isOffline}
        onRetry={checkServerConnectivity}
        isRetrying={isCheckingConnection}
      />

      {/* Hero Progress Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroBannerContent}>
          <View style={styles.heroStreakRow}>
            <Ionicons name="flame" size={18} color="#F59E0B" />
            <Text style={styles.heroStreakText}>
              {userProfile.studyStreakDays} Hari Belajar Berturut-turut!
            </Text>
          </View>
          <Text style={styles.heroTitle}>Progres Semester Ini</Text>
          <Text style={styles.heroSubtitle}>
            {studiedMaterialsCount} dari {totalMaterials} materi telah kamu kuasai ({studyProgressPercent}%)
          </Text>

          <View style={styles.heroProgressBarBg}>
            <View
              style={[
                styles.heroProgressBarFill,
                { width: `${Math.min(100, Math.max(0, studyProgressPercent))}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Responsive Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Materi"
          value={totalMaterials}
          subtitle="Tersimpan di Cloud"
          icon="library-outline"
          iconColor={COLORS.primary}
          bgColor={COLORS.primaryLight}
          cardWidth={statCardWidth}
        />
        <StatCard
          title="Sudah Dibaca"
          value={studiedMaterialsCount}
          subtitle="Tuntas dipahami"
          icon="checkmark-done-circle-outline"
          iconColor={COLORS.emerald}
          bgColor={COLORS.emeraldLight}
          cardWidth={statCardWidth}
        />
        <StatCard
          title="Belum Dipelajari"
          value={unstudiedMaterialsCount}
          subtitle="Perlu di-review"
          icon="time-outline"
          iconColor={COLORS.amber}
          bgColor={COLORS.amberLight}
          cardWidth={statCardWidth}
        />
        <StatCard
          title="Tugas Aktif"
          value={activeTasksCount}
          subtitle="Perlu diselesaikan"
          icon="alarm-outline"
          iconColor={COLORS.rose}
          bgColor={COLORS.roseLight}
          cardWidth={statCardWidth}
        />
      </View>

      {/* Responsive Quick Action Bar */}
      <View style={styles.quickActionBar}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => {
            setEditingMaterial(null);
            setMaterialModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: COLORS.primaryLight }]}>
            <Ionicons name="cloud-upload" size={20} color={COLORS.primary} />
          </View>
          <Text style={[styles.quickActionLabel, isSmallScreen && { fontSize: 10 }]} numberOfLines={1}>
            Upload Materi
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setScheduleModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: COLORS.secondaryLight }]}>
            <Ionicons name="scan-outline" size={20} color={COLORS.secondary} />
          </View>
          <Text style={[styles.quickActionLabel, isSmallScreen && { fontSize: 10 }]} numberOfLines={1}>
            Upload Jadwal
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => {
            setEditingTask(null);
            setTaskModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: COLORS.amberLight }]}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.amber} />
          </View>
          <Text style={[styles.quickActionLabel, isSmallScreen && { fontSize: 10 }]} numberOfLines={1}>
            Tambah Tugas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => {
            if (materials.length > 0) handleOpenAiAssistant(materials[0]);
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: COLORS.accentLight }]}>
            <Ionicons name="sparkles" size={20} color={COLORS.accent} />
          </View>
          <Text style={[styles.quickActionLabel, isSmallScreen && { fontSize: 10 }]} numberOfLines={1}>
            AI Assistant
          </Text>
        </TouchableOpacity>
      </View>

      {/* Recommended Today's Study Section */}
      <View style={styles.sectionHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle} numberOfLines={1}>
            Rekomendasi Belajar Hari Ini 🎯
          </Text>
          <Text style={styles.sectionSubtitle} numberOfLines={1}>
            {todayCourse ? `Sesuai jadwal: ${todayCourse.name} (${todayCourse.day})` : 'Belum ada jadwal mata kuliah hari ini'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => setCurrentTab('Materials')} activeOpacity={0.7}>
          <Text style={styles.sectionActionText}>Semua</Text>
        </TouchableOpacity>
      </View>

      {recommendedMaterial ? (
        <MaterialCard
          material={recommendedMaterial}
          onPress={(m) => handleOpenAiAssistant(m)}
          onToggleStudied={handleToggleMaterialStudied}
          onOpenAi={handleOpenAiAssistant}
          onOpenNotes={handleOpenNotes}
          onDelete={handleDeleteMaterial}
        />
      ) : (
        <EmptyState
          title="Belum ada materi untuk hari ini"
          subtitle="Tambahkan mata kuliah dan materi agar StudyMate dapat menyelaraskan jadwal belajarmu."
          actionText="+ Tambah Materi"
          onAction={() => {
            setEditingMaterial(null);
            setMaterialModalVisible(true);
          }}
        />
      )}

      {/* Urgent Tasks Section */}
      <View style={[styles.sectionHeaderRow, { marginTop: 20 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle} numberOfLines={1}>
            Tugas Mendekati Deadline ⏳
          </Text>
          <Text style={styles.sectionSubtitle} numberOfLines={1}>
            Kumpulkan sebelum batas waktu berakhir
          </Text>
        </View>
        <TouchableOpacity onPress={() => setCurrentTab('Tasks')} activeOpacity={0.7}>
          <Text style={styles.sectionActionText}>Semua</Text>
        </TouchableOpacity>
      </View>

      {tasks
        .filter((t) => !t.completed)
        .slice(0, 2)
        .map((t) => (
          <TaskItem
            key={t.id}
            task={t}
            onToggle={handleToggleTaskCompleted}
            onDelete={handleDeleteTask}
          />
        ))}

      {tasks.length === 0 ? (
        <EmptyState
          title="Belum Ada Tugas Kuliah"
          subtitle="Tambahkan tugas perkuliahan untuk memantau deadline belajarmu."
          actionText="+ Tambah Tugas"
          onAction={() => {
            setEditingTask(null);
            setTaskModalVisible(true);
          }}
        />
      ) : activeTasksCount === 0 ? (
        <View style={styles.allClearCard}>
          <Ionicons name="checkmark-done-circle" size={32} color={COLORS.emerald} />
          <Text style={styles.allClearTitle}>Semua Tugas Tuntas!</Text>
          <Text style={styles.allClearSubtitle}>Kerja bagus! Waktunya me-review materi berikutnya.</Text>
        </View>
      ) : null}
    </ScrollView>
  );

  // SCREEN 2: DAFTAR MATA KULIAH & DETAIL PERTEMUAN (Anggota 2)
  // WEEK 13 – ANGGOTA 2: Virtualized FlatList rendering
  const renderCoursesScreen = () => (
    <FlatList
      style={styles.screenContainer}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: scrollContentPaddingBottom },
      ]}
      showsVerticalScrollIndicator={false}
      data={courses}
      keyExtractor={(item) => String(item.id)}
      initialNumToRender={8}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      ListHeaderComponent={
        <>
          <AppHeader
            title="Mata Kuliah"
            subtitle="Semester Ganjil 2026/2027"
            unreadCount={unreadNotifCount}
            onOpenNotif={handleOpenNotifModal}
          />

          {/* Week 6: Offline Banner */}
          <OfflineBanner
            isOffline={isOffline}
            onRetry={handleRefreshCourses}
            isRetrying={coursesLoading || isCheckingConnection}
          />

          {/* Week 6: Error State dengan tombol Retry */}
          {coursesError && (
            <ApiErrorCard
              title="Koneksi Data Mata Kuliah"
              message={coursesError}
              onRetry={handleRefreshCourses}
              isRetrying={coursesLoading}
            />
          )}

          {/* Week 6: Loading State */}
          {coursesLoading && <InlineLoadingIndicator message="Memperbarui data mata kuliah..." />}

          <View style={styles.screenBannerRow}>
            <Text style={styles.screenBannerText}>
              Kelola materi perkuliahan berdasarkan mata kuliah dan pertemuan 1-16 secara terstruktur.
            </Text>
            <TouchableOpacity
              style={styles.primaryAddButton}
              onPress={() => {
                setEditingCourse(null);
                setCourseModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.primaryAddButtonText}>Tambah</Text>
            </TouchableOpacity>
          </View>
        </>
      }
      renderItem={({ item: course }) => {
        const stats = courseMaterialStatsMap[course.id] || { total: 0, studied: 0 };
        return (
          <CourseCard
            course={course}
            materialCount={stats.total}
            studiedCount={stats.studied}
            onPress={handleSelectCourseAndOpenMaterials}
          />
        );
      }}
      ListEmptyComponent={
        <EmptyState
          title="Belum Ada Mata Kuliah"
          subtitle="Tambahkan mata kuliah atau unggah jadwal kuliah untuk membuat otomatis."
          actionText="+ Tambah Mata Kuliah"
          onAction={() => setCourseModalVisible(true)}
        />
      }
    />
  );

  // SCREEN 3: KATALOG MATERI - SEARCH & FILTER (Anggota 2)
  const renderMaterialsScreen = () => {
    const meetingNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

    return (
      <View style={styles.screenContainer}>
        {/* Fixed Header & Search Section to maintain high performance */}
        <View style={styles.materialsHeaderWrapper}>
          <AppHeader
            title="Katalog Materi"
            subtitle="Organisasi per Matkul & Pertemuan"
            unreadCount={unreadNotifCount}
            onOpenNotif={() => setNotifModalVisible(true)}
          />

          {/* Week 6: Offline Banner */}
          <OfflineBanner
            isOffline={isOffline}
            onRetry={handleRefreshMaterials}
            isRetrying={materialsLoading || isCheckingConnection}
          />

          {/* Week 6: Error State */}
          {materialsError && (
            <ApiErrorCard
              title="Katalog Materi Perkuliahan"
              message={materialsError}
              onRetry={handleRefreshMaterials}
              isRetrying={materialsLoading}
            />
          )}

          {/* Week 6: Loading State */}
          {materialsLoading && <InlineLoadingIndicator message="Menyinkronkan materi perkuliahan..." />}

          {/* Search Bar */}
          <View style={styles.searchBarContainer}>
            <Ionicons name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari modul, topik pertemuan, mata kuliah..."
              placeholderTextColor={COLORS.textMuted}
              value={materialSearchQuery}
              onChangeText={setMaterialSearchQuery}
            />
            {materialSearchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setMaterialSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Status Filter Chips */}
          <View style={styles.filterPillRow}>
            <TouchableOpacity
              style={[
                styles.statusFilterPill,
                selectedStatusFilter === 'ALL' && styles.statusFilterPillActive,
              ]}
              onPress={() => setSelectedStatusFilter('ALL')}
            >
              <Text
                style={[
                  styles.statusFilterText,
                  selectedStatusFilter === 'ALL' && styles.statusFilterTextActive,
                ]}
              >
                Semua ({materials.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statusFilterPill,
                selectedStatusFilter === 'UNSTUDIED' && styles.statusFilterPillActive,
              ]}
              onPress={() => setSelectedStatusFilter('UNSTUDIED')}
            >
              <Text
                style={[
                  styles.statusFilterText,
                  selectedStatusFilter === 'UNSTUDIED' && styles.statusFilterTextActive,
                ]}
              >
                Belum Dibaca ({unstudiedMaterialsCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statusFilterPill,
                selectedStatusFilter === 'STUDIED' && styles.statusFilterPillActive,
              ]}
              onPress={() => setSelectedStatusFilter('STUDIED')}
            >
              <Text
                style={[
                  styles.statusFilterText,
                  selectedStatusFilter === 'STUDIED' && styles.statusFilterTextActive,
                ]}
              >
                Selesai ({studiedMaterialsCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Horizontal Course Filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalFilterScroll}
            contentContainerStyle={{ paddingRight: 16 }}
          >
            <TouchableOpacity
              style={[
                styles.courseFilterChip,
                selectedCourseFilter === 'ALL' && styles.courseFilterChipActive,
              ]}
              onPress={() => setSelectedCourseFilter('ALL')}
            >
              <Text
                style={[
                  styles.courseFilterChipText,
                  selectedCourseFilter === 'ALL' && styles.courseFilterChipTextActive,
                ]}
              >
                Semua Matkul
              </Text>
            </TouchableOpacity>

            {courses.map((crs) => (
              <TouchableOpacity
                key={crs.id}
                style={[
                  styles.courseFilterChip,
                  selectedCourseFilter === crs.id && styles.courseFilterChipActive,
                  selectedCourseFilter === crs.id && { backgroundColor: crs.color },
                ]}
                onPress={() => setSelectedCourseFilter(crs.id)}
              >
                <Text
                  style={[
                    styles.courseFilterChipText,
                    selectedCourseFilter === crs.id && styles.courseFilterChipTextActive,
                  ]}
                >
                  {crs.code}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Horizontal Meeting Filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.meetingFilterScroll}
            contentContainerStyle={{ paddingRight: 16 }}
          >
            <TouchableOpacity
              style={[
                styles.meetingFilterChip,
                selectedMeetingFilter === 'ALL' && styles.meetingFilterChipActive,
              ]}
              onPress={() => setSelectedMeetingFilter('ALL')}
            >
              <Text
                style={[
                  styles.meetingFilterChipText,
                  selectedMeetingFilter === 'ALL' && styles.meetingFilterChipTextActive,
                ]}
              >
                Semua Pertemuan
              </Text>
            </TouchableOpacity>
            {meetingNumbers.slice(0, 8).map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.meetingFilterChip,
                  selectedMeetingFilter === String(num) && styles.meetingFilterChipActive,
                ]}
                onPress={() => setSelectedMeetingFilter(String(num))}
              >
                <Text
                  style={[
                    styles.meetingFilterChipText,
                    selectedMeetingFilter === String(num) && styles.meetingFilterChipTextActive,
                  ]}
                >
                  Pertemuan {num}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Virtualized Materials List with bottom padding (WEEK 13: FlatList) */}
        <FlatList
          style={{ flex: 1, paddingHorizontal: 16 }}
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: scrollContentPaddingBottom,
          }}
          showsVerticalScrollIndicator={false}
          data={filteredMaterials}
          keyExtractor={(item) => String(item.id)}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          ListHeaderComponent={
            <View style={styles.listHeaderRow}>
              <Text style={styles.listCountText}>
                Menampilkan {filteredMaterials.length} materi
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* WEEK 7 – ANGGOTA 1 & 2: Tombol Scan Materi Kamera HP */}
                <TouchableOpacity
                  style={styles.scanMaterialBtn}
                  onPress={() => setIsScannerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera" size={15} color="#FFFFFF" />
                  <Text style={styles.scanMaterialBtnText}>Scan Materi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.addMaterialSmallBtn}
                  onPress={() => {
                    setEditingMaterial(null);
                    setMaterialModalVisible(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="cloud-upload" size={14} color="#FFFFFF" />
                  <Text style={styles.addMaterialSmallBtnText}>Upload</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <MaterialCard
              material={item}
              onPress={handleOpenAiAssistant}
              onToggleStudied={handleToggleMaterialStudied}
              onOpenAi={handleOpenAiAssistant}
              onOpenNotes={handleOpenNotes}
              onDelete={handleDeleteMaterial}
              onPreviewImage={handlePreviewPhoto}
            />
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 32, paddingHorizontal: 20 }}>
              <Ionicons name="document-text-outline" size={52} color={COLORS.textMuted} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginTop: 12 }}>
                Tidak ada materi yang cocok
              </Text>
              <Text style={{ fontSize: 13, color: COLORS.textMuted, textAlign: 'center', marginTop: 4, marginBottom: 18 }}>
                Pindai papan tulis / slide dosen menggunakan kamera HP atau unggah berkas materi baru.
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.scanMaterialBtn, { paddingHorizontal: 16, paddingVertical: 10 }]}
                  onPress={() => setIsScannerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                  <Text style={[styles.scanMaterialBtnText, { fontSize: 13 }]}>Scan Materi HP</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addMaterialSmallBtn, { paddingHorizontal: 16, paddingVertical: 10 }]}
                  onPress={() => {
                    setEditingMaterial(null);
                    setMaterialModalVisible(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="cloud-upload" size={16} color="#FFFFFF" />
                  <Text style={[styles.addMaterialSmallBtnText, { fontSize: 13 }]}>Upload Berkas</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        />
      </View>
    );
  };

  // SCREEN 4: PENGELOLAAN TUGAS DAN DEADLINE (Anggota 2)
  const renderTasksScreen = () => {
    return (
      <ScrollView
        style={styles.screenContainer}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: scrollContentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title="Tugas & Deadline"
          subtitle="Pantau Target Akademik"
          unreadCount={unreadNotifCount}
          onOpenNotif={() => setNotifModalVisible(true)}
        />

        {/* Week 6: Offline Banner */}
        <OfflineBanner
          isOffline={isOffline}
          onRetry={handleRefreshTasks}
          isRetrying={tasksLoading || isCheckingConnection}
        />

        {/* Week 6: Error State dengan tombol Retry */}
        {tasksError && (
          <ApiErrorCard
            title="Daftar Tugas & Deadline"
            message={tasksError}
            onRetry={handleRefreshTasks}
            isRetrying={tasksLoading}
          />
        )}

        {/* Week 6: Loading State */}
        {tasksLoading && <InlineLoadingIndicator message="Memuat daftar tugas..." />}

        <View style={styles.screenBannerRow}>
          <Text style={styles.screenBannerText}>
            Jangan biarkan tugas terlewat. Setiap tugas terhubung langsung dengan mata kuliah.
          </Text>
          <TouchableOpacity
            style={styles.primaryAddButton}
            onPress={() => {
              setEditingTask(null);
              setTaskModalVisible(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.primaryAddButtonText}>Tambah</Text>
          </TouchableOpacity>
        </View>

        {/* Section Aktif */}
        <Text style={[styles.sectionTitle, { marginTop: 12, marginBottom: 8 }]}>
          Tugas Aktif ({activeTasks.length})
        </Text>

        {activeTasks.map((t) => (
          <TaskItem
            key={t.id}
            task={t}
            onToggle={handleToggleTaskCompleted}
            onDelete={handleDeleteTask}
          />
        ))}

        {tasks.length === 0 ? (
          <EmptyState
            title="Belum Ada Tugas Perkuliahan"
            subtitle="Buat tugas pertamamu untuk memantau deadline akademik secara teratur."
            actionText="+ Tambah Tugas Baru"
            onAction={() => {
              setEditingTask(null);
              setTaskModalVisible(true);
            }}
          />
        ) : activeTasks.length === 0 ? (
          <View style={styles.allClearCard}>
            <Ionicons name="checkmark-done-circle" size={32} color={COLORS.emerald} />
            <Text style={styles.allClearTitle}>Tidak Ada Tugas Tertunda</Text>
            <Text style={styles.allClearSubtitle}>Semua deadline telah berhasil kamu selesaikan!</Text>
          </View>
        ) : null}

        {/* Section Selesai */}
        {completedTasks.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 8 }]}>
              Sudah Selesai ({completedTasks.length})
            </Text>
            {completedTasks.map((t) => (
              <TaskItem
                key={t.id}
                task={t}
                onToggle={handleToggleTaskCompleted}
                onDelete={handleDeleteTask}
              />
            ))}
          </>
        )}
      </ScrollView>
    );
  };

  // SCREEN 5: JADWAL KULIAH, PENGATURAN & PROFIL (Anggota 2 & 3)
  const renderScheduleProfileScreen = () => (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: scrollContentPaddingBottom },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <AppHeader
        title="Jadwal & Profil"
        subtitle="Sinkronisasi & Pengaturan"
        unreadCount={unreadNotifCount}
        onOpenNotif={() => setNotifModalVisible(true)}
      />

      {/* Profil Mahasiswa Card */}
      <View style={styles.profileHeroCard}>
        <View style={styles.profileAvatarBox}>
          {profileAvatarUri ? (
            <Image
              source={{ uri: profileAvatarUri }}
              style={{ width: 60, height: 60, borderRadius: 30 }}
            />
          ) : (
            <Text style={styles.profileAvatarInitials}>
              {(apiUser?.name || userProfile.name || 'SM')
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </Text>
          )}
        </View>
        <View style={styles.profileInfoCol}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.profileNameText, { flex: 1, marginRight: 8 }]} numberOfLines={1}>
              {apiUser?.name || userProfile.name}
            </Text>
            {/* WEEK 8 – ANGGOTA 3: Tombol Edit Profil */}
            <TouchableOpacity
              style={styles.editProfilePillBtn}
              onPress={() => {
                setEditProfilePhotoUri(null);
                setEditProfilePhotoPreview(profileAvatarUri);
                setIsEditProfileVisible(true);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={13} color={COLORS.primary} />
              <Text style={styles.editProfilePillBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.profileNimText} numberOfLines={1}>
            Email: {apiUser?.email || userProfile.email || 'mahasiswa@studymate.id'}
          </Text>
          {(apiUser?.major || userProfile.major) ? (
            <Text style={styles.profileMajorText} numberOfLines={1}>
              {apiUser?.major || userProfile.major}
              {(apiUser?.semester || userProfile.semester)
                ? ` · Semester ${apiUser?.semester || userProfile.semester}`
                : ''}
            </Text>
          ) : null}
          {(apiUser?.university || userProfile.university || userProfile.campus) ? (
            <Text style={styles.profileCampusText} numberOfLines={1}>
              {apiUser?.university || userProfile.university || userProfile.campus}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Upload Jadwal Support Card */}
      <View style={styles.scheduleUploadCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
          <View style={styles.scheduleIconCircle}>
            <Ionicons name="document-attach" size={22} color={COLORS.primary} />
          </View>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.scheduleUploadTitle}>Upload Jadwal Kuliah (PDF / Screenshot)</Text>
            <Text style={styles.scheduleUploadDesc}>
              Jadwal kuliah digunakan sebagai pendukung untuk menghubungkan materi dengan aktivitas belajar harian.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.uploadScheduleButton}
          onPress={() => setScheduleModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
          <Text style={styles.uploadScheduleButtonText}>Unggah Jadwal KRS</Text>
        </TouchableOpacity>
      </View>

      {/* Jadwal Kuliah Mingguan Preview */}
      <Text style={[styles.sectionTitle, { marginTop: 18, marginBottom: 10 }]}>
        Jadwal Kuliah Mingguan 📅
      </Text>

      {courses.map((crs) => (
        <View key={crs.id} style={styles.scheduleItemRow}>
          <View style={[styles.scheduleDayBadge, { backgroundColor: crs.color }]}>
            <Text style={styles.scheduleDayText}>{crs.day}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.scheduleCourseName} numberOfLines={1}>
              {crs.name}
            </Text>
            <Text style={styles.scheduleTimeRoom} numberOfLines={1}>
              ⏰ {crs.time} • 📍 {crs.room}
            </Text>
          </View>
          <Badge label={`${crs.sks} SKS`} color={crs.color} bg={crs.color + '18'} />
        </View>
      ))}

      {courses.length === 0 && (
        <EmptyState
          title="Belum Ada Jadwal Kuliah"
          subtitle="Tambahkan mata kuliah atau unggah berkas jadwal KRS untuk membuat jadwal mingguan."
          actionText="+ Tambah Mata Kuliah"
          onAction={() => {
            setEditingCourse(null);
            setCourseModalVisible(true);
          }}
        />
      )}

      {/* WEEK 12 – ANGGOTA 2: Tema Tampilan (Light Mode & Dark Mode) */}
      <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>
        Tema Tampilan 🎨
      </Text>

      <View style={styles.settingsContainer}>
        <View style={styles.settingRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons
                name={isDarkMode ? 'moon' : 'sunny'}
                size={17}
                color={isDarkMode ? COLORS.amber : COLORS.primary}
              />
              <Text style={styles.settingLabel}>Mode Gelap (Dark Mode)</Text>
            </View>
            <Text style={styles.settingDesc}>
              {isDarkMode
                ? 'Tema gelap aktif dan tersimpan otomatis.'
                : 'Tema terang aktif dan tersimpan otomatis.'}
            </Text>
          </View>
          <Switch
            value={isDarkMode}
            onValueChange={toggleTheme}
            trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
          />
        </View>

        <View style={styles.settingDivider} />

        <View style={{ flexDirection: 'row', gap: 10, paddingTop: 10 }}>
          <TouchableOpacity
            onPress={() => setThemeMode('light')}
            activeOpacity={0.8}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: !isDarkMode ? COLORS.primary : COLORS.cardBorder,
              backgroundColor: !isDarkMode ? COLORS.primaryLight : COLORS.inputBackground,
            }}
          >
            <Ionicons
              name="sunny-outline"
              size={16}
              color={!isDarkMode ? COLORS.primary : COLORS.textSecondary}
            />
            <Text
              style={{
                marginLeft: 6,
                fontSize: 13,
                fontWeight: '700',
                color: !isDarkMode ? COLORS.primary : COLORS.textSecondary,
              }}
            >
              Light Mode
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setThemeMode('dark')}
            activeOpacity={0.8}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: isDarkMode ? COLORS.primary : COLORS.cardBorder,
              backgroundColor: isDarkMode ? COLORS.primaryLight : COLORS.inputBackground,
            }}
          >
            <Ionicons
              name="moon-outline"
              size={16}
              color={isDarkMode ? COLORS.primary : COLORS.textSecondary}
            />
            <Text
              style={{
                marginLeft: 6,
                fontSize: 13,
                fontWeight: '700',
                color: isDarkMode ? COLORS.primary : COLORS.textSecondary,
              }}
            >
              Dark Mode
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Pengaturan Notifikasi */}
      <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>
        Preferensi Notifikasi & AI ⚙️
      </Text>

      <View style={styles.settingsContainer}>
        <View style={styles.settingRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.settingLabel}>Pengingat Materi Sebelum Kuliah</Text>
            <Text style={styles.settingDesc}>Notifikasi materi yang belum dipelajari sebelum jam kelas.</Text>
          </View>
          <Switch
            value={settings.notifyBeforeClass}
            onValueChange={(val) => {
              const updated = { ...settings, notifyBeforeClass: val };
              setSettings(updated);
              persistData(STORAGE_KEYS.SETTINGS, updated);
            }}
            trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
          />
        </View>

        <View style={styles.settingDivider} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.settingLabel}>Peringatan Deadline Tugas H-1</Text>
            <Text style={styles.settingDesc}>Ingatkan otomatis sebelum deadline tugas berakhir.</Text>
          </View>
          <Switch
            value={settings.notifyDeadlines}
            onValueChange={(val) => {
              const updated = { ...settings, notifyDeadlines: val };
              setSettings(updated);
              persistData(STORAGE_KEYS.SETTINGS, updated);
            }}
            trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
          />
        </View>

        <View style={styles.settingDivider} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.settingLabel}>Auto-Generate Ringkasan AI</Text>
            <Text style={styles.settingDesc}>Otomatis ekstrak poin penting saat mengunggah materi baru.</Text>
          </View>
          <Switch
            value={settings.autoSummarizeAi}
            onValueChange={(val) => {
              const updated = { ...settings, autoSummarizeAi: val };
              setSettings(updated);
              persistData(STORAGE_KEYS.SETTINGS, updated);
            }}
            trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
          />
        </View>

        <View style={styles.settingDivider} />

        {/* WEEK 7 – ANGGOTA 3: Shake to Refresh Setting Toggle */}
        <View style={styles.settingRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="phone-portrait-outline" size={16} color={COLORS.primary} />
              <Text style={styles.settingLabel}>Goyangkan HP untuk Refresh</Text>
            </View>
            <Text style={styles.settingDesc}>Goyangkan perangkat untuk memperbarui data StudyMate.</Text>
          </View>
          <Switch
            value={settings.shakeToRefresh !== false}
            onValueChange={(val) => {
              const updated = { ...settings, shakeToRefresh: val };
              setSettings(updated);
              persistData(STORAGE_KEYS.SETTINGS, updated);
            }}
            trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
          />
        </View>
      </View>

      {/* WEEK 11: Status & Pengaturan Push Notification Perangkat */}
      <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>
        Status Push Notification 🔔
      </Text>

      <View style={styles.settingsContainer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons
              name={pushNotifPermStatus === 'granted' ? 'notifications' : 'notifications-off-outline'}
              size={20}
              color={pushNotifPermStatus === 'granted' ? COLORS.emerald : COLORS.amber}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Izin Notifikasi Perangkat</Text>
              <Text style={styles.settingDesc}>
                {pushNotifPermStatus === 'granted'
                  ? 'Diizinkan — perangkat dapat menerima pengingat.'
                  : pushNotifPermStatus === 'denied'
                    ? 'Ditolak — aktifkan izin melalui Pengaturan Perangkat.'
                    : 'Belum dikonfigurasi.'}
              </Text>
            </View>
          </View>
          <Badge
            label={
              pushNotifPermStatus === 'granted'
                ? 'Aktif'
                : pushNotifPermStatus === 'denied'
                  ? 'Ditolak'
                  : 'Menunggu'
            }
            color={
              pushNotifPermStatus === 'granted'
                ? COLORS.emerald
                : pushNotifPermStatus === 'denied'
                  ? COLORS.rose
                  : COLORS.amber
            }
            bg={
              pushNotifPermStatus === 'granted'
                ? COLORS.emeraldLight
                : pushNotifPermStatus === 'denied'
                  ? COLORS.roseLight
                  : COLORS.amberLight
            }
          />
        </View>

        <View style={styles.settingDivider} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 12 }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.settingLabel}>Registrasi Perangkat ke Server</Text>
            <Text style={styles.settingDesc}>
              {isPushTokenRegistered
                ? 'Perangkat terdaftar dan siap menerima push notification.'
                : 'Perangkat belum terdaftar ke server StudyMate.'}
            </Text>
          </View>
          <Badge
            label={isPushTokenRegistered ? 'Terdaftar' : 'Belum'}
            color={isPushTokenRegistered ? COLORS.primary : COLORS.textMuted}
            bg={isPushTokenRegistered ? COLORS.primaryLight : COLORS.inputBackground}
          />
        </View>

        {pushRegistrationError ? (
          <View
            style={{
              backgroundColor: COLORS.amberLight,
              borderRadius: 10,
              padding: 10,
              marginBottom: 12,
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <Ionicons name="information-circle-outline" size={18} color={COLORS.amber} style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 12, color: COLORS.textPrimary, lineHeight: 17 }}>
              {pushRegistrationError}
            </Text>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {pushNotifPermStatus === 'denied' ? (
            <TouchableOpacity
              style={[styles.uploadScheduleButton, { flex: 1, backgroundColor: COLORS.amber }]}
              onPress={() => Linking.openSettings()}
              activeOpacity={0.8}
            >
              <Ionicons name="settings-outline" size={17} color="#FFFFFF" />
              <Text style={styles.uploadScheduleButtonText}>Buka Pengaturan HP</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.uploadScheduleButton, { flex: 1 }]}
              onPress={async () => {
                const token = await registerForPushNotificationsAsync();
                if (token) {
                  await sendPushTokenToBackend(token);
                  Alert.alert('Berhasil', 'Perangkat berhasil didaftarkan untuk menerima notifikasi.');
                }
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="notifications-outline" size={17} color="#FFFFFF" />
              <Text style={styles.uploadScheduleButtonText}>
                {isPushTokenRegistered ? 'Perbarui Registrasi' : 'Aktifkan Notifikasi'}
              </Text>
            </TouchableOpacity>
          )}

          {isPushTokenRegistered && (
            <TouchableOpacity
              style={[styles.uploadScheduleButton, { flex: 1, backgroundColor: COLORS.emerald }]}
              onPress={handleSendTestNotification}
              activeOpacity={0.8}
            >
              <Ionicons name="paper-plane-outline" size={17} color="#FFFFFF" />
              <Text style={styles.uploadScheduleButtonText}>Kirim Pengingat</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Auth session card removed – debug panel tidak ditampilkan ke pengguna */}

      {/* Logout Button */}
      {isAuthenticated && (
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: COLORS.roseLight,
            borderRadius: 14,
            paddingVertical: 14,
            marginTop: 20,
            borderWidth: 1,
            borderColor: COLORS.roseBorder,
          }}
          onPress={handleApiLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.rose} />
          <Text style={{ color: COLORS.rose, fontSize: 15, fontWeight: '800', marginLeft: 8 }}>
            Logout dari StudyMate
          </Text>
        </TouchableOpacity>
      )}

    </ScrollView>
  );

  // =================================================================
  // 9. MODALS WITH SAFE AREA INTEGRATION (Anggota 2 & 3)
  // =================================================================

  // MODAL 1: STUDYMATE AI ASSISTANT
  const renderAiModal = () => {
    if (!activeAiMaterial) return null;

    return (
      <Modal
        visible={aiModalVisible}
        animationType="slide"
        onRequestClose={() => setAiModalVisible(false)}
      >
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={styles.aiBadgeIcon}>
                <Ionicons name="sparkles" size={17} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalHeaderTitle}>StudyMate AI Assistant</Text>
                <Text style={styles.modalHeaderSubtitle} numberOfLines={1}>
                  {activeAiMaterial.title}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setAiModalVisible(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* AI Sub-Tabs */}
          <View style={styles.aiTabContainer}>
            <TouchableOpacity
              style={[styles.aiTabButton, aiSubTab === 'summary' && styles.aiTabButtonActive]}
              onPress={() => setAiSubTab('summary')}
            >
              <Ionicons
                name="document-text-outline"
                size={15}
                color={aiSubTab === 'summary' ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.aiTabText,
                  aiSubTab === 'summary' && styles.aiTabTextActive,
                ]}
              >
                Ringkasan Cerdas
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aiTabButton, aiSubTab === 'points' && styles.aiTabButtonActive]}
              onPress={() => setAiSubTab('points')}
            >
              <Ionicons
                name="bulb-outline"
                size={15}
                color={aiSubTab === 'points' ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.aiTabText,
                  aiSubTab === 'points' && styles.aiTabTextActive,
                ]}
              >
                Poin Penting
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aiTabButton, aiSubTab === 'quiz' && styles.aiTabButtonActive]}
              onPress={() => setAiSubTab('quiz')}
            >
              <Ionicons
                name="help-circle-outline"
                size={15}
                color={aiSubTab === 'quiz' ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.aiTabText,
                  aiSubTab === 'quiz' && styles.aiTabTextActive,
                ]}
              >
                Latihan Soal
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalScrollBody}
            contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
            showsVerticalScrollIndicator={false}
          >
            {aiSubTab === 'summary' && (
              <View style={styles.aiContentCard}>
                <View style={styles.aiBannerPill}>
                  <Ionicons name="time-outline" size={13} color="#7C3AED" />
                  <Text style={styles.aiBannerPillText}>Waktu baca: ~3 Menit</Text>
                </View>
                <Text style={styles.aiSummaryTitle}>Intisari Materi Perkuliahan</Text>
                <Text style={styles.aiSummaryParagraph}>{activeAiMaterial.summary}</Text>

                <View style={styles.aiNoteCallout}>
                  <Ionicons name="information-circle" size={18} color={COLORS.primary} />
                  <Text style={styles.aiNoteCalloutText}>
                    Ringkasan dirancang agar mahasiswa cepat memahami konsep kunci sebelum kelas dimulai.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.aiShareButton}
                  onPress={() =>
                    Share.share({
                      message: `Ringkasan StudyMate AI:\n${activeAiMaterial.title}\n\n${activeAiMaterial.summary}`,
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons name="share-social-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.aiShareButtonText}>Bagikan Ringkasan</Text>
                </TouchableOpacity>
              </View>
            )}

            {aiSubTab === 'points' && (
              <View style={styles.aiContentCard}>
                <Text style={styles.aiSummaryTitle}>Konsep Kunci & Rumus Inti</Text>
                <Text style={styles.aiSectionSubtitle}>
                  Fokus pada poin-poin berikut untuk persiapan ujian atau kuis dosen:
                </Text>

                {activeAiMaterial.keyPoints?.map((point, idx) => (
                  <View key={idx} style={styles.keyPointRow}>
                    <View style={styles.keyPointBullet}>
                      <Text style={styles.keyPointBulletText}>{idx + 1}</Text>
                    </View>
                    <Text style={styles.keyPointContent}>{point}</Text>
                  </View>
                ))}
              </View>
            )}

            {aiSubTab === 'quiz' && (
              <View style={styles.aiContentCard}>
                <Text style={styles.aiSummaryTitle}>Uji Pemahaman Mandiri</Text>
                <Text style={styles.aiSectionSubtitle}>
                  Jawab pertanyaan latihan berikut untuk menguji pemahaman konsep:
                </Text>

                {activeAiMaterial.quiz?.map((q, qIndex) => {
                  const isRevealed = !!quizRevealedMap[qIndex];

                  return (
                    <View key={qIndex} style={styles.quizCard}>
                      <Text style={styles.quizQuestionText}>
                        {qIndex + 1}. {q.question}
                      </Text>

                      {q.options.map((opt, optIndex) => (
                        <View
                          key={optIndex}
                          style={[
                            styles.quizOptionBox,
                            isRevealed &&
                            optIndex === q.correctIndex &&
                            styles.quizOptionCorrect,
                          ]}
                        >
                          <Text
                            style={[
                              styles.quizOptionLetter,
                              isRevealed &&
                              optIndex === q.correctIndex &&
                              styles.quizOptionLetterCorrect,
                            ]}
                          >
                            {String.fromCharCode(65 + optIndex)}
                          </Text>
                          <Text
                            style={[
                              styles.quizOptionLabel,
                              isRevealed &&
                              optIndex === q.correctIndex &&
                              styles.quizOptionLabelCorrect,
                            ]}
                          >
                            {opt}
                          </Text>
                        </View>
                      ))}

                      <TouchableOpacity
                        style={styles.quizRevealButton}
                        onPress={() =>
                          setQuizRevealedMap((prev) => ({
                            ...prev,
                            [qIndex]: !prev[qIndex],
                          }))
                        }
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={isRevealed ? 'eye-off-outline' : 'eye-outline'}
                          size={16}
                          color={COLORS.primary}
                        />
                        <Text style={styles.quizRevealButtonText}>
                          {isRevealed
                            ? 'Sembunyikan Pembahasan'
                            : 'Lihat Kunci Jawaban & Pembahasan'}
                        </Text>
                      </TouchableOpacity>

                      {isRevealed && (
                        <View style={styles.quizExplanationBox}>
                          <Text style={styles.quizExplanationTitle}>💡 Penjelasan AI:</Text>
                          <Text style={styles.quizExplanationText}>{q.explanation}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  // MODAL 2: CATATAN PRIBADI PER MATERI
  const renderNotesModal = () => {
    if (!activeNotesMaterial) return null;

    return (
      <Modal
        visible={notesModalVisible}
        animationType="slide"
        onRequestClose={() => setNotesModalVisible(false)}
      >
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalHeaderTitle}>Catatan Pribadi</Text>
              <Text style={styles.modalHeaderSubtitle} numberOfLines={1}>
                {activeNotesMaterial.title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setNotesModalVisible(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.notesContainer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
            <Text style={styles.notesInstructionText}>
              Tulis rangkuman pribadi, hal-hal penting yang disampaikan dosen saat kelas, atau rumus yang perlu diingat:
            </Text>

            <TextInput
              style={styles.notesTextInput}
              multiline
              textAlignVertical="top"
              placeholder="Ketik catatan pribadimu di sini..."
              placeholderTextColor={COLORS.textMuted}
              value={currentNoteText}
              onChangeText={setCurrentNoteText}
            />

            <TouchableOpacity
              style={styles.saveNotesButton}
              onPress={handleSaveNotes}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
              <Text style={styles.saveNotesButtonText}>Simpan Catatan</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    );
  };

  // MODAL 3: UPLOAD JADWAL MODAL
  const renderScheduleModal = () => (
    <Modal
      visible={scheduleModalVisible}
      animationType="fade"
      transparent
      onRequestClose={() => setScheduleModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.scheduleModalBox}>
          <View style={styles.scheduleModalHeader}>
            <Ionicons name="calendar" size={24} color={COLORS.primary} />
            <Text style={styles.scheduleModalTitle}>Upload Jadwal Kuliah</Text>
          </View>

          <Text style={styles.scheduleModalSubtitle}>
            Unggah foto screenshot KRS atau berkas PDF jadwal. StudyMate akan otomatis mendeteksi jadwal untuk mengorganisasi materi belajarmu.
          </Text>

          {isParsingSchedule ? (
            <View style={styles.parsingIndicatorBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.parsingStatusText}>
                Memindai dokumen & menyelaraskan jadwal...
              </Text>
            </View>
          ) : (
            <View style={styles.uploadOptionsRow}>
              <TouchableOpacity
                style={styles.uploadOptionBtn}
                onPress={handlePickScheduleImage}
                activeOpacity={0.7}
              >
                <Ionicons name="image-outline" size={30} color={COLORS.secondary} />
                <Text style={styles.uploadOptionBtnTitle}>Screenshot Foto</Text>
                <Text style={styles.uploadOptionBtnSub}>Dari Galeri / Kamera</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.uploadOptionBtn}
                onPress={handlePickScheduleDocument}
                activeOpacity={0.7}
              >
                <Ionicons name="document-text-outline" size={30} color={COLORS.primary} />
                <Text style={styles.uploadOptionBtnTitle}>File Berkas PDF</Text>
                <Text style={styles.uploadOptionBtnSub}>Pilih Berkas KRS</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.scheduleCancelBtn}
            onPress={() => setScheduleModalVisible(false)}
          >
            <Text style={styles.scheduleCancelBtnText}>Tutup</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // MODAL 4: PUSAT NOTIFIKASI
  const renderNotificationModal = () => (
    <Modal
      visible={notifModalVisible}
      animationType="slide"
      onRequestClose={() => setNotifModalVisible(false)}
    >
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
        <View style={styles.modalHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.modalHeaderTitle}>Pusat Notifikasi</Text>
            <Text style={styles.modalHeaderSubtitle}>Pengingat Materi & Deadline</Text>
          </View>
          <TouchableOpacity
            onPress={() => setNotifModalVisible(false)}
            style={styles.modalCloseButton}
          >
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.modalScrollBody}
          contentContainerStyle={{ paddingBottom: 30 + insets.bottom }}
          showsVerticalScrollIndicator={false}
        >
          {notifications.map((n) => (
            <View key={n.id} style={[styles.notifCard, !n.read && styles.notifCardUnread]}>
              <View
                style={[
                  styles.notifIconCircle,
                  {
                    backgroundColor:
                      n.type === 'class'
                        ? COLORS.primaryLight
                        : n.type === 'material'
                          ? COLORS.amberLight
                          : COLORS.roseLight,
                  },
                ]}
              >
                <Ionicons
                  name={
                    n.type === 'class'
                      ? 'school-outline'
                      : n.type === 'material'
                        ? 'book-outline'
                        : 'alarm-outline'
                  }
                  size={18}
                  color={
                    n.type === 'class'
                      ? COLORS.primary
                      : n.type === 'material'
                        ? COLORS.amber
                        : COLORS.rose
                  }
                />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.notifItemTitle}>{n.title}</Text>
                  <Text style={styles.notifItemTime}>{n.time}</Text>
                </View>
                <Text style={styles.notifItemMsg}>{n.message}</Text>
              </View>
            </View>
          ))}

          {notifications.length === 0 && (
            <EmptyState
              title="Belum Ada Notifikasi"
              subtitle="Notifikasi jadwal dan pengingat materi akan tampil di sini."
            />
          )}

          <TouchableOpacity
            style={styles.markAllReadBtn}
            onPress={async () => {
              const updated = notifications.map((n) => ({ ...n, read: true }));
              setNotifications(updated);
              await persistData(STORAGE_KEYS.NOTIFICATIONS, updated);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-done" size={16} color={COLORS.primary} />
            <Text style={styles.markAllReadBtnText}>Tandai Semua Sudah Dibaca</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // =================================================================
  // WEEK 10 – ANGGOTA 1: GPS Permission & Location Fetch
  // =================================================================

  /**
   * handleRequestLocationPermission:
   * Meminta izin akses foreground location menggunakan expo-location.
   * Menangani berbagai status: undetermined, granted, denied, blocked.
   */
  const handleRequestLocationPermission = async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermStatus(status);
      if (status === 'granted') {
        await handleGetCurrentLocation();
      } else if (status === 'denied') {
        setLocationError('Izin lokasi ditolak. Buka Pengaturan HP untuk mengaktifkan izin lokasi.');
      }
    } catch (e) {
      setLocationError('Gagal meminta izin lokasi: ' + (e.message || 'Error tidak diketahui'));
    } finally {
      setIsLocationLoading(false);
    }
  };

  /**
   * handleGetCurrentLocation:
   * ANGGOTA 1 – Mengambil koordinat GPS aktual (latitude, longitude, accuracy).
   * Menggunakan akurasi balanced agar efisien baterai.
   * Juga menjalankan reverse geocoding dan pemeriksaan geofence.
   */
  const handleGetCurrentLocation = async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    try {
      // Periksa apakah GPS/Location service aktif
      const isEnabled = await Location.hasServicesEnabledAsync();
      if (!isEnabled) {
        setLocationError('GPS tidak aktif. Aktifkan Layanan Lokasi di pengaturan HP.');
        setIsLocationLoading(false);
        return;
      }

      // BATTERY OPTIMIZATION: Gunakan Balanced accuracy, bukan High
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5000,       // min 5 detik antar update
        distanceInterval: 10,     // min 10 meter perpindahan
      });

      const coords = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy,
      };
      setCurrentLocation(coords);

      // Jalankan reverse geocoding dan geofence check
      await handleReverseGeocode(coords);
      checkGeofenceStatuses(coords, geofences);
    } catch (e) {
      if (e.code === 'E_LOCATION_SERVICES_DISABLED') {
        setLocationError('GPS tidak aktif. Aktifkan Layanan Lokasi di pengaturan HP.');
      } else {
        setLocationError('Gagal mendapatkan lokasi: ' + (e.message || 'Error tidak diketahui'));
      }
    } finally {
      setIsLocationLoading(false);
    }
  };

  /**
   * handleCheckLocationPermission:
   * Memeriksa status izin saat ini tanpa meminta ulang.
   */
  const handleCheckLocationPermission = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setLocationPermStatus(status);
      if (status === 'granted') {
        await handleGetCurrentLocation();
      }
    } catch (e) {
      setLocationError('Gagal memeriksa izin lokasi.');
    }
  };

  // =================================================================
  // WEEK 10 – ANGGOTA 2: Location Subscription (Watch Position)
  // Battery Optimization: distanceInterval & timeInterval filter
  // =================================================================

  /**
   * handleStartLocationWatch:
   * Memulai pemantauan lokasi secara periodik (foreground only).
   * Subscription dibersihkan ketika tab berpindah atau komponen dilepas.
   * BATTERY: hanya update setiap 15 detik atau 20 meter perpindahan.
   */
  const handleStartLocationWatch = async () => {
    if (locationSubRef.current || isLocationWatchWantedRef.current) return; // Jangan duplikasi subscription
    isLocationWatchWantedRef.current = true;
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted' || !isLocationWatchWantedRef.current) {
        isLocationWatchWantedRef.current = false;
        return;
      }
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 15000,     // Update min 15 detik sekali
          distanceInterval: 20,    // Update min 20 meter perpindahan
        },
        (loc) => {
          const coords = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy,
          };
          setCurrentLocation(coords);
          // Periksa status geofence setiap ada update lokasi
          setGeofences((prevFences) => {
            checkGeofenceStatuses(coords, prevFences);
            return prevFences;
          });
        }
      );
      // Jika pengguna sudah meninggalkan halaman Location sebelum promise selesai, langsung bersihkan
      if (!isLocationWatchWantedRef.current) {
        sub.remove();
        return;
      }
      locationSubRef.current = sub;
    } catch (e) {
      isLocationWatchWantedRef.current = false;
      // Subscription gagal — tidak perlu crash aplikasi
    }
  };

  /**
   * handleStopLocationWatch:
   * Menghentikan subscription lokasi dan membersihkan resource.
   */
  const handleStopLocationWatch = () => {
    isLocationWatchWantedRef.current = false;
    if (locationSubRef.current) {
      locationSubRef.current.remove();
      locationSubRef.current = null;
    }
  };

  // =================================================================
  // WEEK 10 – ANGGOTA 3A: Reverse Geocoding
  // Mengonversi koordinat GPS menjadi informasi alamat
  // =================================================================

  /**
   * handleReverseGeocode:
   * Mengambil alamat dari koordinat menggunakan expo-location.
   * Menangani koneksi internet terputus dan alamat tidak ditemukan.
   */
  const handleReverseGeocode = async (coords) => {
    if (!coords) return;
    setIsGeocodingLoading(true);
    try {
      const results = await Location.reverseGeocodeAsync({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      if (results && results.length > 0) {
        const r = results[0];
        setReverseAddress({
          street: [r.streetNumber, r.street].filter(Boolean).join(' ') || null,
          district: r.district || r.subregion || null,
          subregion: r.subregion || null,
          city: r.city || r.region || null,
          region: r.region || null,
          country: r.country || null,
          postalCode: r.postalCode || null,
          name: r.name || null,
        });
      } else {
        setReverseAddress(null);
      }
    } catch (e) {
      // Koneksi internet terputus atau service tidak tersedia
      setReverseAddress(null);
    } finally {
      setIsGeocodingLoading(false);
    }
  };

  // =================================================================
  // WEEK 10 – ANGGOTA 3B: Geofencing
  // Menyimpan area, menghitung jarak, mendeteksi masuk/keluar area
  // =================================================================

  /**
   * calculateDistance:
   * Menghitung jarak antara dua koordinat menggunakan Haversine formula (meter).
   */
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // Radius bumi dalam meter
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  /**
   * checkGeofenceStatuses:
   * Memeriksa apakah pengguna berada di dalam atau luar setiap geofence.
   * Hanya memunculkan alert sekali per peristiwa masuk/keluar.
   */
  const checkGeofenceStatuses = (coords, fenceList) => {
    if (!coords || !fenceList || fenceList.length === 0) return;
    const newStatuses = {};
    fenceList.forEach((fence) => {
      const dist = calculateDistance(
        coords.latitude, coords.longitude,
        fence.latitude, fence.longitude
      );
      newStatuses[fence.id] = dist <= fence.radius ? 'inside' : 'outside';
    });
    setGeofenceStatuses(newStatuses);

    // Alert hanya sekali per perubahan status (masuk atau keluar)
    setGeofenceAlerted((prevAlerted) => {
      const updatedAlerted = { ...prevAlerted };
      fenceList.forEach((fence) => {
        const newStatus = newStatuses[fence.id];
        const lastAlerted = prevAlerted[fence.id];
        if (newStatus !== lastAlerted) {
          if (newStatus === 'inside') {
            Alert.alert(
              '📍 Memasuki Area',
              `Selamat datang! Kamu telah memasuki area "${fence.name}".`,
              [{ text: 'OK' }]
            );
          } else if (newStatus === 'outside' && lastAlerted === 'inside') {
            Alert.alert(
              '📍 Meninggalkan Area',
              `Lokasi kamu sudah berada di luar area "${fence.name}".`,
              [{ text: 'OK' }]
            );
          }
          updatedAlerted[fence.id] = newStatus;
        }
      });
      return updatedAlerted;
    });
  };

  /**
   * handleAddGeofence:
   * Menambah area geofence baru menggunakan koordinat GPS saat ini.
   * Menyimpan ke AsyncStorage dengan namespace per pengguna.
   */
  const handleAddGeofence = async () => {
    if (!currentLocation) {
      Alert.alert('Lokasi Belum Tersedia', 'Ambil lokasi GPS terlebih dahulu sebelum membuat area.');
      return;
    }
    if (!newGeofenceName.trim()) {
      Alert.alert('Nama Area Kosong', 'Masukkan nama untuk area geofence ini.');
      return;
    }
    const radiusNum = parseInt(newGeofenceRadius, 10);
    if (isNaN(radiusNum) || radiusNum < 10 || radiusNum > 50000) {
      Alert.alert('Radius Tidak Valid', 'Masukkan radius antara 10 hingga 50.000 meter.');
      return;
    }
    const newFence = {
      id: `gf_${Date.now()}`,
      name: newGeofenceName.trim(),
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      radius: radiusNum,
    };
    const updated = [...geofences, newFence];
    setGeofences(updated);
    setIsAddGeofenceVisible(false);
    setNewGeofenceName('');
    setNewGeofenceRadius('200');

    // Simpan ke AsyncStorage per pengguna
    const userId = apiUser?.id;
    if (userId) {
      try {
        const key = getUserStorageKeys(userId).GEOFENCES;
        await AsyncStorage.setItem(key, JSON.stringify(updated));
      } catch (_) { }
    }

    // Langsung periksa status untuk fence baru
    checkGeofenceStatuses(currentLocation, updated);
    Alert.alert('Area Disimpan', `Area "${newFence.name}" berhasil ditambahkan dengan radius ${radiusNum} meter.`);
  };

  /**
   * handleDeleteGeofence:
   * Menghapus geofence dari daftar dan AsyncStorage.
   */
  const handleDeleteGeofence = async (fenceId) => {
    const updated = geofences.filter((f) => f.id !== fenceId);
    setGeofences(updated);
    const updatedStatuses = { ...geofenceStatuses };
    delete updatedStatuses[fenceId];
    setGeofenceStatuses(updatedStatuses);
    const userId = apiUser?.id;
    if (userId) {
      try {
        const key = getUserStorageKeys(userId).GEOFENCES;
        await AsyncStorage.setItem(key, JSON.stringify(updated));
      } catch (_) { }
    }
  };

  /**
   * handleLoadGeofences:
   * Memuat konfigurasi geofence dari AsyncStorage untuk pengguna yang login.
   */
  const handleLoadGeofences = async (userId) => {
    if (!userId) return;
    try {
      const key = getUserStorageKeys(userId).GEOFENCES;
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        setGeofences(parsed);
      }
    } catch (_) { }
  };

  // =================================================================
  // 10. BOTTOM NAVIGATION BAR (Anggota 3)
  // =================================================================
  const renderBottomNav = () => {
    const tabs = [
      { id: 'Home', label: 'Beranda', iconActive: 'home', iconInactive: 'home-outline' },
      { id: 'Courses', label: 'Matkul', iconActive: 'book', iconInactive: 'book-outline' },
      { id: 'Materials', label: 'Materi', iconActive: 'folder', iconInactive: 'folder-outline' },
      { id: 'Tasks', label: 'Tugas', iconActive: 'checkbox', iconInactive: 'checkbox-outline' },
      { id: 'Schedule', label: 'Jadwal', iconActive: 'calendar', iconInactive: 'calendar-outline' },
      { id: 'Location', label: 'Lokasi', iconActive: 'location', iconInactive: 'location-outline' },
    ];

    return (
      <View
        style={[
          styles.bottomNavContainer,
          {
            paddingBottom: Math.max(insets.bottom, 8),
            height: 58 + Math.max(insets.bottom, 8),
          },
        ]}
      >
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.bottomNavItem}
              onPress={() => setCurrentTab(tab.id)}
              accessibilityLabel={`Menu ${tab.label}`}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isActive ? tab.iconActive : tab.iconInactive}
                size={22}
                color={isActive ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.bottomNavLabel,
                  isActive && styles.bottomNavLabelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>

            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  // Loading Screen Fallback
  if (isLoading) {
    return (
      <SafeAreaView style={[styles.screenContainer, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 12, color: COLORS.textSecondary, fontWeight: '600' }}>
          Menyiapkan StudyMate...
        </Text>
      </SafeAreaView>
    );
  }

  // Sprint 04 – Anggota 2: Tampilkan halaman Auth jika belum login via API
  if (!isAuthenticated) {
    return renderAuthScreen();
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeAreaContainer}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={COLORS.background} />
      <View style={styles.mainContentFlex}>
        {currentTab === 'Home' && renderHomeScreen()}
        {currentTab === 'Courses' && renderCoursesScreen()}
        {currentTab === 'Materials' && renderMaterialsScreen()}
        {currentTab === 'Tasks' && renderTasksScreen()}
        {currentTab === 'Schedule' && renderScheduleProfileScreen()}
        {currentTab === 'Location' && (
          <LocationScreen
            scrollContentPaddingBottom={scrollContentPaddingBottom}
            unreadNotifCount={unreadNotifCount}
            onOpenNotif={() => setNotifModalVisible(true)}
            locationPermStatus={locationPermStatus}
            currentLocation={currentLocation}
            isLocationLoading={isLocationLoading}
            locationError={locationError}
            reverseAddress={reverseAddress}
            isGeocodingLoading={isGeocodingLoading}
            geofences={geofences}
            geofenceStatuses={geofenceStatuses}
            isAddGeofenceVisible={isAddGeofenceVisible}
            newGeofenceName={newGeofenceName}
            newGeofenceRadius={newGeofenceRadius}
            onSetNewGeofenceName={setNewGeofenceName}
            onSetNewGeofenceRadius={setNewGeofenceRadius}
            onSetIsAddGeofenceVisible={setIsAddGeofenceVisible}
            onRequestPermission={handleRequestLocationPermission}
            onGetCurrentLocation={handleGetCurrentLocation}
            onAddGeofence={handleAddGeofence}
            onDeleteGeofence={handleDeleteGeofence}
            calculateDistance={calculateDistance}
            apiUserId={apiUser?.id}
            onLoadGeofences={handleLoadGeofences}
            onStartLocationWatch={handleStartLocationWatch}
            onStopLocationWatch={handleStopLocationWatch}
          />
        )}
      </View>

      {/* Persistent Bottom Navigation with Safe Area Padding */}
      {renderBottomNav()}

      {/* All Sub-Modals */}
      <MaterialFormModal
        visible={materialModalVisible}
        editingMaterial={editingMaterial}
        courses={courses}
        insets={insets}
        onClose={() => setMaterialModalVisible(false)}
        onSave={handleSaveMaterial}
      />

      <CourseFormModal
        visible={courseModalVisible}
        editingCourse={editingCourse}
        insets={insets}
        onClose={() => setCourseModalVisible(false)}
        onSave={async (formData) => {
          let updated;
          try {
            if (editingCourse) {
              // PUT /courses/index.php?id={id}
              const result = await requestApi(`/courses/index.php?id=${editingCourse.id}`, {
                method: 'PUT',
                body: {
                  code: formData.code,
                  name: formData.name,
                  lecturer: formData.lecturer,
                  day: formData.day,
                  time: formData.time,
                  room: formData.room,
                  sks: parseInt(formData.sks, 10) || 3,
                  color: formData.color || COLORS.primary,
                },
                requiresAuth: true,
              });

              updated = courses.map((c) => (c.id === editingCourse.id ? { ...c, ...formData } : c));
            } else {
              // POST /courses/index.php
              const result = await requestApi('/courses/index.php', {
                method: 'POST',
                body: {
                  code: formData.code,
                  name: formData.name,
                  lecturer: formData.lecturer,
                  day: formData.day,
                  time: formData.time,
                  room: formData.room,
                  sks: parseInt(formData.sks, 10) || 3,
                  color: formData.color || COLORS.primary,
                },
                requiresAuth: true,
              });

              const serverCourse = result.ok && result.data?.course ? result.data.course : null;
              const newCourse = serverCourse || {
                id: `crs_${Date.now()}`,
                ...formData,
                color: formData.color || COLORS.primary,
              };
              updated = [...courses, newCourse];
            }
            setCourses(updated);
            await persistData(STORAGE_KEYS.COURSES, updated);
            setCourseModalVisible(false);
            setEditingCourse(null);
          } catch (err) {
            Alert.alert('Peringatan', 'Data mata kuliah disimpan ke memori lokal: ' + err.message);
            setCourseModalVisible(false);
            setEditingCourse(null);
          }
        }}
      />

      <TaskFormModal
        visible={taskModalVisible}
        editingTask={editingTask}
        courses={courses}
        insets={insets}
        onClose={() => setTaskModalVisible(false)}
        onSave={handleSaveTask}
      />

      {renderNotesModal()}
      {renderAiModal()}
      {renderScheduleModal()}
      {renderNotificationModal()}

      {/* WEEK 7 – ANGGOTA 1 & 2: Smart Material Scanner Camera Modal */}
      <SmartMaterialScannerModal
        visible={isScannerVisible}
        courses={courses}
        insets={insets}
        onClose={() => setIsScannerVisible(false)}
        onSaveMaterial={handleSaveScannedMaterial}
      />

      {/* WEEK 7 – ANGGOTA 2: Full-Screen Scanned Photo Viewer Modal */}
      <PhotoViewerModal
        material={viewingPhotoMaterial}
        insets={insets}
        onClose={() => setViewingPhotoMaterial(null)}
        onDelete={(id) => {
          setViewingPhotoMaterial(null);
          handleDeleteMaterial(id);
        }}
      />

      {/* WEEK 8 – ANGGOTA 3: Modal Edit Profil Mahasiswa */}
      <EditProfileModal
        visible={isEditProfileVisible}
        currentName={apiUser?.name || userProfile.name || ''}
        currentEmail={apiUser?.email || userProfile.email || ''}
        currentAvatarUri={profileAvatarUri}
        currentUniversity={apiUser?.university || userProfile.university || ''}
        currentMajor={apiUser?.major || userProfile.major || ''}
        currentSemester={apiUser?.semester || userProfile.semester || null}
        photoPreview={editProfilePhotoPreview}
        insets={insets}
        onClose={() => {
          setIsEditProfileVisible(false);
          setEditProfilePhotoUri(null);
          setEditProfilePhotoPreview(null);
        }}
        onPickPhoto={handlePickProfilePhoto}
        onSave={handleSaveProfile}
        isSaving={isSavingProfile}
      />

      {/* WEEK 7 – ANGGOTA 3: Shake to Refresh Floating Toast Feedback */}
      {shakeBanner && shakeBanner.visible && (
        <View style={[styles.shakeFloatingToast, { top: insets.top + 10 }]}>
          <Ionicons
            name={
              shakeBanner.status === 'loading'
                ? 'sync'
                : shakeBanner.status === 'success'
                  ? 'checkmark-circle'
                  : shakeBanner.status === 'warning'
                    ? 'cloud-offline'
                    : 'alert-circle'
            }
            size={20}
            color={
              shakeBanner.status === 'loading'
                ? '#38BDF8'
                : shakeBanner.status === 'success'
                  ? '#34D399'
                  : shakeBanner.status === 'warning'
                    ? '#FBBF24'
                    : '#F87171'
            }
          />
          <Text style={styles.shakeFloatingToastText} numberOfLines={2}>
            {shakeBanner.message}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

// =================================================================
// 11. MODAL FORMS SUB-COMPONENTS
// =================================================================

// =================================================================
// WEEK 8 – ANGGOTA 3: Modal Edit Profil Mahasiswa
// Fitur: Ubah nama, pilih foto dari galeri, preview foto, simpan/batal
// =================================================================
function EditProfileModal({
  visible,
  currentName,
  currentEmail,
  currentAvatarUri,
  currentUniversity,
  currentMajor,
  currentSemester,
  photoPreview,
  insets,
  onClose,
  onPickPhoto,
  onSave,
  isSaving,
}) {
  const { themeColors: COLORS, styles } = useStudyMate();
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [semester, setSemester] = useState(null);
  const [showSemesterPicker, setShowSemesterPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(currentName || '');
      setUniversity(currentUniversity || '');
      setMajor(currentMajor || '');
      setSemester(currentSemester || null);
      setShowSemesterPicker(false);
    }
  }, [visible, currentName, currentUniversity, currentMajor, currentSemester]);

  const activeAvatar = photoPreview || currentAvatarUri;

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.editProfileContainer}>
        {/* Top Header */}
        <View style={styles.editProfileHeader}>
          <TouchableOpacity onPress={onClose} style={styles.editProfileHeaderBtn} disabled={isSaving}>
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.editProfileHeaderTitle}>Edit Profil Mahasiswa</Text>
          <TouchableOpacity
            onPress={() => onSave(name, university, major, semester)}
            style={styles.editProfileSaveBtn}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.editProfileSaveBtnText}>Simpan</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar Section */}
          <View style={styles.editProfileAvatarSection}>
            <View style={styles.editProfileAvatarWrapper}>
              {activeAvatar ? (
                <Image source={{ uri: activeAvatar }} style={styles.editProfileAvatarImage} />
              ) : (
                <View style={styles.editProfileAvatarPlaceholder}>
                  <Text style={styles.editProfileAvatarPlaceholderText}>
                    {(name || 'SM')
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </Text>
                </View>
              )}
              {/* Badge Camera Overlay */}
              <TouchableOpacity
                style={styles.editProfileAvatarBadge}
                onPress={onPickPhoto}
                disabled={isSaving}
                activeOpacity={0.8}
              >
                <Ionicons name="camera" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.editProfileChangePhotoBtn}
              onPress={onPickPhoto}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <Ionicons name="image-outline" size={16} color={COLORS.primary} />
              <Text style={styles.editProfileChangePhotoBtnText}>Ganti Foto dari Galeri</Text>
            </TouchableOpacity>
            {photoPreview && (
              <Text style={styles.editProfilePreviewBadge}>Preview Foto Baru Terpilih ✨</Text>
            )}
          </View>

          {/* ── Informasi Pribadi ── */}
          <Text style={styles.editProfileSectionHeader}>Informasi Pribadi</Text>

          <View style={styles.editProfileFormGroup}>
            <Text style={styles.editProfileLabel}>Nama Lengkap Mahasiswa *</Text>
            <TextInput
              style={styles.editProfileInput}
              value={name}
              onChangeText={setName}
              placeholder="Masukkan nama lengkap Anda"
              placeholderTextColor={COLORS.textMuted}
              editable={!isSaving}
              maxLength={100}
            />
          </View>

          <View style={styles.editProfileFormGroup}>
            <Text style={styles.editProfileLabel}>Email Akun StudyMate</Text>
            <View style={[styles.editProfileInput, { backgroundColor: COLORS.inputBackground, flexDirection: 'row', alignItems: 'center' }]}>
              <Ionicons name="lock-closed" size={16} color={COLORS.textMuted} style={{ marginRight: 8 }} />
              <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>{currentEmail || 'Akun Terdaftar'}</Text>
            </View>
            <Text style={styles.editProfileHelperText}>
              Email adalah identitas akun utama dan tidak dapat diubah tanpa verifikasi ulang.
            </Text>
          </View>

          {/* ── Informasi Akademik ── */}
          <Text style={styles.editProfileSectionHeader}>Informasi Akademik</Text>

          <View style={styles.editProfileFormGroup}>
            <Text style={styles.editProfileLabel}>Nama Universitas</Text>
            <TextInput
              style={styles.editProfileInput}
              value={university}
              onChangeText={setUniversity}
              placeholder="Contoh: Universitas Indonesia"
              placeholderTextColor={COLORS.textMuted}
              editable={!isSaving}
              maxLength={150}
            />
          </View>

          <View style={styles.editProfileFormGroup}>
            <Text style={styles.editProfileLabel}>Jurusan / Program Studi</Text>
            <TextInput
              style={styles.editProfileInput}
              value={major}
              onChangeText={setMajor}
              placeholder="Contoh: Teknik Informatika"
              placeholderTextColor={COLORS.textMuted}
              editable={!isSaving}
              maxLength={150}
            />
          </View>

          <View style={styles.editProfileFormGroup}>
            <Text style={styles.editProfileLabel}>Semester</Text>
            <TouchableOpacity
              style={[
                styles.editProfileInput,
                { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
              ]}
              onPress={() => !isSaving && setShowSemesterPicker(!showSemesterPicker)}
              activeOpacity={0.8}
            >
              <Text
                style={{
                  fontSize: 14,
                  color: semester ? COLORS.textPrimary : COLORS.textMuted,
                }}
              >
                {semester ? `Semester ${semester}` : 'Pilih semester Anda'}
              </Text>
              <Ionicons
                name={showSemesterPicker ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
            {showSemesterPicker && (
              <View
                style={{
                  borderWidth: 1,
                  borderColor: COLORS.cardBorder,
                  borderRadius: 10,
                  marginTop: 6,
                  backgroundColor: COLORS.card,
                  overflow: 'hidden',
                }}
              >
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={{
                        paddingVertical: 11,
                        paddingHorizontal: 16,
                        backgroundColor: semester === s ? COLORS.primaryLight : 'transparent',
                        borderBottomWidth: s < 14 ? 1 : 0,
                        borderBottomColor: COLORS.divider,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                      onPress={() => {
                        setSemester(s);
                        setShowSemesterPicker(false);
                      }}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          color: semester === s ? COLORS.primary : COLORS.textPrimary,
                          fontWeight: semester === s ? '700' : '400',
                        }}
                      >
                        Semester {s}
                      </Text>
                      {semester === s && (
                        <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={{ marginTop: 24, gap: 12 }}>
            <TouchableOpacity
              style={styles.editProfileMainSubmitBtn}
              onPress={() => onSave(name, university, major, semester)}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.editProfileMainSubmitBtnText}>Simpan Perubahan</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editProfileCancelBtn}
              onPress={onClose}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <Text style={styles.editProfileCancelBtnText}>Batalkan</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Form Modal Tambah / Edit Materi
function MaterialFormModal({ visible, editingMaterial, courses, insets, onClose, onSave }) {
  const { themeColors: COLORS, styles } = useStudyMate();
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [meetingNumber, setMeetingNumber] = useState('1');
  const [meetingTopic, setMeetingTopic] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('3.8 MB');

  useEffect(() => {
    if (editingMaterial) {
      setTitle(editingMaterial.title);
      setCourseId(editingMaterial.courseId);
      setMeetingNumber(String(editingMaterial.meetingNumber || 1));
      setMeetingTopic(editingMaterial.meetingTopic || '');
      setFileType(editingMaterial.fileType || 'PDF');
      setFileName(editingMaterial.fileName || '');
      setFileSize(editingMaterial.fileSize || '3.5 MB');
    } else {
      setTitle('');
      setCourseId(courses[0]?.id || '');
      setMeetingNumber('1');
      setMeetingTopic('');
      setFileType('PDF');
      setFileName('');
      setFileSize('3.2 MB');
    }
  }, [editingMaterial, visible, courses]);

  const handlePickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ],
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setFileName(res.assets[0].name);
        setFileSize('4.5 MB');
        if (!title) setTitle(res.assets[0].name.replace(/\.[^/.]+$/, ''));
      }
    } catch (e) {
      setFileName('Materi_Kuliah_Pertemuan.pdf');
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Harap isi judul materi perkuliahan.');
      return;
    }
    onSave({
      title: title.trim(),
      courseId,
      meetingNumber: parseInt(meetingNumber, 10) || 1,
      meetingTopic: meetingTopic.trim() || `Topik Pertemuan ${meetingNumber}`,
      fileType,
      fileName: fileName.trim() || `${title.replace(/\s+/g, '_')}.${fileType.toLowerCase()}`,
      fileSize,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalHeaderTitle}>
            {editingMaterial ? 'Edit Materi Kuliah' : 'Upload Materi Baru'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.modalScrollBody}
          contentContainerStyle={{ paddingBottom: 40 + (insets?.bottom || 16) }}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity style={styles.filePickerButton} onPress={handlePickDocument} activeOpacity={0.8}>
            <Ionicons name="cloud-upload" size={28} color={COLORS.primary} />
            <Text style={styles.filePickerButtonTitle}>
              {fileName ? fileName : 'Pilih Berkas PDF / PPT dari HP'}
            </Text>
            <Text style={styles.filePickerButtonSub}>
              Mendukung format PDF, PPT, PPTX, dan Dokumen
            </Text>
          </TouchableOpacity>

          <Text style={styles.formLabel}>Judul Materi</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Contoh: Modul 3 - React Navigation"
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.formLabel}>Mata Kuliah</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {courses.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.formCourseOption,
                  courseId === c.id && styles.formCourseOptionActive,
                  courseId === c.id && { borderColor: c.color },
                ]}
                onPress={() => setCourseId(c.id)}
              >
                <Text
                  style={[
                    styles.formCourseOptionText,
                    courseId === c.id && { color: c.color, fontWeight: '700' },
                  ]}
                >
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.formLabel}>Pertemuan Ke-</Text>
              <TextInput
                style={styles.formInput}
                placeholder="1 - 16"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                value={meetingNumber}
                onChangeText={setMeetingNumber}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.formLabel}>Format Berkas</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['PDF', 'PPT', 'DOC'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.fileTypeChoice,
                      fileType === type && styles.fileTypeChoiceActive,
                    ]}
                    onPress={() => setFileType(type)}
                  >
                    <Text
                      style={[
                        styles.fileTypeChoiceText,
                        fileType === type && styles.fileTypeChoiceTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.formLabel}>Topik Pertemuan</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Contoh: Komponen UI & Layouting Flexbox"
            placeholderTextColor={COLORS.textMuted}
            value={meetingTopic}
            onChangeText={setMeetingTopic}
          />

          <TouchableOpacity style={styles.formSubmitButton} onPress={handleSave} activeOpacity={0.8}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.formSubmitButtonText}>Simpan Materi</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Form Modal Tambah / Edit Tugas
function TaskFormModal({ visible, editingTask, courses, insets, onClose, onSave }) {
  const { themeColors: COLORS, styles } = useStudyMate();
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [deadline, setDeadline] = useState('2026-11-10');
  const [priority, setPriority] = useState('Sedang');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setCourseId(editingTask.courseId);
      setDeadline(editingTask.deadline);
      setPriority(editingTask.priority);
      setDescription(editingTask.description || '');
    } else {
      setTitle('');
      setCourseId(courses[0]?.id || '');
      setDeadline('2026-11-10');
      setPriority('Sedang');
      setDescription('');
    }
  }, [editingTask, visible, courses]);

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Harap isi judul tugas.');
      return;
    }
    onSave({
      title: title.trim(),
      courseId,
      deadline,
      priority,
      description: description.trim(),
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalHeaderTitle}>
            {editingTask ? 'Edit Tugas' : 'Tambah Tugas Baru'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.modalScrollBody}
          contentContainerStyle={{ paddingBottom: 40 + (insets?.bottom || 16) }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.formLabel}>Judul Tugas</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Contoh: Buat Laporan Praktikum Modul 2"
            placeholderTextColor={COLORS.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.formLabel}>Mata Kuliah</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {courses.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.formCourseOption,
                  courseId === c.id && styles.formCourseOptionActive,
                  courseId === c.id && { borderColor: c.color },
                ]}
                onPress={() => setCourseId(c.id)}
              >
                <Text
                  style={[
                    styles.formCourseOptionText,
                    courseId === c.id && { color: c.color, fontWeight: '700' },
                  ]}
                >
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.formLabel}>Tenggat Waktu (Deadline: YYYY-MM-DD)</Text>
          <TextInput
            style={styles.formInput}
            placeholder="2026-11-10"
            placeholderTextColor={COLORS.textMuted}
            value={deadline}
            onChangeText={setDeadline}
          />

          <Text style={styles.formLabel}>Prioritas</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            {['Tinggi', 'Sedang', 'Rendah'].map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.priorityOptionBtn,
                  priority === p && styles.priorityOptionBtnActive,
                ]}
                onPress={() => setPriority(p)}
              >
                <Text
                  style={[
                    styles.priorityOptionBtnText,
                    priority === p && styles.priorityOptionBtnTextActive,
                  ]}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.formLabel}>Catatan Tambahan / Deskripsi</Text>
          <TextInput
            style={[styles.formInput, { height: 90, textAlignVertical: 'top' }]}
            multiline
            placeholder="Detail instruksi tugas atau tautan pengumpulan..."
            placeholderTextColor={COLORS.textMuted}
            value={description}
            onChangeText={setDescription}
          />

          <TouchableOpacity style={styles.formSubmitButton} onPress={handleSave} activeOpacity={0.8}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.formSubmitButtonText}>Simpan Tugas</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Form Modal Tambah / Edit Mata Kuliah
function CourseFormModal({ visible, editingCourse, insets, onClose, onSave }) {
  const { themeColors: COLORS, styles } = useStudyMate();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [day, setDay] = useState('Senin');
  const [time, setTime] = useState('08:00 - 10:30');
  const [room, setRoom] = useState('Lab 1');
  const [sks, setSks] = useState('3');

  const daysList = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  useEffect(() => {
    if (editingCourse) {
      setName(editingCourse.name);
      setCode(editingCourse.code);
      setLecturer(editingCourse.lecturer);
      setDay(editingCourse.day);
      setTime(editingCourse.time);
      setRoom(editingCourse.room);
      setSks(String(editingCourse.sks || 3));
    } else {
      setName('');
      setCode('');
      setLecturer('');
      setDay('Senin');
      setTime('08:00 - 10:30');
      setRoom('Lab 1');
      setSks('3');
    }
  }, [editingCourse, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Perhatian', 'Harap isi nama mata kuliah.');
      return;
    }
    onSave({
      name: name.trim(),
      code: code.trim() || 'IF101',
      lecturer: lecturer.trim() || 'Dosen Pengampu',
      day,
      time: time.trim() || '08:00 - 10:30',
      room: room.trim() || 'Ruang Kuliah',
      sks: parseInt(sks, 10) || 3,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalSafeArea}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalHeaderTitle}>
            {editingCourse ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.modalScrollBody}
          contentContainerStyle={{ paddingBottom: 40 + (insets?.bottom || 16) }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.formLabel}>Nama Mata Kuliah</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Contoh: Interaksi Manusia dan Komputer"
            placeholderTextColor={COLORS.textMuted}
            value={name}
            onChangeText={setName}
          />

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.formLabel}>Kode Matkul</Text>
              <TextInput
                style={styles.formInput}
                placeholder="IF3201"
                placeholderTextColor={COLORS.textMuted}
                value={code}
                onChangeText={setCode}
              />
            </View>
            <View style={{ width: 100 }}>
              <Text style={styles.formLabel}>SKS</Text>
              <TextInput
                style={styles.formInput}
                placeholder="3"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                value={sks}
                onChangeText={setSks}
              />
            </View>
          </View>

          <Text style={styles.formLabel}>Dosen Pengampu</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Nama Dosen dan Gelar"
            placeholderTextColor={COLORS.textMuted}
            value={lecturer}
            onChangeText={setLecturer}
          />

          <Text style={styles.formLabel}>Hari Kuliah</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {daysList.map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.dayChoiceBtn, day === d && styles.dayChoiceBtnActive]}
                onPress={() => setDay(d)}
              >
                <Text style={[styles.dayChoiceBtnText, day === d && styles.dayChoiceBtnTextActive]}>
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.formLabel}>Jam Kuliah</Text>
              <TextInput
                style={styles.formInput}
                placeholder="08:00 - 10:30"
                placeholderTextColor={COLORS.textMuted}
                value={time}
                onChangeText={setTime}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.formLabel}>Ruangan</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Lab 203"
                placeholderTextColor={COLORS.textMuted}
                value={room}
                onChangeText={setRoom}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.formSubmitButton} onPress={handleSave} activeOpacity={0.8}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.formSubmitButtonText}>Simpan Mata Kuliah</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// =================================================================
// WEEK 7 – ANGGOTA 1 & 2: SMART MATERIAL SCANNER CAMERA MODAL
// =================================================================
function SmartMaterialScannerModal({ visible, courses, insets, onClose, onSaveMaterial }) {
  const { themeColors: COLORS, styles } = useStudyMate();
  // Scanner Steps: 'LAUNCHING' | 'PREVIEW' | 'FORM'
  const [step, setStep] = useState('LAUNCHING');
  const [capturedPhotoUri, setCapturedPhotoUri] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [meetingNumber, setMeetingNumber] = useState('1');
  const [meetingTopic, setMeetingTopic] = useState('');
  const [userNotes, setUserNotes] = useState('');

  // Fungsi membuka kamera bawaan HP
  const openSystemCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Izin Kamera Diperlukan',
          'StudyMate memerlukan izin kamera untuk memotret papan tulis, slide, atau catatan kuliah.',
          [{ text: 'OK', onPress: onClose }]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7, // WEEK 13: Kompresi gambar lebih efisien memori tanpa mengurangi keterbacaan teks
        allowsEditing: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setCapturedPhotoUri(result.assets[0].uri);
        setStep('PREVIEW');
      } else {
        // Jika user menekan tombol back/batal di kamera HP
        if (!capturedPhotoUri) {
          onClose();
        }
      }
    } catch (err) {
      Alert.alert('Gagal Membuka Kamera', err.message || 'Terjadi kesalahan saat membuka kamera.');
      onClose();
    }
  };

  // Reset state & langsung luncurkan kamera saat modal dibuka
  useEffect(() => {
    if (visible) {
      setStep('LAUNCHING');
      setCapturedPhotoUri(null);
      setIsSaving(false);
      setTitle('');
      setCourseId(courses[0]?.id || '');
      setMeetingNumber('1');
      setMeetingTopic('');
      setUserNotes('');

      openSystemCamera();
    }
  }, [visible]);

  // Submit action
  const handleSubmitForm = async () => {
    if (!title.trim()) {
      Alert.alert('Perhatian', 'Harap masukkan judul materi hasil scan.');
      return;
    }
    setIsSaving(true);
    try {
      await onSaveMaterial({
        imageUri: capturedPhotoUri,
        title: title.trim(),
        courseId: courseId || (courses[0]?.id || 'crs_1'),
        meetingNumber: parseInt(meetingNumber, 10) || 1,
        meetingTopic: meetingTopic.trim(),
        userNotes: userNotes.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Jangan tampilkan Modal kosong saat kamera bawaan HP sedang terbuka
  if (!visible || step === 'LAUNCHING') return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />

        {step === 'PREVIEW' ? (
          /* Step PREVIEW: Photo Review with Retake and Use Photo */
          <View style={{ flex: 1, backgroundColor: '#090D16' }}>
            <SafeAreaView edges={['top']} style={styles.cameraPreviewTopBar}>
              <TouchableOpacity
                style={styles.cameraCircleBtn}
                onPress={onClose}
                activeOpacity={0.75}
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraPreviewTitle}>Preview Foto Materi</Text>
              <View style={{ width: 40 }} />
            </SafeAreaView>

            <View style={styles.cameraPreviewImageWrapper}>
              <Image
                source={{ uri: capturedPhotoUri }}
                style={styles.cameraPreviewImage}
                resizeMode="contain"
              />
            </View>

            <SafeAreaView edges={['bottom']} style={styles.cameraPreviewBottomBar}>
              <TouchableOpacity
                style={styles.cameraRetakeBtn}
                onPress={() => {
                  setStep('LAUNCHING');
                  openSystemCamera();
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
                <Text style={styles.cameraRetakeBtnText}>Ambil Ulang</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cameraUsePhotoBtn}
                onPress={() => {
                  const currentCourse = courses.find((c) => c.id === courseId) || courses[0];
                  if (!title.trim()) {
                    setTitle(`Catatan Slide ${currentCourse?.code || ''} - Pertemuan ${meetingNumber}`);
                  }
                  if (!meetingTopic.trim()) {
                    setMeetingTopic(`Dokumentasi Slide / Papan Tulis Pertemuan ${meetingNumber}`);
                  }
                  setStep('FORM');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.cameraUsePhotoBtnText}>Gunakan Foto</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        ) : (
          /* Step FORM: Material Info Form */
          <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.cameraFormWrapper}>
            <View style={styles.cameraFormHeader}>
              <TouchableOpacity
                onPress={() => setStep('PREVIEW')}
                style={styles.cameraFormBackBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.cameraFormHeaderTitle}>Informasi Materi Scan</Text>
              <TouchableOpacity onPress={onClose} style={styles.cameraFormBackBtn} activeOpacity={0.7}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.cameraFormScroll}
              contentContainerStyle={{ paddingBottom: 40 + (insets?.bottom || 16) }}
              showsVerticalScrollIndicator={false}
            >
              {/* Photo Preview Thumbnail */}
              <View style={styles.cameraFormPhotoCard}>
                <Image
                  source={{ uri: capturedPhotoUri }}
                  style={styles.cameraFormPhotoThumb}
                  resizeMode="cover"
                />
                <View style={styles.cameraFormPhotoBadge}>
                  <Ionicons name="camera" size={13} color="#FFFFFF" />
                  <Text style={styles.cameraFormPhotoBadgeText}>Hasil Pemindaian Kamera</Text>
                </View>
                <TouchableOpacity
                  style={styles.cameraFormRetakeFloatBtn}
                  onPress={() => setStep('PREVIEW')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="eye-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.cameraFormRetakeFloatText}>Perbesar</Text>
                </TouchableOpacity>
              </View>

              {/* Judul Materi */}
              <Text style={styles.scannerFormLabel}>Judul Materi Perkuliahan *</Text>
              <TextInput
                style={styles.scannerFormInput}
                placeholder="Contoh: Slide Struktur Data Graph & Pohon"
                placeholderTextColor={COLORS.textMuted}
                value={title}
                onChangeText={setTitle}
              />

              {/* Mata Kuliah */}
              <Text style={styles.scannerFormLabel}>Mata Kuliah *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 14 }}
                contentContainerStyle={{ gap: 8 }}
              >
                {courses.map((crs) => {
                  const isSelected = crs.id === courseId;
                  return (
                    <TouchableOpacity
                      key={crs.id}
                      style={[
                        styles.scannerCourseChip,
                        isSelected && { backgroundColor: crs.color, borderColor: crs.color },
                      ]}
                      onPress={() => setCourseId(crs.id)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.scannerCourseChipText,
                          isSelected && { color: '#FFFFFF', fontWeight: '800' },
                        ]}
                      >
                        {crs.code} – {crs.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Pertemuan */}
              <Text style={styles.scannerFormLabel}>Pertemuan Keberapa? *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 14 }}
                contentContainerStyle={{ gap: 8 }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((num) => {
                  const isSelected = String(num) === String(meetingNumber);
                  return (
                    <TouchableOpacity
                      key={num}
                      style={[
                        styles.scannerMeetingChip,
                        isSelected && styles.scannerMeetingChipActive,
                      ]}
                      onPress={() => setMeetingNumber(String(num))}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.scannerMeetingChipText,
                          isSelected && styles.scannerMeetingChipTextActive,
                        ]}
                      >
                        P{num}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Topik Pertemuan */}
              <Text style={styles.scannerFormLabel}>Topik Pertemuan / Bahasan</Text>
              <TextInput
                style={styles.scannerFormInput}
                placeholder="Contoh: Implementasi Traversal BFS & DFS"
                placeholderTextColor={COLORS.textMuted}
                value={meetingTopic}
                onChangeText={setMeetingTopic}
              />

              {/* Catatan Tambahan */}
              <Text style={styles.scannerFormLabel}>Deskripsi atau Catatan Tambahan (Opsional)</Text>
              <TextInput
                style={[styles.scannerFormInput, { height: 75, textAlignVertical: 'top' }]}
                placeholder="Tulis catatan penting dosen saat memaparkan slide atau materi ini..."
                placeholderTextColor={COLORS.textMuted}
                value={userNotes}
                onChangeText={setUserNotes}
                multiline
              />

              {/* Penjelasan Penyimpanan Lokal Persisten */}
              <View style={styles.scannerStorageInfoCard}>
                <Ionicons name="folder-open-outline" size={20} color={COLORS.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.scannerStorageInfoTitle}>Penyimpanan Foto Lokal Persisten</Text>
                  <Text style={styles.scannerStorageInfoDesc}>
                    Foto disalin ke direktori dokumen lokal HP Anda secara permanen. Materi dan foto tetap dapat dibuka kembali kapan saja meskipun aplikasi ditutup atau tanpa internet.
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <TouchableOpacity
                  style={styles.scannerCancelBtn}
                  onPress={() => setStep('PREVIEW')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.scannerCancelBtnText}>Kembali ke Foto</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.scannerSubmitBtn}
                  onPress={handleSubmitForm}
                  disabled={isSaving}
                  activeOpacity={0.8}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <Text style={styles.scannerSubmitBtnText}>Simpan ke Materi</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </View>
    </Modal>
  );
}

// =================================================================
// WEEK 7 – ANGGOTA 2: FULL-SCREEN SCANNED PHOTO VIEWER MODAL
// =================================================================
function PhotoViewerModal({ material, insets, onClose, onDelete }) {
  const { styles } = useStudyMate();
  const photoUri = material?.imageUri || material?.photo_uri || null;
  if (!material || !photoUri) return null;

  const handleShare = async () => {
    try {
      await Share.share({
        title: material.title,
        message: `Materi Kuliah StudyMate: ${material.title} (${material.courseName} - Pertemuan ${material.meetingNumber})`,
        url: photoUri,
      });
    } catch { }
  };

  return (
    <Modal visible={true} animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#090D16' }}>
        <StatusBar barStyle="light-content" backgroundColor="#090D16" />

        {/* Top Header */}
        <SafeAreaView edges={['top']} style={styles.photoViewerTopBar}>
          <TouchableOpacity style={styles.cameraCircleBtn} onPress={onClose} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.photoViewerTitle} numberOfLines={1}>
              {material.title}
            </Text>
            <Text style={styles.photoViewerSubtitle} numberOfLines={1}>
              {material.courseName} • Pertemuan {material.meetingNumber}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.cameraCircleBtn} onPress={handleShare} activeOpacity={0.75}>
              <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cameraCircleBtn, { backgroundColor: COLORS.rose + '33' }]}
              onPress={() => onDelete(material.id)}
              activeOpacity={0.75}
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.rose} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        {/* Image Full Center */}
        <View style={styles.photoViewerImageWrapper}>
          <Image
            source={{ uri: photoUri }}
            style={styles.photoViewerImage}
            resizeMode="contain"
          />
        </View>

        {/* Bottom Info Bar */}
        <SafeAreaView edges={['bottom']} style={styles.photoViewerBottomBar}>
          <View style={styles.photoViewerBottomMetaRow}>
            <Ionicons name="document-text-outline" size={16} color={COLORS.accent} />
            <Text style={styles.photoViewerBottomTopic} numberOfLines={2}>
              {material.meetingTopic || 'Hasil Scan Papan Tulis / Slide'}
            </Text>
          </View>
          {material.userNotes ? (
            <Text style={styles.photoViewerNotesText} numberOfLines={3}>
              📝 Catatan: {material.userNotes}
            </Text>
          ) : null}
          <View style={styles.photoViewerStorageBadge}>
            <Ionicons name="save-outline" size={13} color="#94A3B8" />
            <Text style={styles.photoViewerStorageText}>
              Tersimpan Permanen di Memori HP (Offline Ready)
            </Text>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// =================================================================
// 12. ROOT EXPORT DENGAN SAFE AREA & GLOBAL STATE PROVIDER
// =================================================================
export default function App() {
  return (
    <SafeAreaProvider>
      <StudyMateProvider>
        <StudyMateApp />
      </StudyMateProvider>
    </SafeAreaProvider>
  );
}

// =================================================================
// 13. STYLESHEET (CLEAN, RESPONSIVE, WCAG AAA ACCESSIBLE)
// WEEK 12: Dynamic StyleSheet factory for Light Mode & Dark Mode
// =================================================================
function createStyles(COLORS) {
  return StyleSheet.create({
    safeAreaContainer: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    mainContentFlex: {
      flex: 1,
    },
    screenContainer: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 12,
    },

    // App Header
    headerContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    headerTextGroup: {
      flex: 1,
      marginRight: 10,
    },
    headerSubtitle: {
      fontSize: 12,
      color: COLORS.textSecondary,
      fontWeight: '500',
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: COLORS.textPrimary,
      letterSpacing: -0.4,
      marginTop: 1,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerIconButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    headerBadge: {
      position: 'absolute',
      top: -2,
      right: -2,
      backgroundColor: COLORS.rose,
      minWidth: 17,
      height: 17,
      borderRadius: 8.5,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    headerBadgeText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
    },

    // Badge Component
    badgeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '700',
    },

    // Hero Progress Banner
    heroBanner: {
      backgroundColor: COLORS.primaryDark,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      elevation: 3,
      shadowColor: COLORS.primaryDark,
      shadowOpacity: 0.22,
      shadowOffset: { width: 0, height: 3 },
      shadowRadius: 6,
    },
    heroBannerContent: {
      flex: 1,
    },
    heroStreakRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
    },
    heroStreakText: {
      color: '#FEF08A',
      fontSize: 12,
      fontWeight: '700',
    },
    heroTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: 3,
    },
    heroSubtitle: {
      fontSize: 12,
      color: '#E0E7FF',
      marginBottom: 12,
      lineHeight: 16,
    },
    heroProgressBarBg: {
      height: 7,
      backgroundColor: 'rgba(255, 255, 255, 0.22)',
      borderRadius: 3.5,
      overflow: 'hidden',
    },
    heroProgressBarFill: {
      height: '100%',
      backgroundColor: '#34D399',
      borderRadius: 3.5,
    },

    // Stats Grid (Responsive 2 Columns or 4 on Wide)
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 16,
    },
    statCard: {
      backgroundColor: COLORS.card,
      borderRadius: 12,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      elevation: 1,
      shadowColor: '#000',
      shadowOpacity: 0.03,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 4,
    },
    statIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statContentCol: {
      flex: 1,
      marginLeft: 10,
    },
    statValue: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    statTitle: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    statSubtitle: {
      fontSize: 9,
      color: COLORS.textMuted,
    },

    // Quick Action Bar
    quickActionBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: COLORS.card,
      borderRadius: 14,
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 18,
    },
    quickActionButton: {
      alignItems: 'center',
      flex: 1,
      paddingHorizontal: 2,
    },
    quickActionIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 5,
    },
    quickActionLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textPrimary,
      textAlign: 'center',
    },

    // Section Headers
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    sectionSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
    },
    sectionActionText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },

    // Material Card
    materialCard: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 12,
      elevation: 1,
      shadowColor: '#000',
      shadowOpacity: 0.04,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 4,
    },
    materialCardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    materialMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      flexWrap: 'wrap',
      gap: 6,
      marginRight: 8,
    },
    materialCourseTag: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
      flexShrink: 1,
    },
    checkCircleButton: {
      padding: 2,
    },
    materialTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textPrimary,
      lineHeight: 19,
      marginBottom: 4,
    },
    materialTopicText: {
      fontSize: 12,
      color: COLORS.textSecondary,
      marginBottom: 3,
    },
    materialFileMeta: {
      fontSize: 11,
      color: COLORS.textMuted,
      marginBottom: 10,
    },
    materialCardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: COLORS.divider,
      paddingTop: 10,
      gap: 8,
    },
    actionPillAi: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.accentLight,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      gap: 4,
    },
    actionPillAiText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.violet,
    },
    actionPillNotes: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primaryLight,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      gap: 4,
    },
    actionPillNotesText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.primary,
    },
    actionDeleteButton: {
      marginLeft: 'auto',
      padding: 5,
    },

    // Course Card
    courseCard: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 15,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.04,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 4,
    },
    courseCardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 10,
    },
    courseMainInfo: {
      flex: 1,
      marginRight: 10,
    },
    courseBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
    },
    courseCodeBadge: {
      fontSize: 11,
      fontWeight: '800',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    courseSksText: {
      fontSize: 11,
      color: COLORS.textMuted,
      fontWeight: '600',
    },
    courseNameText: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 3,
    },
    courseLecturerText: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    courseSchedulePill: {
      alignItems: 'flex-end',
      flexShrink: 0,
    },
    courseDayText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    courseTimeText: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    courseRoomText: {
      fontSize: 10,
      color: COLORS.textMuted,
      marginTop: 2,
    },
    courseProgressContainer: {
      borderTopWidth: 1,
      borderTopColor: COLORS.divider,
      paddingTop: 8,
    },
    courseProgressRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 5,
    },
    courseProgressLabel: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '500',
    },
    courseProgressValue: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    progressBarBg: {
      height: 5,
      backgroundColor: COLORS.inputBackground,
      borderRadius: 2.5,
      overflow: 'hidden',
    },
    progressBarFill: {
      height: '100%',
      borderRadius: 2.5,
    },

    // Task Item Card
    taskItemCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 9,
    },
    taskItemCardCompleted: {
      opacity: 0.65,
      backgroundColor: COLORS.inputBackground,
    },
    taskCheckboxTouch: {
      padding: 4,
      alignSelf: 'flex-start',
      marginTop: 2,
    },
    taskDetailsCol: {
      flex: 1,
      paddingHorizontal: 8,
    },
    taskTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    taskTitleCompleted: {
      textDecorationLine: 'line-through',
      color: COLORS.textMuted,
    },
    taskCourseSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    taskDescText: {
      fontSize: 11,
      color: COLORS.textMuted,
      marginTop: 2,
    },
    taskMetaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 6,
    },
    taskDeleteTouch: {
      padding: 6,
    },

    // Materials Screen Wrapper
    materialsHeaderWrapper: {
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    searchBarContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.inputBackground,
      borderRadius: 12,
      paddingHorizontal: 12,
      height: 42,
      marginBottom: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 13,
      color: COLORS.textPrimary,
      marginLeft: 8,
    },
    filterPillRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 10,
      flexWrap: 'wrap',
    },
    statusFilterPill: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 18,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    statusFilterPillActive: {
      backgroundColor: COLORS.primaryLight,
      borderColor: COLORS.primary,
    },
    statusFilterText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    statusFilterTextActive: {
      color: COLORS.primary,
      fontWeight: '700',
    },
    horizontalFilterScroll: {
      marginBottom: 8,
    },
    courseFilterChip: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginRight: 8,
    },
    courseFilterChipActive: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    courseFilterChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    courseFilterChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    meetingFilterScroll: {
      marginBottom: 8,
    },
    meetingFilterChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      backgroundColor: COLORS.inputBackground,
      marginRight: 6,
    },
    meetingFilterChipActive: {
      backgroundColor: COLORS.textPrimary,
    },
    meetingFilterChipText: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    meetingFilterChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    listHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    listCountText: {
      fontSize: 12,
      fontWeight: '600',
      color: COLORS.textMuted,
    },
    addMaterialSmallBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primary,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      gap: 4,
    },
    addMaterialSmallBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    // Screen Banner & Add Button
    screenBannerRow: {
      backgroundColor: COLORS.primaryLight,
      borderRadius: 12,
      padding: 12,
      marginBottom: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    screenBannerText: {
      flex: 1,
      fontSize: 11,
      color: COLORS.primaryDark,
      lineHeight: 16,
      marginRight: 8,
    },
    primaryAddButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primary,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 8,
      gap: 3,
    },
    primaryAddButtonText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },

    // Empty State
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
      paddingHorizontal: 20,
    },
    emptyIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: COLORS.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    emptyTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 3,
      textAlign: 'center',
    },
    emptySubtitle: {
      fontSize: 12,
      color: COLORS.textMuted,
      textAlign: 'center',
      lineHeight: 17,
      marginBottom: 12,
    },
    emptyActionButton: {
      backgroundColor: COLORS.primary,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 8,
    },
    emptyActionText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    allClearCard: {
      backgroundColor: COLORS.emeraldLight,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    allClearTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: COLORS.emeraldText,
      marginTop: 4,
    },
    allClearSubtitle: {
      fontSize: 11,
      color: COLORS.emeraldSubtext,
      marginTop: 2,
    },

    // Profile & Schedule Screen
    profileHeroCard: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 14,
    },
    profileAvatarBox: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: COLORS.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileAvatarInitials: {
      fontSize: 20,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    profileInfoCol: {
      flex: 1,
      marginLeft: 12,
    },
    profileNameText: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    profileNimText: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    profileMajorText: {
      fontSize: 11,
      color: COLORS.primary,
      fontWeight: '600',
      marginTop: 1,
    },
    profileCampusText: {
      fontSize: 10,
      color: COLORS.textMuted,
    },
    scheduleUploadCard: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 14,
    },
    scheduleIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: COLORS.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scheduleUploadTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    scheduleUploadDesc: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
      lineHeight: 15,
    },
    uploadScheduleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primary,
      borderRadius: 10,
      paddingVertical: 9,
      gap: 6,
      marginTop: 6,
    },
    uploadScheduleButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    scheduleItemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 8,
    },
    scheduleDayBadge: {
      width: 50,
      height: 36,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scheduleDayText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    scheduleCourseName: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    scheduleTimeRoom: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    settingsContainer: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
    },
    settingDivider: {
      height: 1,
      backgroundColor: COLORS.divider,
    },
    settingLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    settingDesc: {
      fontSize: 10,
      color: COLORS.textSecondary,
      marginTop: 1,
    },

    // Modal Common Styles
    modalSafeArea: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: COLORS.card,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    modalHeaderTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    modalHeaderSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 1,
    },
    modalCloseButton: {
      padding: 4,
    },
    modalScrollBody: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
    },

    // AI Assistant Modal Styles
    aiBadgeIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: COLORS.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    aiTabContainer: {
      flexDirection: 'row',
      backgroundColor: COLORS.card,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
    },
    aiTabButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 11,
      gap: 5,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    aiTabButtonActive: {
      borderBottomColor: COLORS.primary,
    },
    aiTabText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textMuted,
    },
    aiTabTextActive: {
      color: COLORS.primary,
      fontWeight: '800',
    },
    aiContentCard: {
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 14,
    },
    aiBannerPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.accentLight,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      alignSelf: 'flex-start',
      gap: 4,
      marginBottom: 8,
    },
    aiBannerPillText: {
      fontSize: 11,
      color: '#7C3AED',
      fontWeight: '700',
    },
    aiSummaryTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    aiSectionSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginBottom: 12,
      lineHeight: 16,
    },
    aiSummaryParagraph: {
      fontSize: 13,
      color: COLORS.textSecondary,
      lineHeight: 20,
      marginBottom: 12,
    },
    aiNoteCallout: {
      flexDirection: 'row',
      backgroundColor: COLORS.primaryLight,
      borderRadius: 10,
      padding: 10,
      gap: 6,
      marginBottom: 12,
    },
    aiNoteCalloutText: {
      flex: 1,
      fontSize: 11,
      color: COLORS.primaryDark,
      lineHeight: 16,
    },
    aiShareButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: COLORS.primary,
      gap: 6,
    },
    aiShareButtonText: {
      color: COLORS.primary,
      fontSize: 12,
      fontWeight: '700',
    },
    keyPointRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: 10,
      gap: 8,
    },
    keyPointBullet: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: COLORS.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    keyPointBulletText: {
      color: COLORS.primary,
      fontSize: 11,
      fontWeight: '800',
    },
    keyPointContent: {
      flex: 1,
      fontSize: 12,
      color: COLORS.textPrimary,
      lineHeight: 18,
    },
    quizCard: {
      backgroundColor: COLORS.background,
      borderRadius: 12,
      padding: 11,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    quizQuestionText: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      lineHeight: 19,
      marginBottom: 8,
    },
    quizOptionBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderRadius: 8,
      padding: 8,
      marginBottom: 5,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    quizOptionCorrect: {
      borderColor: COLORS.emerald,
      backgroundColor: COLORS.emeraldLight,
    },
    quizOptionLetter: {
      fontSize: 11,
      fontWeight: '800',
      color: COLORS.textSecondary,
      width: 20,
    },
    quizOptionLetterCorrect: {
      color: COLORS.emeraldText,
    },
    quizOptionLabel: {
      fontSize: 11,
      color: COLORS.textPrimary,
      flex: 1,
    },
    quizOptionLabelCorrect: {
      color: COLORS.emeraldText,
      fontWeight: '700',
    },
    quizRevealButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 7,
      gap: 5,
      marginTop: 4,
    },
    quizRevealButtonText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.primary,
    },
    quizExplanationBox: {
      backgroundColor: COLORS.card,
      borderRadius: 8,
      padding: 9,
      marginTop: 6,
      borderLeftWidth: 3,
      borderLeftColor: COLORS.primary,
    },
    quizExplanationTitle: {
      fontSize: 11,
      fontWeight: '800',
      color: COLORS.primary,
      marginBottom: 2,
    },
    quizExplanationText: {
      fontSize: 11,
      color: COLORS.textSecondary,
      lineHeight: 15,
    },

    // Notes Modal Styles
    notesContainer: {
      flex: 1,
      padding: 16,
    },
    notesInstructionText: {
      fontSize: 12,
      color: COLORS.textSecondary,
      lineHeight: 17,
      marginBottom: 10,
    },
    notesTextInput: {
      flex: 1,
      backgroundColor: COLORS.card,
      borderRadius: 14,
      padding: 14,
      fontSize: 13,
      color: COLORS.textPrimary,
      lineHeight: 20,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 12,
    },
    saveNotesButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primary,
      borderRadius: 12,
      paddingVertical: 12,
      gap: 6,
    },
    saveNotesButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    // Form Components & Modals
    formLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 5,
      marginTop: 6,
    },
    formInput: {
      backgroundColor: COLORS.card,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      paddingHorizontal: 12,
      paddingVertical: 9,
      fontSize: 12,
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    filePickerButton: {
      backgroundColor: COLORS.primaryLight,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: COLORS.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    filePickerButtonTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.primaryDark,
      marginTop: 4,
      textAlign: 'center',
    },
    filePickerButtonSub: {
      fontSize: 10,
      color: COLORS.textSecondary,
      marginTop: 2,
      textAlign: 'center',
    },
    formCourseOption: {
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginRight: 6,
    },
    formCourseOptionActive: {
      backgroundColor: COLORS.primaryLight,
    },
    formCourseOptionText: {
      fontSize: 11,
      color: COLORS.textSecondary,
      fontWeight: '600',
    },
    fileTypeChoice: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      alignItems: 'center',
    },
    fileTypeChoiceActive: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    fileTypeChoiceText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    fileTypeChoiceTextActive: {
      color: '#FFFFFF',
    },
    priorityOptionBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      alignItems: 'center',
    },
    priorityOptionBtnActive: {
      backgroundColor: COLORS.textPrimary,
      borderColor: COLORS.textPrimary,
    },
    priorityOptionBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    priorityOptionBtnTextActive: {
      color: '#FFFFFF',
    },
    dayChoiceBtn: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginRight: 6,
    },
    dayChoiceBtnActive: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    dayChoiceBtnText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.textSecondary,
    },
    dayChoiceBtnTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    formSubmitButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.primary,
      borderRadius: 12,
      paddingVertical: 12,
      gap: 6,
      marginTop: 12,
    },
    formSubmitButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    // Schedule Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
    },
    scheduleModalBox: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: COLORS.card,
      borderRadius: 18,
      padding: 18,
      elevation: 8,
    },
    scheduleModalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    scheduleModalTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    scheduleModalSubtitle: {
      fontSize: 11,
      color: COLORS.textSecondary,
      lineHeight: 16,
      marginBottom: 14,
    },
    uploadOptionsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },
    uploadOptionBtn: {
      flex: 1,
      backgroundColor: COLORS.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      padding: 14,
      alignItems: 'center',
    },
    uploadOptionBtnTitle: {
      fontSize: 11,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginTop: 6,
      textAlign: 'center',
    },
    uploadOptionBtnSub: {
      fontSize: 9,
      color: COLORS.textMuted,
      marginTop: 2,
      textAlign: 'center',
    },
    parsingIndicatorBox: {
      paddingVertical: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    parsingStatusText: {
      fontSize: 11,
      fontWeight: '600',
      color: COLORS.primary,
      marginTop: 10,
      textAlign: 'center',
    },
    scheduleCancelBtn: {
      paddingVertical: 8,
      alignItems: 'center',
    },
    scheduleCancelBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textMuted,
    },

    // Notification Modal Styles
    notifCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.card,
      borderRadius: 12,
      padding: 11,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      marginBottom: 8,
    },
    notifCardUnread: {
      backgroundColor: COLORS.primaryLight,
      borderColor: COLORS.primary + '40',
    },
    notifIconCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    notifItemTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    notifItemTime: {
      fontSize: 9,
      color: COLORS.textMuted,
    },
    notifItemMsg: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginTop: 2,
      lineHeight: 15,
    },
    markAllReadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      gap: 6,
      marginTop: 6,
    },
    markAllReadBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },

    // Bottom Navigation Bar (Anggota 3)
    bottomNavContainer: {
      flexDirection: 'row',
      backgroundColor: COLORS.card,
      borderTopWidth: 1,
      borderTopColor: COLORS.cardBorder,
      alignItems: 'center',
      justifyContent: 'space-around',
      elevation: 8,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowOffset: { width: 0, height: -2 },
      shadowRadius: 5,
    },
    bottomNavItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 4,
      position: 'relative',
    },
    bottomNavLabel: {
      fontSize: 10,
      fontWeight: '600',
      color: COLORS.textMuted,
      marginTop: 2,
    },
    bottomNavLabelActive: {
      color: COLORS.primary,
      fontWeight: '800',
    },

    // =================================================================
    // WEEK 6 STYLES: Offline Banner, Error Card, Loading Indicator
    // =================================================================
    offlineBannerContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.amberLight,
      borderWidth: 1,
      borderColor: COLORS.amberBorder,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginBottom: 14,
    },
    offlineBannerTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: COLORS.amberText,
    },
    offlineBannerSubtitle: {
      fontSize: 11,
      color: COLORS.amberSubtext,
      marginTop: 2,
    },
    offlineRetryButton: {
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.amberBorder,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    offlineRetryText: {
      fontSize: 11,
      fontWeight: '800',
      color: COLORS.amberText,
    },

    apiErrorCardContainer: {
      backgroundColor: COLORS.roseLight,
      borderWidth: 1,
      borderColor: COLORS.roseBorder,
      borderRadius: 16,
      padding: 16,
      alignItems: 'center',
      marginVertical: 12,
    },
    apiErrorIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: COLORS.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    apiErrorTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.rose,
      marginBottom: 4,
    },
    apiErrorMessage: {
      fontSize: 13,
      color: COLORS.roseText,
      textAlign: 'center',
      lineHeight: 18,
      marginBottom: 12,
    },
    apiErrorRetryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.rose,
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 10,
    },
    apiErrorRetryText: {
      fontSize: 13,
      fontWeight: '800',
      color: '#FFFFFF',
    },

    inlineLoadingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      gap: 8,
    },
    inlineLoadingText: {
      fontSize: 13,
      color: COLORS.textMuted,
      fontWeight: '600',
    },

    // =================================================================
    // WEEK 7 – DEVICE SENSORS & SMART MATERIAL SCANNER STYLES
    // =================================================================

    // Scan Button in Materials Header
    scanMaterialBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#7C3AED',
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      gap: 5,
    },
    scanMaterialBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },

    // Material Card Scanned Thumbnail
    materialPhotoThumbBox: {
      position: 'relative',
      height: 140,
      borderRadius: 10,
      overflow: 'hidden',
      marginTop: 8,
      marginBottom: 4,
      backgroundColor: '#0F172A',
    },
    materialPhotoThumbImage: {
      width: '100%',
      height: '100%',
    },
    materialPhotoThumbOverlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 6,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
    },
    materialPhotoThumbBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    materialPhotoThumbBadgeText: {
      color: '#EDE9FE',
      fontSize: 11,
      fontWeight: '700',
    },
    materialPhotoExpandBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#7C3AED',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    materialPhotoExpandText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
    },

    // Footer Action Pill for Scan
    actionPillScan: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.violetLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      gap: 4,
    },
    actionPillScanText: {
      color: COLORS.violet,
      fontSize: 11,
      fontWeight: '700',
    },

    // Camera Permission Box
    cameraPermissionBox: {
      flex: 1,
      backgroundColor: '#090D16',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 28,
    },
    cameraPermissionIconWrap: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: COLORS.primaryLight,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 20,
    },
    cameraPermissionTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: 10,
      textAlign: 'center',
    },
    cameraPermissionSubtitle: {
      fontSize: 14,
      color: '#94A3B8',
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: 28,
    },
    cameraPermissionGrantBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.primary,
      paddingHorizontal: 24,
      paddingVertical: 14,
      borderRadius: 12,
      gap: 8,
      width: '100%',
      justifyContent: 'center',
    },
    cameraPermissionGrantBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },
    cameraPermissionBackBtn: {
      paddingVertical: 14,
      marginTop: 10,
    },
    cameraPermissionBackBtnText: {
      color: '#94A3B8',
      fontSize: 14,
      fontWeight: '600',
    },

    // Camera Live Viewfinder
    cameraLiveTopBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    cameraCircleBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    cameraLiveTitleBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(124, 58, 237, 0.8)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    cameraLiveTitleText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },
    cameraViewfinderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cameraViewfinderFrame: {
      width: '84%',
      height: '65%',
      position: 'relative',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.35)',
    },
    cornerGuide: {
      position: 'absolute',
      width: 24,
      height: 24,
      borderColor: '#A78BFA',
    },
    cornerTL: {
      top: -2,
      left: -2,
      borderTopWidth: 4,
      borderLeftWidth: 4,
      borderTopLeftRadius: 16,
    },
    cornerTR: {
      top: -2,
      right: -2,
      borderTopWidth: 4,
      borderRightWidth: 4,
      borderTopRightRadius: 16,
    },
    cornerBL: {
      bottom: -2,
      left: -2,
      borderBottomWidth: 4,
      borderLeftWidth: 4,
      borderBottomLeftRadius: 16,
    },
    cornerBR: {
      bottom: -2,
      right: -2,
      borderBottomWidth: 4,
      borderRightWidth: 4,
      borderBottomRightRadius: 16,
    },
    cameraGuideBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      marginTop: 18,
    },
    cameraGuideText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    cameraLiveBottomBar: {
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      paddingVertical: 20,
      alignItems: 'center',
    },
    cameraShutterOuter: {
      width: 76,
      height: 76,
      borderRadius: 38,
      borderWidth: 4,
      borderColor: '#FFFFFF',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    cameraShutterInner: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#FFFFFF',
    },
    cameraShutterHintText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
      marginTop: 8,
    },

    // Camera Preview Screen
    cameraPreviewTopBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: '#0F172A',
    },
    cameraPreviewTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    cameraPreviewImageWrapper: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 12,
    },
    cameraPreviewImage: {
      width: '100%',
      height: '100%',
      borderRadius: 12,
    },
    cameraPreviewBottomBar: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 18,
      backgroundColor: '#0F172A',
      gap: 12,
    },
    cameraRetakeBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 13,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: '#475569',
      gap: 6,
    },
    cameraRetakeBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    cameraUsePhotoBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: COLORS.primary,
      gap: 6,
    },
    cameraUsePhotoBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },

    // Camera Info Form
    cameraFormWrapper: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    cameraFormHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
      backgroundColor: COLORS.card,
    },
    cameraFormBackBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: COLORS.inputBackground,
    },
    cameraFormHeaderTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    cameraFormScroll: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    cameraFormPhotoCard: {
      position: 'relative',
      height: 160,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: '#0F172A',
      marginBottom: 16,
    },
    cameraFormPhotoThumb: {
      width: '100%',
      height: '100%',
    },
    cameraFormPhotoBadge: {
      position: 'absolute',
      top: 10,
      left: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    cameraFormPhotoBadgeText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },
    cameraFormRetakeFloatBtn: {
      position: 'absolute',
      bottom: 10,
      right: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(124, 58, 237, 0.85)',
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    cameraFormRetakeFloatText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    scannerFormLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    scannerFormInput: {
      backgroundColor: COLORS.card,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 14,
      color: COLORS.textPrimary,
      marginBottom: 14,
    },
    scannerCourseChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      backgroundColor: COLORS.card,
    },
    scannerCourseChipText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    scannerMeetingChip: {
      width: 44,
      height: 38,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      backgroundColor: COLORS.card,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scannerMeetingChipActive: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    scannerMeetingChipText: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    scannerMeetingChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    scannerStorageInfoCard: {
      flexDirection: 'row',
      backgroundColor: COLORS.primaryLight,
      padding: 12,
      borderRadius: 12,
      gap: 10,
      alignItems: 'flex-start',
      borderWidth: 1,
      borderColor: COLORS.primaryBorder,
      marginBottom: 10,
    },
    scannerStorageInfoTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: COLORS.primary,
      marginBottom: 2,
    },
    scannerStorageInfoDesc: {
      fontSize: 11,
      color: COLORS.textSecondary,
      lineHeight: 16,
    },
    scannerCancelBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      backgroundColor: COLORS.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scannerCancelBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    scannerSubmitBtn: {
      flex: 1.5,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: COLORS.primary,
      gap: 6,
    },
    scannerSubmitBtnText: {
      fontSize: 14,
      fontWeight: '800',
      color: '#FFFFFF',
    },

    // Full-Screen Photo Viewer
    photoViewerTopBar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
    },
    photoViewerTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    photoViewerSubtitle: {
      fontSize: 12,
      color: '#94A3B8',
      marginTop: 1,
    },
    photoViewerImageWrapper: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 8,
    },
    photoViewerImage: {
      width: '100%',
      height: '100%',
    },
    photoViewerBottomBar: {
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      paddingHorizontal: 18,
      paddingVertical: 14,
    },
    photoViewerBottomMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    photoViewerBottomTopic: {
      flex: 1,
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    photoViewerNotesText: {
      fontSize: 12,
      color: '#CBD5E1',
      lineHeight: 18,
      marginBottom: 8,
    },
    photoViewerStorageBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 2,
    },
    photoViewerStorageText: {
      fontSize: 11,
      color: '#64748B',
      fontWeight: '600',
    },

    // Floating Toast for Shake to Refresh
    shakeFloatingToast: {
      position: 'absolute',
      left: 20,
      right: 20,
      zIndex: 9999,
      backgroundColor: '#0F172AEB',
      borderRadius: 14,
      paddingVertical: 12,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
      borderWidth: 1,
      borderColor: '#334155',
    },
    shakeFloatingToastText: {
      flex: 1,
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 18,
    },

    // =================================================================
    // WEEK 8 – ANGGOTA 3: Edit Profile Modal & Profile Card Styles
    // =================================================================
    editProfilePillBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: COLORS.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: COLORS.primaryBorder,
    },
    editProfilePillBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: COLORS.primary,
    },
    editProfileContainer: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    editProfileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.cardBorder,
      backgroundColor: COLORS.card,
    },
    editProfileHeaderBtn: {
      padding: 6,
    },
    editProfileHeaderTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    editProfileSaveBtn: {
      backgroundColor: COLORS.primary,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 8,
      minWidth: 64,
      alignItems: 'center',
    },
    editProfileSaveBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    editProfileAvatarSection: {
      alignItems: 'center',
      marginVertical: 18,
    },
    editProfileAvatarWrapper: {
      position: 'relative',
    },
    editProfileAvatarImage: {
      width: 104,
      height: 104,
      borderRadius: 52,
      borderWidth: 3,
      borderColor: COLORS.primary,
    },
    editProfileAvatarPlaceholder: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: COLORS.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 3,
      borderColor: COLORS.primary,
    },
    editProfileAvatarPlaceholderText: {
      fontSize: 32,
      fontWeight: '800',
      color: COLORS.primary,
    },
    editProfileAvatarBadge: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      backgroundColor: COLORS.primary,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: COLORS.card,
    },
    editProfileChangePhotoBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 12,
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: COLORS.primaryLight,
      borderRadius: 20,
    },
    editProfileChangePhotoBtnText: {
      color: COLORS.primary,
      fontSize: 13,
      fontWeight: '700',
    },
    editProfilePreviewBadge: {
      marginTop: 6,
      fontSize: 12,
      color: COLORS.emerald,
      fontWeight: '600',
    },
    editProfileFormGroup: {
      marginBottom: 16,
    },
    editProfileSectionHeader: {
      fontSize: 12,
      fontWeight: '800',
      color: COLORS.primary,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 12,
      marginTop: 8,
      paddingBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.primaryLight,
    },
    editProfileLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    editProfileInput: {
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 14,
      color: COLORS.textPrimary,
    },
    editProfileHelperText: {
      fontSize: 11,
      color: COLORS.textMuted,
      marginTop: 4,
      lineHeight: 15,
    },
    editProfileMainSubmitBtn: {
      backgroundColor: COLORS.primary,
      paddingVertical: 14,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    editProfileMainSubmitBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
    editProfileCancelBtn: {
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editProfileCancelBtnText: {
      color: COLORS.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },

    // =================================================================
    // WEEK 10 STYLES: Lokasi Belajar – GPS, Maps, Geocoding, Geofencing
    // =================================================================

    // Permission Screen
    locPermCard: {
      backgroundColor: COLORS.card,
      borderRadius: 20,
      padding: 24,
      marginHorizontal: 16,
      marginTop: 8,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    locPermIconCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: COLORS.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    locPermTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 10,
      textAlign: 'center',
    },
    locPermDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 10,
    },
    locPermInfo: {
      fontSize: 12,
      color: COLORS.textMuted,
      textAlign: 'center',
      lineHeight: 18,
      marginBottom: 16,
      fontStyle: 'italic',
    },
    locPermDeniedBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: COLORS.amberLight,
      borderRadius: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: '#FDE68A',
      marginBottom: 16,
      width: '100%',
    },
    locPermDeniedText: {
      flex: 1,
      fontSize: 12,
      color: '#92400E',
      lineHeight: 18,
    },
    locPermGrantBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: COLORS.primary,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 24,
      width: '100%',
      justifyContent: 'center',
    },
    locPermGrantBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },

    // Section Cards
    locSectionCard: {
      backgroundColor: COLORS.card,
      borderRadius: 16,
      padding: 16,
      marginHorizontal: 16,
      marginTop: 12,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
      shadowColor: '#000',
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 1,
    },
    locSectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 14,
    },
    locSectionIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    locSectionTitle: {
      flex: 1,
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    locStatusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    locStatusPillText: {
      fontSize: 11,
      fontWeight: '700',
    },

    // Loading & Error
    locLoadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
    },
    locLoadingText: {
      fontSize: 13,
      color: COLORS.textSecondary,
    },
    locErrorBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: COLORS.roseLight,
      borderRadius: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: '#FECACA',
      marginBottom: 10,
    },
    locErrorText: {
      flex: 1,
      fontSize: 12,
      color: COLORS.rose,
      lineHeight: 18,
    },
    locEmptyState: {
      alignItems: 'center',
      paddingVertical: 20,
      gap: 8,
    },
    locEmptyText: {
      fontSize: 13,
      color: COLORS.textMuted,
      textAlign: 'center',
      lineHeight: 18,
    },
    locEmptyInlineText: {
      fontSize: 13,
      color: COLORS.textMuted,
      paddingVertical: 8,
    },

    // Coordinate Grid
    locCoordGrid: {
      flexDirection: 'row',
      backgroundColor: COLORS.inputBackground,
      borderRadius: 12,
      padding: 12,
      marginBottom: 14,
      alignItems: 'center',
    },
    locCoordItem: {
      flex: 1,
      alignItems: 'center',
    },
    locCoordDivider: {
      width: 1,
      height: 36,
      backgroundColor: COLORS.cardBorder,
    },
    locCoordLabel: {
      fontSize: 11,
      color: COLORS.textMuted,
      fontWeight: '600',
      marginBottom: 2,
    },
    locCoordValue: {
      fontSize: 13,
      color: COLORS.textPrimary,
      fontWeight: '800',
      letterSpacing: 0.5,
    },
    locRefreshBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: COLORS.primary,
      borderRadius: 12,
      paddingVertical: 11,
    },
    locRefreshBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },

    // Map
    locMapContainer: {
      borderRadius: 14,
      overflow: 'hidden',
      marginBottom: 10,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    locMap: {
      width: '100%',
      height: 240,
    },
    locMapPlaceholder: {
      height: 180,
      backgroundColor: COLORS.inputBackground,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginBottom: 10,
    },
    locMapPlaceholderText: {
      fontSize: 13,
      color: COLORS.textMuted,
      textAlign: 'center',
      paddingHorizontal: 24,
      lineHeight: 18,
    },
    locCenterMapBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      justifyContent: 'center',
      paddingVertical: 9,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: COLORS.primary,
    },
    locCenterMapBtnText: {
      fontSize: 13,
      color: COLORS.primary,
      fontWeight: '700',
    },

    // Address
    locAddressBox: {
      backgroundColor: COLORS.inputBackground,
      borderRadius: 12,
      padding: 12,
      gap: 8,
    },
    locAddressRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    locAddressValue: {
      flex: 1,
      fontSize: 13,
      color: COLORS.textPrimary,
      lineHeight: 18,
    },

    // Geofencing
    locGeofenceDesc: {
      fontSize: 13,
      color: COLORS.textSecondary,
      lineHeight: 18,
      marginBottom: 12,
    },
    locGeofenceItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.inputBackground,
      borderRadius: 12,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    locGeofenceItemActive: {
      borderColor: COLORS.emerald,
      backgroundColor: COLORS.emeraldLight,
    },
    locGeofenceItemLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    locGeofenceStatusDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 4,
    },
    locGeofenceName: {
      fontSize: 14,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 2,
    },
    locGeofenceInfo: {
      fontSize: 11,
      color: COLORS.textMuted,
      marginBottom: 4,
    },
    locGeofenceStatusPill: {
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 20,
      marginTop: 2,
    },
    locGeofenceStatusText: {
      fontSize: 11,
      fontWeight: '700',
    },
    locGeofenceDeleteBtn: {
      padding: 8,
      marginLeft: 4,
    },
    locAddGeofenceBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: COLORS.primary,
      borderStyle: 'dashed',
      marginTop: 4,
      justifyContent: 'center',
    },
    locAddGeofenceBtnText: {
      fontSize: 13,
      color: COLORS.primary,
      fontWeight: '700',
    },
    locAddGeofenceForm: {
      backgroundColor: COLORS.primaryLight,
      borderRadius: 14,
      padding: 14,
      marginTop: 10,
      gap: 10,
      borderWidth: 1,
      borderColor: COLORS.primaryBorder,
    },
    locAddGeofenceFormTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: COLORS.primaryDark,
      marginBottom: 2,
    },
    locGeofenceInput: {
      backgroundColor: COLORS.card,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 14,
      color: COLORS.textPrimary,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    locGeofenceSaveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: COLORS.primary,
      borderRadius: 12,
      paddingVertical: 11,
    },
    locGeofenceSaveBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    locGeofenceCancelBtn: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.inputBackground,
      borderRadius: 12,
      paddingVertical: 11,
      borderWidth: 1,
      borderColor: COLORS.cardBorder,
    },
    locGeofenceCancelBtnText: {
      color: COLORS.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },

    // Battery Info
    locBatteryInfo: {
      fontSize: 13,
      color: COLORS.primaryDark,
      lineHeight: 22,
    },

  });
}
