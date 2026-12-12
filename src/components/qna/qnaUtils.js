import { POST_TYPE } from '../../domain/post.js';

export const CATEGORIES = ['전체', '출결 확인', '이의신청', '비콘 / 기기'];

export const INQUIRY_TYPES = ['출결 확인', '이의신청', '비콘 / 기기', '기타 문의'];

export const DEFAULT_FAQ_POSTS = [
  {
    post_id: 'faq-1',
    post_type: POST_TYPE.QUESTION,
    category: '출결 확인',
    title: '지난 학기 출결 내역은 어디서 확인하나요?',
    body: '지난 학기 과목별 출석·지각·결석 기록을 다시 확인하고 싶습니다.',
    author_display_name: '학사지원팀',
    is_anonymous: false,
    is_faq: true,
    answer_body:
      '상단 메뉴(☰) > 출결조회/시간표 화면에서 학년도·학기를 이전 학기로 변경하시면 지난 학기 수강 과목별 출결 내역을 조회하실 수 있습니다.',
    answered_at: '2026-10-15T09:30:00+09:00',
    created_at: '2026-10-15T09:00:00+09:00',
    attachments: [],
  },
  {
    post_id: 'faq-2',
    post_type: POST_TYPE.QUESTION,
    category: '이의신청',
    title: '이의신청 처리 결과는 어디서 확인하나요?',
    body: '출결 이의신청을 제출한 뒤 승인 여부를 어디서 확인하는지 궁금합니다.',
    author_display_name: '학사지원팀',
    is_anonymous: false,
    is_faq: true,
    answer_body:
      '출결조회/시간표에서 해당 강좌의 주차별 상세 내역을 누르시거나, 알림 설정이 켜져 있는 경우 처리 완료 시 푸시 알림과 내 문의 내역에서 확인하실 수 있습니다.',
    answered_at: '2026-10-16T14:20:00+09:00',
    created_at: '2026-10-16T11:10:00+09:00',
    attachments: [],
  },
  {
    post_id: 'faq-3',
    post_type: POST_TYPE.QUESTION,
    category: '비콘 / 기기',
    title: '스마트폰을 바꿨는데 기기 등록은 어떻게 하나요?',
    body: '휴대폰 기기를 변경한 뒤 출석 인증이 되지 않아 새 기기를 등록하고 싶습니다.',
    author_display_name: '학사지원팀',
    is_anonymous: false,
    is_faq: true,
    answer_body:
      '상단 메뉴(☰) > 환경설정(⚙) 화면에서 기기 변경 신청을 진행하신 후, 새 기기로 다시 로그인하시면 기기 등록이 반영됩니다.',
    answered_at: '2026-10-18T10:00:00+09:00',
    created_at: '2026-10-18T09:20:00+09:00',
    attachments: [],
  },
];

const CATEGORY_KEYWORDS = [
  { category: '비콘 / 기기', pattern: /기기|스마트폰|폰|비콘|블루투스|단말|인증/ },
  { category: '이의신청', pattern: /이의|정정|병결|공결|서류|증빙/ },
  { category: '출결 확인', pattern: /출결|출석|지각|결석|학기|시간/ },
];

export function inferCategory(post) {
  if (post.related_session_id != null || post.relatedSessionId != null) return '이의신청';
  if (post.category) return post.category;
  const text = `${post.title ?? ''} ${post.body ?? ''}`;
  return CATEGORY_KEYWORDS.find((item) => item.pattern.test(text))?.category ?? '출결 확인';
}

export function normalizePost(row, categoryHint) {
  const isAnonymous = Boolean(row.is_anonymous ?? row.anonymous);
  const rawAuthor = row.author_display_name ?? row.authorDisplayName;
  return {
    post_id: String(row.post_id ?? row.postId),
    post_type: row.post_type ?? row.postType ?? POST_TYPE.QUESTION,
    category: categoryHint ?? inferCategory(row),
    title: row.title ?? '',
    body: row.body ?? '',
    author_display_name: isAnonymous ? '익명' : rawAuthor || '학생',
    is_anonymous: isAnonymous,
    is_faq: Boolean(row.is_faq ?? row.faq),
    related_session_id: row.related_session_id ?? row.relatedSessionId ?? null,
    answer_body: row.answer_body ?? row.answerBody ?? null,
    answered_at: row.answered_at ?? row.answeredAt ?? null,
    created_at: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    attachments: (row.attachments ?? []).map((file) => ({
      attachment_id: String(file.attachment_id ?? file.attachmentId),
      original_name: file.original_name ?? file.originalName ?? '첨부파일',
      mime_type: file.mime_type ?? file.mimeType ?? 'image/*',
      download_url: file.download_url ?? file.downloadUrl ?? '',
    })),
  };
}

const pad2 = (n) => String(n).padStart(2, '0');

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatMyInquiryDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}.${pad2(d.getHours())}.${pad2(d.getMinutes())}`;
}

export function formatReceiptNo(postId, iso) {
  const d = iso ? new Date(iso) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  const datePart = `${safeDate.getFullYear()}${pad2(safeDate.getMonth() + 1)}${pad2(safeDate.getDate())}`;
  const digits = String(postId ?? '').replace(/\D/g, '');
  const seqPart = (digits || '1').padStart(5, '0');
  return `#${datePart}-${seqPart}`;
}
