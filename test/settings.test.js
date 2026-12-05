import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PUSH_PREFERENCES,
  SETTINGS_KEYS,
  clearAppStorage,
  describeDevice,
  loadPushPreferences,
  maskName,
  rssiLevel,
  savePushPreferences,
  validateDeviceChange,
} from '../src/domain/settings.js';

function memoryStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    has: (key) => map.has(key),
  };
}

test('세부 푸시 설정은 저장값을 기본값에 덮어쓰고 잘못된 값은 무시한다', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadPushPreferences(storage), DEFAULT_PUSH_PREFERENCES);
  savePushPreferences({ ...DEFAULT_PUSH_PREFERENCES, generalNotice: true }, storage);
  assert.equal(loadPushPreferences(storage).generalNotice, true);
  storage.setItem(SETTINGS_KEYS.pushPreferences, JSON.stringify({ beacon: 'no', unknown: true }));
  const loaded = loadPushPreferences(storage);
  assert.equal(loaded.beacon, DEFAULT_PUSH_PREFERENCES.beacon);
  assert.equal('unknown' in loaded, false);
});

test('폰 변경 신청은 사유·기타 내용·동의를 검사한다', () => {
  assert.equal(validateDeviceChange({ reason: '', detail: '', agreed: true }), '변경 사유를 선택해 주세요.');
  assert.equal(validateDeviceChange({ reason: 'OTHER', detail: '  ', agreed: true }), '기타 사유를 입력해 주세요.');
  assert.equal(validateDeviceChange({ reason: 'LOST', detail: '', agreed: false }), '기존 기기 인증 해제에 동의해 주세요.');
  assert.equal(validateDeviceChange({ reason: 'REPLACE', detail: '', agreed: true }), null);
});

test('앱 초기화는 smart-attendance.* 값만 지운다', () => {
  const local = memoryStorage({ 'smart-attendance.auth': '1', 'smart-attendance.notice.read': '[]', other: 'keep' });
  const session = memoryStorage({ 'smart-attendance.auth': '1' });
  assert.equal(clearAppStorage([local, session]), 3);
  assert.equal(local.has('other'), true);
  assert.equal(local.length, 1);
  assert.equal(session.length, 0);
});

test('브라우저 정보로 기기를 설명한다', () => {
  const iphone = describeDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1');
  assert.deepEqual(iphone, { os: 'iOS 17.5', browser: 'Safari', kind: '모바일' });
  const galaxy = describeDevice('Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36');
  assert.deepEqual(galaxy, { os: 'Android 14', browser: 'Chrome', kind: '모바일' });
  assert.equal(describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/126.0 Safari/537.36 Edg/126.0').browser, 'Edge');
});

test('이름 가운데 글자를 가린다', () => {
  assert.equal(maskName('유다연'), '유*연');
  assert.equal(maskName('남궁민수'), '남**수');
  assert.equal(maskName('김건'), '김*');
  assert.equal(maskName(''), '');
});

test('신호 세기를 칸 수로 바꾼다', () => {
  assert.equal(rssiLevel(-55).bars, 4);
  assert.equal(rssiLevel(-75).bars, 2);
  assert.equal(rssiLevel(-95).bars, 0);
  assert.equal(rssiLevel(null).label, '신호 없음');
});
