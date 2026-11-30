import { CATEGORIES, formatDate } from './qnaUtils.js';

export function SubHeaderBar({ title, onBack }) {
  return (
    <div className="bg-[#0B42A4] h-[38px] px-4 flex items-center justify-center relative text-white shrink-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="뒤로 가기"
        className="absolute left-3 p-1.5 text-white/90 hover:text-white transition"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <span className="text-[13px] font-semibold tracking-tight">{title}</span>
    </div>
  );
}

export function PostAccordionItem({ post, isExpanded, onToggle, showMeta }) {
  const hasAnswer = Boolean(post.answer_body);

  return (
    <div className="bg-[#FEFEFE] rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full min-h-[54px] px-4 py-3 flex items-center gap-3.5 text-left hover:bg-slate-50/70 transition"
      >
        <span className="w-[35px] h-[35px] rounded-full bg-[#004DD6] text-white font-bold text-[19px] leading-none flex items-center justify-center shrink-0">
          Q
        </span>

        <p className="flex-1 min-w-0 text-[12px] font-bold text-[#1C255A] leading-[17px] text-left">
          {post.title}
        </p>

        {showMeta && (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
              hasAnswer ? 'bg-blue-50 text-[#004FDF]' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {hasAnswer ? '답변완료' : '답변대기'}
          </span>
        )}

        <svg
          className={`w-3.5 h-3.5 text-[#757684] shrink-0 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
          viewBox="0 0 12 8"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M1.41 0.59L6 5.17L10.59 0.59L12 2L6 8L0 2L1.41 0.59Z" />
        </svg>
      </button>

      {isExpanded && (
        <div className="px-4 pb-3.5 pt-2.5 border-t border-gray-100 bg-[#FAFBFD] space-y-2.5 text-[12px] text-left">
          {showMeta && (
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <span>{post.author_display_name}</span>
              <span>·</span>
              <span>{formatDate(post.created_at)}</span>
            </div>
          )}

          <p className="text-gray-700 leading-relaxed whitespace-pre-line">{post.body}</p>

          {post.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {post.attachments.map((file) => (
                <div
                  key={file.attachment_id}
                  className="border border-gray-200 rounded-lg overflow-hidden bg-white p-1"
                >
                  {file.download_url ? (
                    <img
                      src={file.download_url}
                      alt={file.original_name}
                      className="w-20 h-20 object-cover rounded"
                    />
                  ) : (
                    <span className="text-[11px] text-gray-500 px-2 py-1 block">
                      {file.original_name}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {hasAnswer ? (
            <div className="bg-[#EEF4FF] rounded-lg p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#0C318F] text-[11px]">
                  <span className="w-4 h-4 rounded-full bg-[#0C318F] text-white text-[10px] inline-flex items-center justify-center">
                    A
                  </span>
                  공식 답변
                </span>
                {post.answered_at && (
                  <span className="text-[10px] text-gray-500">{formatDate(post.answered_at)}</span>
                )}
              </div>
              <p className="text-[#1C255A] leading-relaxed whitespace-pre-line">{post.answer_body}</p>
            </div>
          ) : (
            <p className="text-[11px] text-gray-400 bg-gray-100/80 rounded-lg px-3 py-2">
              담당자 확인 중입니다. 답변이 등록되면 이곳에서 확인하실 수 있습니다.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function SearchAndFilterBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
}) {
  return (
    <>
      <div className="bg-[#F2F7FD] px-4 py-2.5 flex items-center gap-2.5">
        <svg
          className="w-5 h-5 text-[#8C909F] shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <div className="flex-1 flex items-center border border-[#6B7280] rounded-[4px] bg-white/80 px-3 py-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="질문 검색"
            aria-label="질문 검색"
            className="w-full bg-transparent text-[12px] leading-[15px] text-[#1C255A] placeholder:text-[#8C909F] focus:outline-none text-left"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="검색어 지우기"
              className="text-xs text-gray-400 hover:text-gray-600 ml-1"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="px-4 py-2.5 flex items-center gap-2 overflow-x-auto">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`h-[30px] px-3.5 rounded-full text-[12px] font-medium leading-none inline-flex items-center justify-center whitespace-nowrap shrink-0 transition shadow-sm ${
                active
                  ? 'bg-[#0C318F] text-white font-semibold border border-[#0C318F]'
                  : 'bg-[#9FB2DD] text-white border border-[#424754]/30 hover:bg-[#8aa2d6]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function FullListView({
  mode,
  posts,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  expandedIds,
  onToggleExpand,
  onBack,
}) {
  const isFaq = mode === 'faq';
  const subTitle = isFaq ? 'FAQ 전체 보기' : 'Q&A 전체 보기';

  return (
    <div className="min-h-full bg-[#F3F5F9] flex flex-col">
      <SubHeaderBar title={subTitle} onBack={onBack} />

      <SearchAndFilterBar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        selectedCategory={selectedCategory}
        onCategoryChange={onCategoryChange}
      />

      <div className="px-4 pt-1 pb-2 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[#1C255A]">
          {isFaq ? '💡 자주 묻는 질문' : '💬 전체 Q&A 목록'}
        </span>
        <span className="text-[12px] font-semibold text-[#004FDF]">총 {posts.length}건</span>
      </div>

      <div className="px-4 pb-8 space-y-3 flex-1">
        {posts.length > 0 ? (
          posts.map((post) => {
            const expandKey = `${mode}:${post.post_id}`;
            return (
              <PostAccordionItem
                key={expandKey}
                post={post}
                isExpanded={expandedIds.has(expandKey)}
                onToggle={() => onToggleExpand(expandKey)}
                showMeta={!isFaq}
              />
            );
          })
        ) : (
          <p className="bg-white rounded-[12px] py-10 text-center text-xs text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            {isFaq ? '조건에 맞는 FAQ가 없습니다.' : '등록된 Q&A 질문이 없습니다.'}
          </p>
        )}
      </div>
    </div>
  );
}
