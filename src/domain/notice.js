// 공지사항(SCR-007, SCR-008) 화면용 도메인 함수.
// 서버 게시글(post_type = NOTICE)을 화면 규격으로 바꾸고, 즐겨찾기·읽음 표시는 이 기기에만 저장합니다.

export const NOTICE_FILTER = /** @type {const} */ ({
  ALL: '전체',
  FAVORITE: '즐겨찾기',
  PERSONAL: '개인별 안내',
  GENERAL: '전체 공지',
});

export const NOTICE_FILTERS = [NOTICE_FILTER.ALL, NOTICE_FILTER.FAVORITE, NOTICE_FILTER.PERSONAL, NOTICE_FILTER.GENERAL];

/** 공지 대상: 특정 학생에게만 온 안내(PERSONAL) / 모든 학생 대상 공지(GENERAL) */
export const NOTICE_SCOPE = /** @type {const} */ ({ PERSONAL: 'PERSONAL', GENERAL: 'GENERAL' });

export const STORAGE_KEYS = {
  favorites: 'smart-attendance.notice.favorites',
  read: 'smart-attendance.notice.read',
};

const TITLE_TAG = /^\s*\[(중요|긴급)\]\s*/;

/**
 * "[중요] 제목" 형태의 말머리를 분리합니다.
 * @param {string} title
 * @returns {{ tag: '중요' | '긴급' | null, text: string }}
 */
export function splitTitleTag(title = '') {
  const match = title.match(TITLE_TAG);
  if (!match) return { tag: null, text: title.trim() };
  return { tag: /** @type {'중요' | '긴급'} */ (match[1]), text: title.slice(match[0].length).trim() };
}

const pick = (row, snake, camel) => row[snake] ?? row[camel];

/**
 * 서버 응답(camelCase) 또는 예시 데이터(snake_case)를 공지 화면 규격으로 바꿉니다.
 * 서버 게시글에는 대상·분류 정보가 없으므로 전체 공지로 표시합니다.
 */
export function toNotice(row) {
  const { tag, text } = splitTitleTag(row.title ?? '');
  return {
    notice_id: String(pick(row, 'notice_id', 'postId') ?? row.post_id),
    tag,
    title: text,
    body: row.body ?? '',
    alert: row.alert ?? null,
    label: row.label ?? '학사',
    scope: row.scope ?? NOTICE_SCOPE.GENERAL,
    author_display_name: pick(row, 'author_display_name', 'authorDisplayName') ?? '학사운영팀',
    created_at: pick(row, 'created_at', 'createdAt') ?? null,
    view_count: pick(row, 'view_count', 'viewCount') ?? null,
    attachments: (row.attachments ?? []).map((file) => ({
      attachment_id: String(pick(file, 'attachment_id', 'attachmentId')),
      original_name: pick(file, 'original_name', 'originalName') ?? '첨부파일',
      mime_type: pick(file, 'mime_type', 'mimeType') ?? '',
      download_url: pick(file, 'download_url', 'downloadUrl') ?? null,
      size_bytes: pick(file, 'size_bytes', 'sizeBytes') ?? null,
    })),
  };
}

/** 최신 글이 위로 오도록 정렬합니다. 날짜가 같으면 번호가 큰 글이 위입니다. */
export function sortNotices(notices) {
  return [...notices].sort((a, b) => {
    const diff = new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0);
    if (diff !== 0) return diff;
    return String(b.notice_id).localeCompare(String(a.notice_id), undefined, { numeric: true });
  });
}

/**
 * 분류 탭과 검색어로 목록을 거릅니다.
 * @param {ReturnType<typeof toNotice>[]} notices
 * @param {{ filter?: string, query?: string, favorites?: Set<string> }} options
 */
export function filterNotices(notices, { filter = NOTICE_FILTER.ALL, query = '', favorites = new Set() } = {}) {
  const q = query.trim().toLowerCase();
  return notices.filter((notice) => {
    if (filter === NOTICE_FILTER.FAVORITE && !favorites.has(notice.notice_id)) return false;
    if (filter === NOTICE_FILTER.PERSONAL && notice.scope !== NOTICE_SCOPE.PERSONAL) return false;
    if (filter === NOTICE_FILTER.GENERAL && notice.scope !== NOTICE_SCOPE.GENERAL) return false;
    if (!q) return true;
    return [notice.title, notice.body, notice.label, notice.tag ?? ''].some((value) => value.toLowerCase().includes(q));
  });
}

/** 상세 화면의 이전글(더 오래된 글)·다음글(더 최근 글)을 찾습니다. 목록은 최신순이어야 합니다. */
export function findNeighbors(sortedNotices, noticeId) {
  const index = sortedNotices.findIndex((notice) => notice.notice_id === noticeId);
  if (index === -1) return { previous: null, next: null };
  return { next: sortedNotices[index - 1] ?? null, previous: sortedNotices[index + 1] ?? null };
}

