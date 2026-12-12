import { useEffect, useState } from 'react';
import { SubHeaderBar } from './PostListView.jsx';
import { formatDateTime, INQUIRY_TYPES } from './qnaUtils.js';

const MAX_BODY_LENGTH = 500;
const MAX_FILES = 4;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function InquiryFormView({ onBack, onSubmit, submitting, serverError, initialDraft }) {
  const [category, setCategory] = useState(initialDraft?.category ?? '');
  const [title, setTitle] = useState(initialDraft?.title ?? '');
  const [body, setBody] = useState(initialDraft?.body ?? '');
  const [anonymous, setAnonymous] = useState(false);
  const [items, setItems] = useState([]);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    return () => {
      for (const item of items) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [items]);

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!picked.length) return;

    const valid = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setFormError('JPG, PNG, WEBP, GIF 이미지 파일만 첨부할 수 있습니다.');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormError('첨부 이미지는 한 장당 최대 5MB까지 가능합니다.');
        continue;
      }
      valid.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    if (valid.length) {
      setFormError('');
      setItems((prev) => {
        const merged = [...prev, ...valid];
        const kept = merged.slice(0, MAX_FILES);
        for (const extra of merged.slice(MAX_FILES)) {
          URL.revokeObjectURL(extra.previewUrl);
        }
        return kept;
      });
    }
  };

  const handleRemoveFile = (index) => {
    setItems((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) {
      setFormError('문의 유형을 선택해 주세요.');
      return;
    }
    if (!title.trim()) {
      setFormError('문의 제목을 입력해 주세요.');
      return;
    }
    if (!body.trim()) {
      setFormError('문의 내용을 입력해 주세요.');
      return;
    }
    if (initialDraft?.relatedSessionId && body.trim() === initialDraft.body.trim()) {
      setFormError('이의신청 사유를 작성해 주세요.');
      return;
    }
    setFormError('');
    await onSubmit({
      category,
      title: title.trim(),
      body: body.trim(),
      anonymous,
      files: items.map((item) => item.file),
    });
  };

  const displayError = formError || serverError;

  return (
    <form onSubmit={handleSubmit} className="min-h-full bg-white flex flex-col flex-1">
      <SubHeaderBar title={initialDraft?.category === '이의신청' ? '이의신청' : '1:1 문의하기'} onBack={onBack} />

      <div className="flex-1 px-5 py-5 space-y-4">
        <div>
          <label htmlFor="inquiry-category" className="block text-[13px] font-bold text-[#111827] mb-1.5">
            문의 유형 *
          </label>
          <div className="relative">
            <select
              id="inquiry-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`w-full h-[46px] appearance-none bg-white border border-[#E1E7EE] rounded-[8px] px-3.5 pr-9 text-[13px] focus:outline-none focus:border-[#0055D2] ${
                category ? 'text-[#111827]' : 'text-[#9CA3AF]'
              }`}
            >
              <option value="">문의 유형을 선택하세요.</option>
              {INQUIRY_TYPES.map((type) => (
                <option key={type} value={type} className="text-[#111827]">
                  {type}
                </option>
              ))}
            </select>
            <svg
              className="w-4 h-4 text-[#9CA3AF] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>

        <div>
          <label htmlFor="inquiry-title" className="block text-[13px] font-bold text-[#111827] mb-1.5">
            제목 *
          </label>
          <input
            id="inquiry-title"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="문의 제목을 입력하세요."
            className="w-full h-[46px] bg-white border border-[#E1E7EE] rounded-[8px] px-3.5 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0055D2]"
          />
        </div>

        <div>
          <label htmlFor="inquiry-body" className="block text-[13px] font-bold text-[#111827] mb-1.5">
            문의 내용 *
          </label>
          <textarea
            id="inquiry-body"
            rows={5}
            maxLength={MAX_BODY_LENGTH}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="언제, 어떤 문제가 발생했는지 자세히 작성해 주세요."
            className="w-full min-h-[122px] bg-white border border-[#E1E7EE] rounded-[8px] p-3 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0055D2] resize-none"
          />
          <p className="mt-1 text-right text-[11.5px] font-medium text-[#9CA3AF]">
            {body.length} / {MAX_BODY_LENGTH}
          </p>
        </div>

        <div>
          <span className="block text-[13px] font-bold text-[#111827] mb-1.5">첨부파일</span>
          <label className="min-h-[106px] border border-dashed border-[#B8D3FC] rounded-[12px] bg-white flex flex-col items-center justify-center p-4 cursor-pointer hover:bg-[#F7FAFF] transition">
            <span className="w-10 h-7 border-2 border-[#0055D2] rounded-[4px] flex items-center justify-center mb-1.5 text-[#0055D2]">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </span>
            <span className="text-[12.5px] font-medium text-[#1F2937]">사진 첨부하기</span>
            <span className="text-[11px] text-[#9CA3AF] mt-0.5">
              JPG, PNG, WEBP, GIF 최대 5MB (최대 4장)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {items.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {items.map((item, idx) => (
                <div key={item.previewUrl} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    aria-label={`${item.file.name} 삭제`}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {displayError && (
          <p role="alert" className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
            {displayError}
          </p>
        )}
      </div>

      <div className="bg-white px-5 py-2.5 flex justify-end border-t border-gray-100">
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="sr-only"
          />
          <span
            className={`w-5 h-5 rounded-[3px] flex items-center justify-center transition ${
              anonymous ? 'bg-[#0055D2]' : 'bg-[#777777]'
            }`}
          >
            {anonymous && (
              <svg
                className="w-3.5 h-3.5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
            )}
          </span>
          <span className="text-[13px] font-bold text-[#111111]">익명</span>
        </label>
      </div>

      <div className="bg-[#F3F5F9] px-7 py-3">
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-[42px] bg-[#0055D2] hover:bg-[#0044aa] disabled:opacity-60 text-white font-semibold text-[15px] rounded-[10px] transition"
        >
          {submitting ? '문의 접수 중...' : '문의 접수하기'}
        </button>
      </div>
    </form>
  );
}

export function InquiryCompleteView({ receipt, onConfirm, onGoMyInquiries }) {
  return (
    <div className="min-h-full bg-white flex flex-col flex-1">
      <SubHeaderBar title={receipt.relatedSessionId ? '이의신청 접수' : '문의 완료'} onBack={onConfirm} />

      <div className="flex-1 px-5 pt-8 pb-6 flex flex-col items-center">
        <div className="w-[78px] h-[78px] rounded-full bg-[#EBF3FE] flex items-center justify-center">
          <svg
            className="w-9 h-9 text-[#0D53C5]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M22 2L11 13" />
            <path d="M22 2L15 22L11 13L2 9L22 2Z" />
          </svg>
        </div>

        <h2 className="text-[20px] font-bold text-[#111827] mt-5 text-center">
          {receipt.relatedSessionId ? '이의신청이 접수되었습니다' : '문의가 접수되었습니다'}
        </h2>
        <p className="text-[13px] text-[#6B7280] leading-[21px] mt-2 text-center">
          {receipt.relatedSessionId ? '현재 답변 대기 중입니다. 답변은 내 문의내역에서 확인할 수 있어요.' : '담당자가 확인 후 빠르게 답변드리겠습니다.'}
        </p>

        <div className="w-full bg-[#F7F9FC] rounded-[18px] p-5 mt-7 space-y-4 text-[13px]">
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium text-[#4B5563] shrink-0">접수번호</span>
            <span className="font-bold text-[#0D53C5]">{receipt.receiptNo}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium text-[#4B5563] shrink-0">문의 유형</span>
            <span className="font-medium text-[#111827]">{receipt.category}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium text-[#4B5563] shrink-0">제목</span>
            <span className="font-medium text-[#111827] text-right truncate max-w-[65%]">
              {receipt.title}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium text-[#4B5563] shrink-0">접수 일시</span>
            <span className="font-medium text-[#111827]">{formatDateTime(receipt.createdAt)}</span>
          </div>
        </div>

        {receipt.uploadWarning && (
          <p role="alert" className="w-full mt-3 bg-amber-50 border border-amber-200 text-amber-800 text-[12px] leading-[18px] px-3 py-2 rounded-lg break-keep">
            {receipt.uploadWarning}
          </p>
        )}

        <div className="w-full mt-auto pt-8 space-y-2.5">
          <button
            type="button"
            onClick={onConfirm}
            className="w-full h-[52px] bg-[#0D53C5] hover:bg-[#0942a0] text-white font-semibold text-[15px] rounded-[12px] shadow-sm transition"
          >
            확인
          </button>
          <button
            type="button"
            onClick={onGoMyInquiries}
            className="w-full h-[52px] bg-white border border-[#0D53C5] hover:bg-[#F7FAFF] text-[#0D53C5] font-semibold text-[15px] rounded-[12px] transition"
          >
            내 문의내역 확인하기
          </button>
        </div>
      </div>
    </div>
  );
}
