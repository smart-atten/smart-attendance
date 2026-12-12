import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { STUDENT_TYPE, STUDENT_TYPE_LABELS } from '../domain/user.js';

const CONSENT_ITEMS = [
  '전자출결 시스템의 원활한 운영과 지원을 위하여 휴대폰 개인정보를 수집함에 동의합니다.',
  '수집한 개인정보는 오직 전자출결시스템을 위해서만 사용됩니다.',
  '수집 개인정보 : 단말기 정보, 앱 버전 정보',
];

const inputClass =
  'w-full h-9 px-3 text-[15px] text-gray-900 bg-white border border-gray-300 rounded-md focus:outline-none focus:border-[#0b338f]';

// 학생 등록(로그인) 화면: 학생 구분 + ID(학번) + Password 입력 후 '학생인증'으로 로그인
// 한 번 인증하면 토큰 만료 전까지 자동 로그인 상태가 유지됩니다.
export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status, login } = useAuth();
  const [studentType, setStudentType] = useState('');
  const [studentNo, setStudentNo] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from ?? '/';

  if (status === 'authenticated') return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!studentType) return setErrorMsg('학생 구분을 선택해 주세요.');
    if (!studentNo.trim() || !password) return setErrorMsg('ID와 Password를 모두 입력해 주세요.');

    setSubmitting(true);
    setErrorMsg('');
    try {
      await login(studentNo.trim(), password, studentType);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setErrorMsg(
        error.status === 401
          ? '학생 구분, ID 또는 Password가 올바르지 않습니다.'
          : error.message || '학생인증에 실패했습니다.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="bg-[#0b338f] text-white h-14 flex items-center justify-center shadow-md">
        <h1 className="text-base font-bold tracking-tight">학생 등록</h1>
      </header>

      <div className="px-6 pt-9 pb-10">
        {/* 로고 (이미지 파일을 받으면 교체) */}
        <div className="text-center text-[#0b4ea2] select-none" aria-label="백석대학교 BAEKSEOK UNIVERSITY">
          <p className="text-[34px] font-black tracking-tight leading-none">백석대학교</p>
          <p className="text-[13px] font-bold tracking-wide mt-1.5">BAEKSEOK UNIVERSITY</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6">
          <div className="grid grid-cols-[84px_1fr] items-center gap-x-3 gap-y-2.5">
            <label htmlFor="login-student-type" className="text-right text-[15px] text-gray-900">
              학생 구분
            </label>
            <select
              id="login-student-type"
              value={studentType}
              onChange={(e) => setStudentType(e.target.value)}
              className={`${inputClass} ${studentType ? '' : 'text-gray-500'}`}
            >
              <option value="">학생 구분 선택</option>
              {Object.values(STUDENT_TYPE).map((type) => (
                <option key={type} value={type}>
                  {STUDENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>

            <label htmlFor="login-id" className="text-right text-[15px] text-gray-900">
              ID
            </label>
            <input
              id="login-id"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              value={studentNo}
              onChange={(e) => setStudentNo(e.target.value)}
              className={inputClass}
            />

            <label htmlFor="login-password" className="text-right text-[15px] text-gray-900">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          {/* 개인정보 수집 안내 */}
          <ul className="mt-6 space-y-3 text-[13px] text-gray-900 leading-snug break-keep">
            {CONSENT_ITEMS.map((text) => (
              <li key={text} className="flex gap-2">
                <span className="mt-[3px] w-3 h-3 rounded-full border-[1.5px] border-gray-900 shrink-0" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>

          {/* '동의'는 안내 문구에 대한 표시이며 체크박스가 아닙니다 */}
          <p className="mt-3 flex items-center justify-end gap-1.5 text-[14px] text-gray-900">
            <span className="w-5 h-5 rounded bg-gray-600 text-white flex items-center justify-center" aria-hidden="true">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
            동의
          </p>

          {errorMsg && (
            <p role="alert" className="mt-5 text-center text-[13px] font-medium text-red-600">
              {errorMsg}
            </p>
          )}

          <div className="mt-6 text-center">
            <button
              type="submit"
              disabled={submitting}
              className="text-[17px] text-[#0b4ea2] font-medium px-4 py-2 active:opacity-60 disabled:text-gray-400"
            >
              {submitting ? '인증 중...' : '학생인증'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