const pad = (value) => String(value).padStart(2, '0');

/** 목록용 날짜 (2026-06-18) */
export function formatNoticeDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 상세용 날짜·시각 (2026-06-18 10:45) */
export function formatNoticeDateTime(value) {
  const day = formatNoticeDate(value);
  if (!day) return '';
  const date = new Date(value);
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatFileSize(bytes) {
  if (bytes == null || Number.isNaN(Number(bytes))) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** localStorage에 저장된 ID 목록을 Set으로 읽습니다. 저장소를 쓸 수 없으면 빈 Set입니다. */
export function loadIdSet(key, storage = globalThis.localStorage) {
  try {
    const parsed = JSON.parse(storage?.getItem(key) ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

export function saveIdSet(key, ids, storage = globalThis.localStorage) {
  try {
    storage?.setItem(key, JSON.stringify([...ids]));
  } catch {
    // 저장 공간이 없거나 사생활 보호 모드이면 화면 상태만 유지합니다.
  }
}

/** Set에 ID가 있으면 빼고, 없으면 넣은 새 Set을 돌려줍니다. */
export function toggleId(ids, id) {
  const next = new Set(ids);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

// DB에 공지가 아직 없을 때 화면 확인용으로 보여주는 예시 공지입니다. 실제 학사 공지가 아닙니다.
export const DEMO_NOTICES = [
  {
    notice_id: 'demo-5',
    title: '[긴급] 전자출결 앱 일시적 서버 장애 및 이의신청 안내',
    label: '시스템',
    scope: NOTICE_SCOPE.GENERAL,
    author_display_name: '학사운영팀',
    created_at: '2026-06-18T10:45:00+09:00',
    alert: {
      title: '서버 순차 복구 완료 (출결 미인식 건 이의신청 필수)',
      body: '금일 09:00 ~ 10:30 사이 비콘 및 QR 인증이 실패하여 \'결석\' 처리된 학생은 하단 안내에 따라 즉시 출결 이의신청을 접수해 주시기 바랍니다.',
    },
    body: [
      '학우 여러분 안녕하십니까, 학사운영팀입니다.',
      '오늘 오전 스마트 전자출결 서버에 접속이 몰리면서 출석 인증이 지연되는 현상이 발생하였습니다.',
      '■ 장애 개요\n- 발생 일시: 2026.06.18(목) 09:02 ~ 10:28\n- 현상: 비콘 인식 후 출석 버튼을 눌러도 응답이 없거나 결석으로 표시됨',
      '■ 조치 방법\n출결조회/시간표 화면에서 해당 강의의 주차별 상세 내역을 확인한 뒤, 결석으로 표시된 경우 Q&A 메뉴의 문의하기로 이의신청을 접수해 주세요.',
      '이용에 불편을 드려 죄송합니다.',
    ].join('\n\n'),
    attachments: [],
  },
  {
    notice_id: 'demo-4',
    title: '[중요] 2026학년도 2학기 출결 정정 신청 기간 안내',
    label: '학사',
    scope: NOTICE_SCOPE.GENERAL,
    author_display_name: '학사운영팀',
    created_at: '2026-06-17T09:00:00+09:00',
    body: '출결 정정 신청은 해당 수업일로부터 7일 이내에 접수해야 합니다.\n\n기간이 지난 건은 담당 교수님께 직접 문의해 주시기 바랍니다.',
    attachments: [],
  },
  {
    notice_id: 'demo-3',
    title: '이의신청이 처리 되었습니다.',
    label: '이의신청',
    scope: NOTICE_SCOPE.PERSONAL,
    author_display_name: '학사운영팀',
    created_at: '2026-06-16T14:20:00+09:00',
    body: '제출하신 출결 이의신청이 승인되어 출석으로 변경되었습니다.\n\n변경 내역은 출결조회/시간표 화면에서 확인할 수 있습니다.',
    attachments: [],
  },
  {
    notice_id: 'demo-2',
    title: '스마트폰 기기 변경 시 재등록 방법 안내',
    label: '시스템',
    scope: NOTICE_SCOPE.GENERAL,
    author_display_name: '학사운영팀',
    created_at: '2026-06-12T11:00:00+09:00',
    body: '휴대폰을 바꾼 경우 환경설정 > 폰 변경 신청에서 기기 변경을 신청한 뒤, 새 기기로 다시 로그인해 주세요.',
    attachments: [],
  },
  {
    notice_id: 'demo-1',
    title: '출결 이의신청 접수가 완료되었습니다.',
    label: '이의신청',
    scope: NOTICE_SCOPE.PERSONAL,
    author_display_name: '학사운영팀',
    created_at: '2026-06-10T16:05:00+09:00',
    body: '이의신청이 정상적으로 접수되었습니다. 처리 결과는 공지사항의 개인별 안내로 알려 드립니다.',
    attachments: [],
  },
].map(toNotice);
