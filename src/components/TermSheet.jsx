import { useEffect, useState } from 'react';
import { getMyTerms } from '../api/apiClient.js';
import { useAuth } from '../auth/useAuth.js';

const termLabel = (year, term) => `${year}년도 ${term}학기`;

/**
 * 출결조회/시간표 상단의 학기 선택 시트(전학년 시간표). 내가 수강한 학기만 최근 학기부터 보여 줍니다.
 * onSelect({ year, term }) / onClose()
 */
export default function TermSheet({ selected, onSelect, onClose }) {
  const { session, handleApiError } = useAuth();
  const [state, setState] = useState({ status: 'loading', terms: [] });

  useEffect(() => {
    let active = true;
    const request = session?.accessToken ? getMyTerms(session.accessToken) : Promise.resolve([]);
    request
      .then((rows) => {
        if (!active) return;
        const terms = (rows ?? []).map((row) => ({ year: Number(row.academicYear), term: String(row.termCode) }));
        setState({ status: 'ready', terms: terms.length ? terms : [selected] });
      })
      .catch((error) => {
        if (!active) return;
        handleApiError(error);
        setState({ status: 'error', terms: [selected] });
      });
    return () => {
      active = false;
    };
  }, [session, selected, handleApiError]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="학기 선택" className="mx-auto w-full space-y-2 md:max-w-[416px]" onClick={(event) => event.stopPropagation()}>
        <ul className="max-h-[min(60dvh,calc(100dvh-7rem))] overflow-y-auto rounded-2xl bg-white/95 divide-y divide-gray-200">
          {state.status === 'loading' && <li className="py-4 text-center text-sm text-gray-500" role="status">학기를 불러오는 중입니다.</li>}
          {state.terms.map(({ year, term }) => {
            const isSelected = year === selected.year && term === selected.term;
            return (
              <li key={`${year}-${term}`}>
                <button
                  type="button"
                  onClick={() => onSelect({ year, term })}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full py-4 text-center text-[19px] text-[#0a6cff] active:bg-gray-100 ${isSelected ? 'font-bold' : ''}`}
                >
                  {termLabel(year, term)}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={onClose} className="w-full rounded-2xl bg-white py-4 text-[19px] font-semibold text-[#0a6cff] active:bg-gray-100">
          취소
        </button>
      </div>
    </div>
  );
}
