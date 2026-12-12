export const ROLE = /** @type {const} */ ({
  STUDENT: 'STUDENT',
  ADMIN: 'ADMIN',
})

export const STUDENT_TYPE = /** @type {const} */ ({
  UNDERGRAD: 'UNDERGRAD',
  GRADUATE: 'GRADUATE',
})

export const STUDENT_TYPE_LABELS = {
  [STUDENT_TYPE.UNDERGRAD]: '학부',
  [STUDENT_TYPE.GRADUATE]: '대학원',
}

export const ROLE_LABELS = {
  [ROLE.STUDENT]: '학생',
  [ROLE.ADMIN]: '관리자',
}

/** @typedef {typeof ROLE[keyof typeof ROLE]} Role */

/**
 * 로그인 사용자 응답.
 * @typedef {object} User
 * @property {string} user_id
 * @property {string | null} student_no
 * @property {string} display_name
 * @property {Role} role
 * @property {boolean} push_enabled
 */
