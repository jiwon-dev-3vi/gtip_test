import { record } from './history.js';

export const scenarios = [
  { id: 'exception', label: '브라우저 예외', detail: '타이머 안에서 처리되지 않은 예외를 발생시킵니다.' },
  { id: 'rejection', label: 'Promise 거부', detail: '처리되지 않은 비동기 오류를 발생시킵니다.' },
  { id: 'server', label: 'WAS 예외', detail: 'MySQL API 처리 중 예외를 발생시킵니다.' },
  { id: 'database', label: 'MySQL 조회 오류', detail: 'MySQL에 없는 테이블을 조회합니다.' }
];

export async function trigger(id) {
  if (id === 'exception') {
    record('브라우저 예외 발생 요청');
    setTimeout(() => { throw new Error('db-vite: browser exception'); }, 0);
    return;
  }
  if (id === 'rejection') {
    record('Promise 거부 발생 요청');
    void Promise.reject(new Error('db-vite: unhandled rejection'));
    return;
  }
  if (id === 'server' || id === 'database') {
    try {
      const response = await fetch('/api/errors/' + id, { method: 'POST' });
      const data = await response.json();
      const event = data.eventId ? ' · 이벤트 ID ' + data.eventId : '';
      record('HTTP ' + response.status + ' · ' + (data.error || '') + ': ' + data.message + event);
    } catch (error) {
      record('API 연결 확인 필요 · ' + error.message);
    }
    return;
  }
}
