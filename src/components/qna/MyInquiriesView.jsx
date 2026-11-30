import { useMemo, useState } from 'react';
import { SubHeaderBar } from './PostListView.jsx';
import { formatDate, formatMyInquiryDateTime, formatReceiptNo } from './qnaUtils.js';

const STATUS_FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'pending', label: '답변 대기' },
  { key: 'answered', label: '답변 완료' },
];

export function MyInquiriesView({ posts, loading, error, onBack, onWriteNew, onDelete }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const filtered = useMemo(() => {
    return posts.filter((post) => {
      const hasAnswer = Boolean(post.answer_body);
      if (statusFilter === 'pending') return !hasAnswer;
      if (statusFilter === 'answered') return hasAnswer;
      return true;
    });
  }, [posts, statusFilter]);

  const toggleExpand = (postId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  return (
    <div className="min-h-full bg-[#F3F5F9] flex flex-col flex-1">
      <SubHeaderBar title="내 문의 내역" onBack={onBack} />

      <div className="px-4 py-3 grid grid-cols-3 gap-2.5">
        {STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.key;
          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => setStatusFilter(filter.key)}
              className={`h-[30px] rounded-full text-[12px] leading-none flex items-center justify-center transition shadow-sm ${
                active
                  ? 'bg-[#9FB2DD] text-white font-semibold'
                  : 'bg-[#DDDDDD] text-[#484747] font-medium hover:bg-[#d2d2d2]'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div className="px-3 pb-8 space-y-3 flex-1">
        {error && (
          <p role="alert" className="mx-1 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        {loading ? (
          <div className="bg-white rounded-[24px] py-12 text-center text-xs text-gray-400 shadow-sm">
            문의 내역을 불러오는 중입니다...
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((post) => {
            const hasAnswer = Boolean(post.answer_body);
            const isExpanded = expandedIds.has(post.post_id);

            return (
              <div
                key={post.post_id}
                className="bg-white border border-[#F6F8FF] rounded-[24px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(post.post_id)}
                  aria-expanded={isExpanded}
                  className="w-full px-5 py-4 text-left hover:bg-slate-50/60 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full border border-black text-[12px] font-bold leading-none ${
                          hasAnswer
                            ? 'bg-[#B5EBE0] text-[#008772]'
                            : 'bg-[#CEE4FF] text-[#2B75F4]'
                        }`}
                      >
                        {hasAnswer ? '답변 완료' : '답변 대기'}
                      </span>

                      <p className="text-[15px] font-bold text-[#405388] leading-[20px] break-words">
                        {post.title}
                      </p>

                      <p className="text-[11px] font-medium text-[#405388]/75">
                        {formatMyInquiryDateTime(post.created_at)} |{' '}
                        {formatReceiptNo(post.post_id, post.created_at)}
                      </p>
                    </div>

                    <svg
                      className={`w-3.5 h-3.5 text-[#757684] shrink-0 mt-7 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : '-rotate-90'
                      }`}
                      viewBox="0 0 12 8"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M1.41 0.59L6 5.17L10.59 0.59L12 2L6 8L0 2L1.41 0.59Z" />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-4 pt-3 border-t border-gray-100 bg-[#FAFBFD] space-y-3 text-[12px]">
                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span>
                        유형: {post.category} · {post.is_anonymous ? '익명 접수' : '실명 접수'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDelete(post.post_id)}
                        className="text-red-500 hover:underline font-medium"
                      >
                        삭제
                      </button>
                    </div>

                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">{post.body}</p>

                    {post.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {post.attachments.map((file) => (
                          <a
                            key={file.attachment_id}
                            href={file.download_url}
                            target="_blank"
                            rel="noreferrer"
                            className="border border-gray-200 rounded-lg overflow-hidden bg-white p-1 block"
                          >
                            <img
                              src={file.download_url}
                              alt={file.original_name}
                              className="w-20 h-20 object-cover rounded"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    {hasAnswer ? (
                      <div className="bg-[#EEF4FF] rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#0C318F] text-[11px]">
                            <span className="w-4 h-4 rounded-full bg-[#0C318F] text-white text-[10px] inline-flex items-center justify-center">
                              A
                            </span>
                            담당자 답변
                          </span>
                          {post.answered_at && (
                            <span className="text-[10px] text-gray-500">
                              {formatDate(post.answered_at)}
                            </span>
                          )}
                        </div>
                        <p className="text-[#1C255A] leading-relaxed whitespace-pre-line">
                          {post.answer_body}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#2B75F4] bg-[#EEF4FF]/60 rounded-xl px-3 py-2">
                        담당자가 문의를 확인하고 있습니다.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-[24px] py-12 px-6 text-center shadow-sm space-y-3">
            <p className="text-xs text-gray-400">등록된 문의 내역이 없습니다.</p>
            <button
              type="button"
              onClick={onWriteNew}
              className="px-4 py-2 rounded-full bg-[#0D53C5] text-white text-xs font-semibold hover:bg-[#0942a0] transition"
            >
              1:1 문의 작성하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
