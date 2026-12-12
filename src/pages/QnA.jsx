import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  createPost,
  deletePost,
  getPosts,
  uploadPostAttachments,
} from '../api/apiClient.js';
import { useAuth } from '../auth/useAuth.js';
import { InquiryCompleteView, InquiryFormView } from '../components/qna/InquiryFormView.jsx';
import { MyInquiriesView } from '../components/qna/MyInquiriesView.jsx';
import {
  FullListView,
  PostAccordionItem,
  SearchAndFilterBar,
} from '../components/qna/PostListView.jsx';
import {
  DEFAULT_FAQ_POSTS,
  formatReceiptNo,
  normalizePost,
} from '../components/qna/qnaUtils.js';
import { POST_TYPE } from '../domain/post.js';

function SectionHeader({ emoji, title, onViewAll }) {
  return (
    <div className="px-0.5 py-2.5 flex items-center justify-between">
      <h2 className="text-[17px] font-semibold text-black leading-5 flex items-center gap-1.5">
        <span aria-hidden="true">{emoji}</span>
        <span>{title}</span>
      </h2>
      <button
        type="button"
        onClick={onViewAll}
        className="text-[13px] font-semibold text-[#004FDF] hover:opacity-80 transition shrink-0"
      >
        전체 보기 &gt;
      </button>
    </div>
  );
}

