const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function apiRequest(path, { headers, ...options } = {}) {
  let response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...headers },
    })
  } catch {
    throw new Error('서버에 연결하지 못했습니다. 서버 주소와 실행 상태를 확인하세요.')
  }
  if (!response.ok) {
    let message = `요청 실패 (${response.status})`
    try { message = (await response.json()).message || message } catch { /* non-JSON response */ }
    const error = new Error(message)
    error.status = response.status
    throw error
  }
  return response.status === 204 ? null : response.json()
}

export function getDemoTimetable(studentNo, year, term) {
  const query = new URLSearchParams({ year: String(year), term })
  return apiRequest(`/api/dev/students/${encodeURIComponent(studentNo)}/timetable?${query}`)
}

export function getDemoAttendance(studentNo) {
  return apiRequest(`/api/dev/students/${encodeURIComponent(studentNo)}/attendance`)
}

export function getDemoStudent(studentNo) {
  return apiRequest(`/api/dev/students/${encodeURIComponent(studentNo)}`)
}

export function login(studentNo, password, studentType) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentNo, password, studentType }),
  })
}

export function getMyTimetable(accessToken, year, term) {
  const query = new URLSearchParams({ year: String(year), term })
  return apiRequest(`/api/me/timetable?${query}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

function authorized(accessToken, options = {}) {
  return { ...options, headers: { ...options.headers, Authorization: `Bearer ${accessToken}` } }
}

function buildAuthHeaders(accessToken, devStudentNo, extraHeaders = {}) {
  const headers = { ...extraHeaders }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (devStudentNo) headers['X-Dev-Student-No'] = devStudentNo
  return headers
}

export function getCurrentStudent(accessToken) {
  return apiRequest('/api/me', authorized(accessToken))
}

/** 내가 수강한 학기 목록 [{ academicYear, termCode }] (최근 학기부터) */
export function getMyTerms(accessToken) {
  return apiRequest('/api/me/terms', authorized(accessToken))
}

export function getMyAttendance(accessToken, offeringId) {
  const query = offeringId == null ? '' : `?${new URLSearchParams({ offeringId: String(offeringId) })}`
  return apiRequest(`/api/me/attendance${query}`, authorized(accessToken))
}

export function checkIn(accessToken, sessionId) {
  return apiRequest(`/api/attendance/${encodeURIComponent(sessionId)}/check-in`, authorized(accessToken, { method: 'POST' }))
}

/** type: 'MID'(중간체크) | 'EXIT'(퇴실체크) | 'AUTH'(인증출석 요청) */
export function recordAttendanceCheck(accessToken, sessionId, type) {
  return apiRequest(`/api/attendance/${encodeURIComponent(sessionId)}/checks`, authorized(accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type }),
  }))
}

export function getMyAttendanceChecks(accessToken) {
  return apiRequest('/api/me/attendance-checks', authorized(accessToken))
}

export function getPosts(accessToken, filters = {}, { devStudentNo } = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value != null && value !== '') query.set(key, String(value))
  }
  return apiRequest(`/api/posts${query.size ? `?${query}` : ''}`, {
    headers: buildAuthHeaders(accessToken, devStudentNo),
  })
}

export function getPost(accessToken, postId, { devStudentNo } = {}) {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
    headers: buildAuthHeaders(accessToken, devStudentNo),
  })
}

export function createPost(accessToken, post, { devStudentNo } = {}) {
  return apiRequest('/api/posts', {
    method: 'POST',
    headers: buildAuthHeaders(accessToken, devStudentNo, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(post),
  })
}

export function uploadPostAttachments(accessToken, postId, files, { devStudentNo } = {}) {
  const formData = new FormData()
  for (const file of files) {
    formData.append('files', file)
  }
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/attachments`, {
    method: 'POST',
    headers: buildAuthHeaders(accessToken, devStudentNo),
    body: formData,
  })
}

export function deletePost(accessToken, postId, { devStudentNo } = {}) {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(accessToken, devStudentNo),
  })
}

export function getNotifications(accessToken) {
  return apiRequest('/api/notifications', authorized(accessToken))
}

export function updateSettings(accessToken, settings) {
  return apiRequest('/api/me/settings', authorized(accessToken, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings),
  }))
}
