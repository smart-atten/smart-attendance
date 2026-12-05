// 공지사항 상세·환경설정·더보기의 하위 화면 상단 바 (뒤로 가기 + 제목 + 오른쪽 버튼)
export default function SubPageHeader({ title, onBack, right = null }) {
  return (
    <div className="bg-[#0B42A4] h-10 px-3 flex items-center relative text-white shrink-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="뒤로 가기"
        className="p-1.5 -ml-1 text-white/90 hover:text-white transition"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <span className="absolute left-1/2 -translate-x-1/2 text-[13px] font-semibold tracking-tight">{title}</span>
      <div className="ml-auto flex items-center gap-1">{right}</div>
    </div>
  );
}

export function StarIcon({ filled, className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={filled ? '#F5C518' : 'none'} stroke={filled ? '#F5C518' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
    </svg>
  );
}

export function ChevronRight({ className = 'w-4 h-4 text-gray-400' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/** 켜기/끄기 스위치 */
export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full shrink-0 transition-colors disabled:opacity-50 ${checked ? 'bg-[#0B338F]' : 'bg-gray-300'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}
