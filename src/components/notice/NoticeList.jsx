import { NOTICE_FILTER, NOTICE_FILTERS, formatNoticeDate } from '../../domain/notice.js';
import { StarIcon } from '../settings/SubPageHeader.jsx';

const TAG_STYLE = {
  중요: 'text-[#D32F2F]',
  긴급: 'text-[#0B42A4]',
};

function NoticeTitle({ notice, className = '' }) {
  return (
    <span className={className}>
      {notice.tag && <span className={`font-semibold mr-1 ${TAG_STYLE[notice.tag]}`}>[{notice.tag}]</span>}
      {notice.title}
    </span>
  );
}

function NoticeRow({ notice, isRead, isFavorite, onToggleFavorite, onOpen }) {
  const muted = isRead && !isFavorite;
  return (
    <li className="flex items-stretch border-b border-gray-200 bg-white">
      <button
        type="button"
        onClick={() => onToggleFavorite(notice.notice_id)}
        aria-label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
        aria-pressed={isFavorite}
        className="pl-4 pr-2 flex items-center text-gray-300 hover:text-gray-400"
      >
        <StarIcon filled={isFavorite} />
      </button>
      <button type="button" onClick={() => onOpen(notice.notice_id)} className="flex-1 min-w-0 py-3 pr-4 flex items-center gap-3 text-left">
        <div className="flex-1 min-w-0">
          <NoticeTitle
            notice={notice}
            className={`block truncate text-[13px] ${muted ? 'text-gray-400' : 'text-gray-900 font-medium'}`}
          />
          {!isRead && <span className="sr-only">읽지 않음</span>}
        </div>
        <div className="text-right shrink-0">
          <p className={`text-[12px] font-bold ${muted ? 'text-gray-400' : 'text-gray-800'}`}>{notice.label}</p>
          <p className={`text-[11px] mt-0.5 ${muted ? 'text-gray-400' : 'text-gray-600'}`}>{formatNoticeDate(notice.created_at)}</p>
        </div>
      </button>
    </li>
  );
}

export default function NoticeList({
  state,
  notices,
  usingDemo,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  unreadCount,
  favorites,
  readIds,
  onToggleFavorite,
  onOpen,
  onRefresh,
}) {
  return (
    <div className="flex flex-col min-h-full bg-white">
      {/* 검색 */}
      <div className="px-4 pt-3 pb-2 flex items-center gap-2">
        <label className="flex-1 flex items-center gap-2 h-9 px-3 border border-gray-400 rounded-sm focus-within:border-[#0B42A4]">
          <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="sr-only">공지 검색</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="공지 제목, 키워드 검색"
            className="flex-1 min-w-0 text-[13px] outline-none bg-transparent placeholder:text-gray-400"
          />
        </label>
        <button type="button" onClick={onRefresh} aria-label="새로고침" className="p-2 text-[#0B42A4] hover:bg-blue-50 rounded-full">
          <svg className={`w-5 h-5 ${state === 'loading' ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7" />
          </svg>
        </button>
      </div>

      {/* 분류 탭 */}
      <div className="bg-[#F3F4F8] px-4 py-2 flex gap-2 overflow-x-auto" role="tablist" aria-label="공지 분류">
        {NOTICE_FILTERS.map((item) => {
          const active = filter === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onFilterChange(item)}
              className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition ${
                active ? 'bg-[#AFC6F3] text-[#0B2A6F]' : 'bg-[#1F2A44] text-white hover:bg-[#2b3858]'
              }`}
            >
              {item === NOTICE_FILTER.FAVORITE && <StarIcon filled className="w-3.5 h-3.5" />}
              {item}
              {item === NOTICE_FILTER.ALL && unreadCount > 0 && (
                <span className="min-w-5 h-5 px-1 rounded-full bg-white/70 text-[11px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {usingDemo && state !== 'loading' && (
        <p className="px-4 py-1.5 text-[11px] text-amber-700 bg-amber-50">등록된 공지가 없어 화면 확인용 예시 공지를 표시합니다.</p>
      )}

      {state === 'loading' ? (
        <p className="p-6 text-center text-sm text-gray-500" role="status">공지사항을 불러오는 중입니다.</p>
      ) : notices.length === 0 ? (
        <p className="p-10 text-center text-sm text-gray-500">
          {filter === NOTICE_FILTER.FAVORITE ? '즐겨찾기한 공지가 없습니다.' : query ? '검색 결과가 없습니다.' : '등록된 공지가 없습니다.'}
        </p>
      ) : (
        <ul>
          {notices.map((notice) => (
            <NoticeRow
              key={notice.notice_id}
              notice={notice}
              isRead={readIds.has(notice.notice_id)}
              isFavorite={favorites.has(notice.notice_id)}
              onToggleFavorite={onToggleFavorite}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export { NoticeTitle };
