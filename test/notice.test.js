import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTICE_FILTER,
  NOTICE_SCOPE,
  filterNotices,
  findNeighbors,
  formatNoticeDate,
  loadIdSet,
  saveIdSet,
  sortNotices,
  splitTitleTag,
  toNotice,
  toggleId,
} from '../src/domain/notice.js';

function memoryStorage() {
  const map = new Map();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)) };
}

test('공지 제목의 [중요]·[긴급] 말머리를 분리한다', () => {
  assert.deepEqual(splitTitleTag('[긴급] 서버 장애 안내'), { tag: '긴급', text: '서버 장애 안내' });
  assert.deepEqual(splitTitleTag('  [중요]출결 정정 기간'), { tag: '중요', text: '출결 정정 기간' });
  assert.deepEqual(splitTitleTag('일반 공지 [중요]'), { tag: null, text: '일반 공지 [중요]' });
});

test('서버 게시글(camelCase)을 공지 화면 규격으로 바꾼다', () => {
  const notice = toNotice({
    postId: 12, postType: 'NOTICE', title: '[중요] 휴강 안내', body: '본문', authorDisplayName: '학사운영팀',
    createdAt: '2026-06-18T10:45:00+09:00',
    attachments: [{ attachmentId: 3, originalName: '안내.pdf', mimeType: 'application/pdf', downloadUrl: '/api/posts/12/attachments/3' }],
  });
  assert.equal(notice.notice_id, '12');
  assert.equal(notice.tag, '중요');
  assert.equal(notice.title, '휴강 안내');
  assert.equal(notice.scope, NOTICE_SCOPE.GENERAL);
  assert.deepEqual(notice.attachments[0], {
    attachment_id: '3', original_name: '안내.pdf', mime_type: 'application/pdf',
    download_url: '/api/posts/12/attachments/3', size_bytes: null,
  });
});

const notices = sortNotices([
  toNotice({ notice_id: '1', title: '오래된 공지', body: '시간표', created_at: '2026-06-01T09:00:00+09:00' }),
  toNotice({ notice_id: '3', title: '[긴급] 서버 장애', body: '출결', created_at: '2026-06-18T09:00:00+09:00' }),
  toNotice({ notice_id: '2', title: '이의신청 처리', body: '승인', scope: NOTICE_SCOPE.PERSONAL, created_at: '2026-06-10T09:00:00+09:00' }),
]);

test('공지는 최신순으로 정렬한다', () => {
  assert.deepEqual(notices.map((n) => n.notice_id), ['3', '2', '1']);
});

test('분류 탭·즐겨찾기·검색어로 목록을 거른다', () => {
  const ids = (list) => list.map((n) => n.notice_id);
  assert.deepEqual(ids(filterNotices(notices, { filter: NOTICE_FILTER.PERSONAL })), ['2']);
  assert.deepEqual(ids(filterNotices(notices, { filter: NOTICE_FILTER.GENERAL })), ['3', '1']);
  assert.deepEqual(ids(filterNotices(notices, { filter: NOTICE_FILTER.FAVORITE, favorites: new Set(['1']) })), ['1']);
  assert.deepEqual(ids(filterNotices(notices, { query: '  장애 ' })), ['3']);
  assert.deepEqual(ids(filterNotices(notices, { query: '긴급' })), ['3']);
});

test('상세의 이전글은 더 오래된 글, 다음글은 더 최근 글이다', () => {
  const { previous, next } = findNeighbors(notices, '2');
  assert.equal(previous.notice_id, '1');
  assert.equal(next.notice_id, '3');
  assert.deepEqual(findNeighbors(notices, '없음'), { previous: null, next: null });
});

test('즐겨찾기·읽음 ID는 저장소에 저장하고 깨진 값은 무시한다', () => {
  const storage = memoryStorage();
  saveIdSet('k', toggleId(new Set(['a']), 'b'), storage);
  assert.deepEqual([...loadIdSet('k', storage)], ['a', 'b']);
  assert.deepEqual([...toggleId(new Set(['a']), 'a')], []);
  storage.setItem('broken', '{not json');
  assert.equal(loadIdSet('broken', storage).size, 0);
});

test('날짜가 없거나 잘못되면 빈 문자열을 보여준다', () => {
  assert.equal(formatNoticeDate(null), '');
  assert.equal(formatNoticeDate('잘못된 날짜'), '');
  assert.equal(formatNoticeDate('2026-06-18T10:45:00'), '2026-06-18');
});
