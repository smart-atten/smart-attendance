import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPost, getPosts } from '../api/apiClient.js';
import { useAuth } from '../auth/useAuth.js';
import NoticeDetail from '../components/notice/NoticeDetail.jsx';
import NoticeList from '../components/notice/NoticeList.jsx';
import { POST_TYPE } from '../domain/post.js';
import {
  DEMO_NOTICES,
  NOTICE_FILTER,
  STORAGE_KEYS,
  filterNotices,
  findNeighbors,
  loadIdSet,
  saveIdSet,
  sortNotices,
  toNotice,
  toggleId,
} from '../domain/notice.js';

// SCR-007 공지사항 목록 / SCR-008 공지사항 상세 (?id=공지번호)
export default function Notice() {
  const { session, isDevSession, handleApiError } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('id');

  const [result, setResult] = useState({ state: 'loading', notices: [], usingDemo: false, error: '' });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(NOTICE_FILTER.ALL);
  const [favorites, setFavorites] = useState(() => loadIdSet(STORAGE_KEYS.favorites));
  const [readIds, setReadIds] = useState(() => loadIdSet(STORAGE_KEYS.read));
  const [detail, setDetail] = useState(null);

  const accessToken = session?.accessToken ?? null;
  const devStudentNo = isDevSession ? session?.studentNo : undefined;

  // 공지 목록은 로그인 없이도 조회할 수 있습니다. DB에 공지가 없거나 서버에 연결되지 않으면 예시 공지를 보여줍니다.
  useEffect(() => {
    let active = true;
    getPosts(accessToken, { type: POST_TYPE.NOTICE }, { devStudentNo })
      .then((rows) => {
        if (!active) return;
        const notices = Array.isArray(rows) ? rows.map(toNotice) : [];
        if (notices.length > 0) setResult({ state: 'ready', notices: sortNotices(notices), usingDemo: false, error: '' });
        else setResult({ state: 'ready', notices: sortNotices(DEMO_NOTICES), usingDemo: true, error: '' });
      })
      .catch((error) => {
        if (!active) return;
        if (error?.status === 401 && !isDevSession) handleApiError(error);
        setResult({ state: 'ready', notices: sortNotices(DEMO_NOTICES), usingDemo: true, error: error?.message ?? '' });
      });
    return () => {
      active = false;
    };
  }, [accessToken, devStudentNo, isDevSession, handleApiError, attempt]);

  // 상세: 서버 공지면 첨부파일까지 포함된 단건 조회, 예시 공지면 목록 값을 그대로 씁니다.
  useEffect(() => {
    if (!selectedId) return;
    if (result.state === 'loading') {
      setDetail({ state: 'loading', notice: null });
      return;
    }
    let active = true;
    const fromList = result.notices.find((notice) => notice.notice_id === selectedId) ?? null;
    if (result.usingDemo || selectedId.startsWith('demo-')) {
      setDetail({ state: fromList ? 'ready' : 'missing', notice: fromList });
      return;
    }
    setDetail({ state: fromList ? 'ready' : 'loading', notice: fromList });
    getPost(accessToken, selectedId, { devStudentNo })
      .then((row) => active && setDetail({ state: 'ready', notice: toNotice(row) }))
      .catch((error) => {
        if (!active) return;
        if (error?.status === 401 && !isDevSession) handleApiError(error);
        if (!fromList) setDetail({ state: 'missing', notice: null });
      });
    return () => {
      active = false;
    };
  }, [selectedId, result.state, result.notices, result.usingDemo, accessToken, devStudentNo, isDevSession, handleApiError]);

  // 상세를 열면 읽음으로 표시합니다.
  useEffect(() => {
    if (!selectedId) return;
    setReadIds((prev) => {
      if (prev.has(selectedId)) return prev;
      const next = new Set(prev).add(selectedId);
      saveIdSet(STORAGE_KEYS.read, next);
      return next;
    });
  }, [selectedId]);

  const toggleFavorite = useCallback((noticeId) => {
    setFavorites((prev) => {
      const next = toggleId(prev, noticeId);
      saveIdSet(STORAGE_KEYS.favorites, next);
      return next;
    });
  }, []);

  const visible = useMemo(
    () => filterNotices(result.notices, { filter, query, favorites }),
    [result.notices, filter, query, favorites],
  );
  const unreadCount = useMemo(
    () => result.notices.filter((notice) => !readIds.has(notice.notice_id)).length,
    [result.notices, readIds],
  );

  const openNotice = (noticeId) => setSearchParams({ id: noticeId });
  const backToList = () => setSearchParams({});

  if (selectedId) {
    return (
      <NoticeDetail
        state={detail?.state ?? 'loading'}
        notice={detail?.notice ?? null}
        neighbors={findNeighbors(result.notices, selectedId)}
        isFavorite={favorites.has(selectedId)}
        onToggleFavorite={() => toggleFavorite(selectedId)}
        onOpen={openNotice}
        onBack={backToList}
      />
    );
  }

  return (
    <NoticeList
      state={result.state}
      notices={visible}
      usingDemo={result.usingDemo}
      query={query}
      onQueryChange={setQuery}
      filter={filter}
      onFilterChange={setFilter}
      unreadCount={unreadCount}
      favorites={favorites}
      readIds={readIds}
      onToggleFavorite={toggleFavorite}
      onOpen={openNotice}
      onRefresh={() => {
        setResult((prev) => ({ ...prev, state: 'loading' }));
        setAttempt((value) => value + 1);
      }}
    />
  );
}
