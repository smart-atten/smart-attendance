// 환경설정(SCR-012~015)·더보기(SCR-009~011) 화면용 도메인 함수.

export const APP_STORAGE_PREFIX = 'smart-attendance.';

export const SETTINGS_KEYS = {
  pushPreferences: 'smart-attendance.settings.push',
  deviceRequests: 'smart-attendance.settings.deviceRequests',
};

/** 세부 알림 항목. 서버에는 전체 푸시 여부(pushEnabled)만 있으므로 세부 항목은 이 기기에 저장합니다. */
export const PUSH_GROUPS = [
  {
    title: '출결 및 수업 알림',
    badge: '실시간 푸시',
    items: [
      { key: 'attendanceStart', label: '출석 체크 시작 알림', description: '수업 시작 10분 전 전자출결 체크 시작 알림 수신' },
      { key: 'attendanceChange', label: '출결 상태 변동 알림', description: '출석 인정, 지각, 결석 처리 완료 시 즉시 안내' },
      { key: 'appealResult', label: '이의신청 처리 결과', description: '제출한 출결 이의신청 승인/반려 시 알림' },
      { key: 'beacon', label: '비콘/블루투스 자동인식 알림', description: '강의실 입실 시 자동 출석 비콘 감지 완료 안내' },
    ],
  },
  {
    title: '공지 및 학사 알림',
    badge: '교내 연동',
    items: [
      { key: 'urgentNotice', label: '[긴급/중요] 학사 긴급공지', description: '서버 점검, 시스템 장애 및 긴급 휴강·보강 일정 안내', recommended: true },
      { key: 'generalNotice', label: '일반 학사 공지사항', description: '소속 단과대 및 학과 새 공지 등록 시 알림' },
      { key: 'qnaAnswer', label: 'Q&A 답변 알림', description: '내 문의에 답변이 등록되면 알림' },
    ],
  },
];

export const DEFAULT_PUSH_PREFERENCES = {
  attendanceStart: true,
  attendanceChange: true,
  appealResult: true,
  beacon: true,
  urgentNotice: true,
  generalNotice: false,
  qnaAnswer: true,
};

export function loadPushPreferences(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(SETTINGS_KEYS.pushPreferences) ?? '{}');
    const result = { ...DEFAULT_PUSH_PREFERENCES };
    for (const key of Object.keys(DEFAULT_PUSH_PREFERENCES)) {
      if (typeof saved?.[key] === 'boolean') result[key] = saved[key];
    }
    return result;
  } catch {
    return { ...DEFAULT_PUSH_PREFERENCES };
  }
}

export function savePushPreferences(preferences, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SETTINGS_KEYS.pushPreferences, JSON.stringify(preferences));
  } catch {
    // 저장할 수 없으면 화면 상태만 유지합니다.
  }
}

export const DEVICE_CHANGE_REASONS = [
  { value: 'REPLACE', label: '단말기 기기 변경 (신규 구매/기변)' },
  { value: 'LOST', label: '단말기 분실 및 파손 교체' },
  { value: 'OTHER', label: '기타 (직접 입력)' },
];

export const DEVICE_CHANGE_LIMIT_PER_TERM = 3;

/**
 * 폰 변경 신청 입력값을 검사합니다. 오류가 없으면 null입니다.
 * @param {{ reason: string, detail: string, agreed: boolean }} form
 */
export function validateDeviceChange({ reason, detail, agreed }) {
  if (!DEVICE_CHANGE_REASONS.some((item) => item.value === reason)) return '변경 사유를 선택해 주세요.';
  if (reason === 'OTHER' && !detail.trim()) return '기타 사유를 입력해 주세요.';
  if (detail.length > 200) return '사유는 200자 이하로 입력해 주세요.';
  if (!agreed) return '기존 기기 인증 해제에 동의해 주세요.';
  return null;
}

/** 브라우저 정보(userAgent)로 현재 기기를 짧게 설명합니다. */
export function describeDevice(userAgent = '') {
  const ua = userAgent;
  let os = '알 수 없는 OS';
  if (/iPhone|iPad|iPod/.test(ua)) {
    const version = ua.match(/OS (\d+)[_.](\d+)/);
    os = `iOS${version ? ` ${version[1]}.${version[2]}` : ''}`;
  } else if (/Android/.test(ua)) {
    const version = ua.match(/Android (\d+(?:\.\d+)?)/);
    os = `Android${version ? ` ${version[1]}` : ''}`;
  } else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  let browser = '브라우저';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/SamsungBrowser/.test(ua)) browser = '삼성 인터넷';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  const mobile = /Mobi|Android|iPhone|iPad/.test(ua);
  return { os, browser, kind: mobile ? '모바일' : 'PC' };
}

export function loadDeviceRequests(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(SETTINGS_KEYS.deviceRequests) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function saveDeviceRequests(requests, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SETTINGS_KEYS.deviceRequests, JSON.stringify(requests));
  } catch {
    // 저장할 수 없으면 화면 상태만 유지합니다.
  }
}

/**
 * 이 앱이 저장한 값(smart-attendance.*)만 지웁니다. 다른 사이트·앱의 값은 건드리지 않습니다.
 * @returns {number} 지운 항목 수
 */
export function clearAppStorage(storages = [globalThis.localStorage, globalThis.sessionStorage]) {
  let removed = 0;
  for (const storage of storages) {
    if (!storage) continue;
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key?.startsWith(APP_STORAGE_PREFIX)) keys.push(key);
    }
    for (const key of keys) {
      storage.removeItem(key);
      removed += 1;
    }
  }
  return removed;
}

/** 이름 가운데 글자를 가립니다 (유다연 → 유*연). */
export function maskName(name = '') {
  if (name.length <= 1) return name;
  if (name.length === 2) return `${name[0]}*`;
  return `${name[0]}${'*'.repeat(name.length - 2)}${name[name.length - 1]}`;
}

/** 블루투스 신호 세기(RSSI, dBm)를 0~4칸과 문구로 바꿉니다. */
export function rssiLevel(rssi) {
  if (rssi == null || Number.isNaN(Number(rssi))) return { bars: 0, label: '신호 없음' };
  if (rssi >= -60) return { bars: 4, label: '매우 좋음' };
  if (rssi >= -70) return { bars: 3, label: '좋음' };
  if (rssi >= -80) return { bars: 2, label: '보통' };
  if (rssi >= -90) return { bars: 1, label: '약함' };
  return { bars: 0, label: '매우 약함' };
}