export default function QnA() {
  const { session, handleApiError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const inquiryDraft = location.state?.inquiryDraft;
  const returnTo = location.state?.returnTo;
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') ?? 'main';

  const accessToken = session?.accessToken ?? null;

  const categoryMapRef = useRef(new Map());
  const [serverPosts, setServerPosts] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [myLoading, setMyLoading] = useState(false);
  const [myError, setMyError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);

  const navigateView = useCallback(
    (nextView) => {
      setIsMenuOpen(false);
      setSubmitError('');
      if (nextView === 'mine') setMyLoading(true);
      if (nextView === 'main') {
        setSearchParams({});
      } else {
        setSearchParams({ view: nextView });
      }
    },
    [setSearchParams],
  );

  const mapRows = useCallback((rows) => {
    return rows.map((row) => {
      const id = String(row.post_id ?? row.postId);
      return normalizePost(row, categoryMapRef.current.get(id));
    });
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    getPosts(accessToken, { type: POST_TYPE.QUESTION })
      .then((rows) => {
        if (!active) return;
        setServerPosts(Array.isArray(rows) ? mapRows(rows) : []);
        setLoadError('');
      })
      .catch((error) => {
        if (!active) return;
        if (error?.status === 401) {
          handleApiError(error);
          return;
        }
        setLoadError(error?.message || '게시글을 불러오지 못했습니다.');
      });
    return () => {
      active = false;
    };
  }, [accessToken, handleApiError, mapRows]);

  useEffect(() => {
    if (view !== 'mine' || !accessToken) return;
    let active = true;
    getPosts(accessToken, { type: POST_TYPE.QUESTION, mine: true })
      .then((rows) => {
        if (!active) return;
        setMyPosts(Array.isArray(rows) ? mapRows(rows) : []);
        setMyError('');
      })
      .catch((error) => {
        if (!active) return;
        if (error?.status === 401) {
          handleApiError(error);
          return;
        }
        setMyError(error?.message || '내 문의 내역을 불러오지 못했습니다.');
      })
      .finally(() => {
        if (active) setMyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [view, accessToken, handleApiError, mapRows]);

  const allQnaPosts = useMemo(() => {
    const hasDbFaq = serverPosts.some((p) => p.is_faq);
    return hasDbFaq ? serverPosts : [...serverPosts, ...DEFAULT_FAQ_POSTS];
  }, [serverPosts]);

  const allFaqPosts = useMemo(() => {
    return allQnaPosts.filter((p) => p.is_faq);
  }, [allQnaPosts]);

  const filterList = useCallback(
    (list) => {
      const q = searchQuery.trim().toLowerCase();
      return list.filter((post) => {
        if (selectedCategory !== '전체' && post.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          post.title.toLowerCase().includes(q) ||
          post.body.toLowerCase().includes(q) ||
          (post.answer_body ?? '').toLowerCase().includes(q)
        );
      });
    },
    [searchQuery, selectedCategory],
  );

  const filteredFaq = useMemo(() => filterList(allFaqPosts), [allFaqPosts, filterList]);
  const filteredQna = useMemo(() => filterList(allQnaPosts), [allQnaPosts, filterList]);

  const toggleExpand = (postId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  const handleSubmitInquiry = async ({ category, title, body, anonymous, files }) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const created = await createPost(
        accessToken,
        {
          postType: POST_TYPE.QUESTION,
          title,
          body,
          anonymous,
          ...(inquiryDraft?.relatedSessionId ? { relatedSessionId: inquiryDraft.relatedSessionId } : {}),
        },
      );

      // 글 등록은 이미 성공했으므로, 사진 업로드가 실패해도 '접수 실패'로 처리하지 않습니다.
      // (실패로 보여주면 학생이 다시 제출해 같은 글이 중복 등록됨)
      let uploadedAttachments = created.attachments ?? [];
      let uploadWarning = null;
      if (files.length > 0) {
        try {
          uploadedAttachments = await uploadPostAttachments(
            accessToken,
            created.postId,
            files,
          );
        } catch (uploadError) {
          if (uploadError?.status === 401) handleApiError(uploadError);
          uploadWarning = `문의는 접수되었지만 사진 첨부에 실패했습니다. ${uploadError?.message ?? ''}`.trim();
        }
      }

      const postId = String(created.postId);
      categoryMapRef.current.set(postId, category);

      const normalized = normalizePost(
        { ...created, attachments: uploadedAttachments },
        category,
      );

      setServerPosts((prev) => [normalized, ...prev.filter((p) => p.post_id !== postId)]);
      setMyPosts((prev) => [normalized, ...prev.filter((p) => p.post_id !== postId)]);
      setLastReceipt({
        receiptNo: formatReceiptNo(postId, created.createdAt),
        relatedSessionId: created.relatedSessionId ?? null,
        category,
        title: created.title ?? title,
        createdAt: created.createdAt ?? new Date().toISOString(),
        uploadWarning,
      });
      navigateView('complete');
    } catch (error) {
      if (error?.status === 401) {
        handleApiError(error);
        return;
      }
      setSubmitError(error?.message || '문의를 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteInquiry = async (postId) => {
    if (!window.confirm('이 문의를 삭제할까요? 삭제한 문의는 다시 볼 수 없습니다.')) return;
    try {
      await deletePost(accessToken, postId);
      setMyPosts((prev) => prev.filter((p) => p.post_id !== postId));
      setServerPosts((prev) => prev.filter((p) => p.post_id !== postId));
    } catch (error) {
      if (error?.status === 401) {
        handleApiError(error);
        return;
      }
      setMyError(error?.message || '문의 삭제에 실패했습니다.');
    }
  };

  if (view === 'faq' || view === 'qna') {
    const isFaq = view === 'faq';
    return (
      <FullListView
        mode={view}
        posts={isFaq ? filteredFaq : filteredQna}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        expandedIds={expandedIds}
        onToggleExpand={toggleExpand}
        onBack={() => navigateView('main')}
      />
    );
  }

  if (view === 'write') {
    return (
      <InquiryFormView
        key={location.key}
        initialDraft={inquiryDraft}
        onBack={() => {
          if (typeof returnTo === 'string' && returnTo.split('?')[0] === '/timetable') {
            navigate(returnTo);
          } else {
            navigateView('main');
          }
        }}
        onSubmit={handleSubmitInquiry}
        submitting={submitting}
        serverError={submitError}
      />
    );
  }

  if (view === 'complete' && lastReceipt) {
    return (
      <InquiryCompleteView
        receipt={lastReceipt}
        onConfirm={() => navigateView('main')}
        onGoMyInquiries={() => navigateView('mine')}
      />
    );
  }

  if (view === 'mine') {
    return (
      <MyInquiriesView
        posts={myPosts}
        loading={myLoading}
        error={myError}
        onBack={() => navigateView('main')}
        onWriteNew={() => navigateView('write')}
        onDelete={handleDeleteInquiry}
      />
    );
  }

  const visibleFaq = filteredFaq.slice(0, 3);
  const visibleQna = filteredQna.slice(0, 3);

  return (
    <div className="min-h-full bg-[#F3F5F9] flex flex-col relative pb-6">
      <SearchAndFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      {loadError && (
        <div className="mx-4 mt-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 rounded-lg">
          {loadError}
        </div>
      )}

      {/* FAQ 섹션 */}
      <section className="px-4 mt-2">
        <SectionHeader emoji="💡" title="FAQ" onViewAll={() => navigateView('faq')} />

        {visibleFaq.length > 0 ? (
          <div className="space-y-3">
            {visibleFaq.map((post) => {
              const expandKey = `faq:${post.post_id}`;
              return (
                <PostAccordionItem
                  key={expandKey}
                  post={post}
                  isExpanded={expandedIds.has(expandKey)}
                  onToggle={() => toggleExpand(expandKey)}
                  showMeta={false}
                />
              );
            })}
          </div>
        ) : (
          <p className="bg-white rounded-[12px] py-6 text-center text-xs text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            조건에 맞는 FAQ가 없습니다.
          </p>
        )}
      </section>

      {/* Q&A 섹션 */}
      <section className="px-4 mt-4">
        <SectionHeader emoji="💬" title="Q&A" onViewAll={() => navigateView('qna')} />

        {visibleQna.length > 0 ? (
          <div className="space-y-3">
            {visibleQna.map((post) => {
              const expandKey = `qna:${post.post_id}`;
              return (
                <PostAccordionItem
                  key={expandKey}
                  post={post}
                  isExpanded={expandedIds.has(expandKey)}
                  onToggle={() => toggleExpand(expandKey)}
                  showMeta
                />
              );
            })}
          </div>
        ) : (
          <p className="bg-white rounded-[12px] py-6 text-center text-xs text-gray-400 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            조건에 맞는 질문이 없습니다.
          </p>
        )}
      </section>

      {/* 더보기(•••) 원형 버튼 + 드롭업 메뉴 */}
      <div className="px-4 mt-5 flex justify-end relative">
        {isMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setIsMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              role="menu"
              aria-label="Q&A 빠른 메뉴"
              className="absolute bottom-16 right-4 z-30 w-44 bg-white rounded-2xl shadow-lg border border-gray-100 py-1.5 overflow-hidden"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => navigateView('write')}
                className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-[#1C255A] hover:bg-[#F2F7FD] flex items-center gap-2.5 transition"
              >
                <svg
                  className="w-4 h-4 text-[#0055D2] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                <span>Q&amp;A 작성하기</span>
              </button>
              <div className="h-px bg-gray-100 mx-2" />
              <button
                type="button"
                role="menuitem"
                onClick={() => navigateView('mine')}
                className="w-full px-4 py-2.5 text-left text-[13px] font-semibold text-[#1C255A] hover:bg-[#F2F7FD] flex items-center gap-2.5 transition"
              >
                <svg
                  className="w-4 h-4 text-[#0055D2] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6" />
                  <path d="M16 13H8" />
                  <path d="M16 17H8" />
                </svg>
                <span>내 문의내역</span>
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          aria-label="Q&A 메뉴 열기"
          className="relative z-30 w-14 h-14 rounded-full bg-[#3F8CFF] hover:bg-[#2a7af3] active:scale-95 text-white shadow-[0_4px_8px_rgba(0,0,0,0.25)] flex items-center justify-center transition"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </button>
      </div>

      {/* 맨 하단 1:1 문의 안내 카드 */}
      <div className="px-4 mt-4">
        <button
          type="button"
          onClick={() => navigateView('write')}
          className="w-full min-h-[76px] bg-[#E7F1FF] rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center justify-between gap-3.5 text-left hover:bg-[#dcebff] transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-[35px] h-[35px] rounded-full bg-[#D1E6FF] text-[#0051D5] flex items-center justify-center shrink-0">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <p className="text-[13px] font-bold text-[#6A9EF1] leading-[1.45] text-left">
              원하는 답변을 찾지 못하셨나요?
              <br />
              담당자에게 1:1 문의를 남겨보세요.
            </p>
          </div>
          <svg
            className="w-3.5 h-3.5 text-[#757684] -rotate-90 shrink-0"
            viewBox="0 0 12 8"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M1.41 0.59L6 5.17L10.59 0.59L12 2L6 8L0 2L1.41 0.59Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
