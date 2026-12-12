import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatFileSize, formatNoticeDate, formatNoticeDateTime } from '../../domain/notice.js';
import SubPageHeader, { StarIcon } from '../settings/SubPageHeader.jsx';
import { NoticeTitle } from './NoticeList.jsx';

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '';

function ShareButton({ notice }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: notice.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 사용자가 공유 창을 닫은 경우 등은 무시합니다.
    }
  };
  return (
    <button type="button" onClick={share} aria-label="공유" className="p-1.5 text-white/90 hover:text-white relative">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="18" cy="5" r="2.5" />
        <circle cx="6" cy="12" r="2.5" />
        <circle cx="18" cy="19" r="2.5" />
        <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
      </svg>
      {copied && (
        <span className="absolute right-0 top-8 whitespace-nowrap rounded bg-black/80 px-2 py-1 text-[11px]" role="status">
          링크를 복사했습니다
        </span>
      )}
    </button>
  );
}

function AttachmentItem({ file }) {
  const isPdf = file.mime_type === 'application/pdf' || /\.pdf$/i.test(file.original_name);
  const href = file.download_url ? `${file.download_url.startsWith('http') ? '' : baseUrl}${file.download_url}` : null;
  return (
    <li className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
      <span className={`w-9 h-9 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${isPdf ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#0B42A4]'}`}>
        {isPdf ? 'PDF' : 'FILE'}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] text-gray-800 truncate">{file.original_name}</p>
        {file.size_bytes != null && <p className="text-[11px] text-gray-400">{formatFileSize(file.size_bytes)}</p>}
      </div>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" download={file.original_name} aria-label={`${file.original_name} 내려받기`} className="p-2 rounded border border-gray-200 bg-white text-[#0B42A4]">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
        </a>
      ) : (
        <span className="text-[11px] text-gray-400">다운로드 불가</span>
      )}
    </li>
  );
}

function NeighborLink({ label, arrow, notice, onOpen }) {
  return (
    <button
      type="button"
      disabled={!notice}
      onClick={() => notice && onOpen(notice.notice_id)}
      className="w-full flex items-center gap-2 px-4 py-3 border-b border-gray-200 text-left disabled:cursor-default"
    >
      <span className="text-[12px] text-gray-500 shrink-0 w-14">{label} {arrow}</span>
      {notice ? (
        <>
          <NoticeTitle notice={notice} className="flex-1 min-w-0 truncate text-[12px] text-gray-800" />
          <span className="text-[11px] text-gray-400 font-mono shrink-0">{formatNoticeDate(notice.created_at).slice(5)}</span>
        </>
      ) : (
        <span className="flex-1 text-[12px] text-gray-400">{label}이 없습니다.</span>
      )}
    </button>
  );
}

export default function NoticeDetail({ state, notice, neighbors, isFavorite, onToggleFavorite, onOpen, onBack }) {
  const header = (
    <SubPageHeader title="공지사항" onBack={onBack} right={notice && <ShareButton notice={notice} />} />
  );

  if (state === 'loading') {
    return (
      <>
        {header}
        <p className="p-6 text-center text-sm text-gray-500" role="status">공지사항을 불러오는 중입니다.</p>
      </>
    );
  }
  if (!notice) {
    return (
      <>
        {header}
        <div className="p-10 text-center">
          <p className="text-sm text-gray-600">공지사항을 찾을 수 없습니다.</p>
          <button type="button" onClick={onBack} className="mt-4 rounded bg-[#0B338F] px-4 py-2 text-sm text-white">목록으로</button>
        </div>
      </>
    );
  }

  const isServerNotice = /^\d+$/.test(notice.notice_id);

  return (
    <div className="flex flex-col min-h-full bg-white">
      {header}

      <article className="flex-1">
        <header className="px-5 pt-5 pb-3 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0B42A4]">{notice.label}</span>
            {isServerNotice && <span className="text-[11px] text-gray-400 font-mono">No. {notice.notice_id}</span>}
            <button type="button" onClick={onToggleFavorite} aria-pressed={isFavorite} aria-label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'} className="ml-auto p-1 text-gray-300">
              <StarIcon filled={isFavorite} className="w-5 h-5" />
            </button>
          </div>
          <h2 className="mt-2 text-[17px] leading-snug text-gray-900">
            <NoticeTitle notice={notice} />
          </h2>
          <div className="mt-3 flex items-center gap-2 text-[12px] text-gray-500">
            <span>{notice.author_display_name}</span>
            <span className="h-3 w-px bg-gray-300" aria-hidden="true" />
            <span>{formatNoticeDateTime(notice.created_at)}</span>
            {notice.view_count != null && <span className="ml-auto">조회 {Number(notice.view_count).toLocaleString('ko-KR')}</span>}
          </div>
        </header>

        <div className="px-5 py-4 space-y-4">
          {notice.alert && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 flex gap-2.5" role="note">
              <span className="w-4 h-4 mt-0.5 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0" aria-hidden="true">!</span>
              <div className="text-[12px] text-red-700 leading-relaxed">
                <p className="font-semibold">{notice.alert.title}</p>
                <p className="mt-0.5">{notice.alert.body}</p>
              </div>
            </div>
          )}
          <p className="text-[14px] leading-7 text-gray-800 whitespace-pre-line break-words">{notice.body}</p>
        </div>

        {notice.attachments.length > 0 && (
          <section className="px-5 py-4 border-t border-gray-200">
            <h3 className="text-[12px] font-semibold text-gray-700">첨부파일 ({notice.attachments.length})</h3>
            <ul className="mt-2 space-y-2">
              {notice.attachments.map((file) => (
                <AttachmentItem key={file.attachment_id} file={file} />
              ))}
            </ul>
          </section>
        )}

        <nav className="border-t border-gray-200 mt-2" aria-label="이전글 다음글">
          <NeighborLink label="다음글" arrow="▲" notice={neighbors.next} onOpen={onOpen} />
          <NeighborLink label="이전글" arrow="▼" notice={neighbors.previous} onOpen={onOpen} />
        </nav>
      </article>

      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3 flex gap-2">
        <button type="button" onClick={onBack} className="flex-1 h-11 rounded-lg bg-[#0B338F] text-white text-[14px] font-medium flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          목록으로 돌아가기
        </button>
        <button type="button" onClick={onToggleFavorite} aria-pressed={isFavorite} aria-label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'} className="w-11 h-11 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
          <StarIcon filled={isFavorite} className="w-5 h-5" />
        </button>
        <Link to="/qna?view=write" aria-label="Q&A 문의하기" className="w-11 h-11 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
