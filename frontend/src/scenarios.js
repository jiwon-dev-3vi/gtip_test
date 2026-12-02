import * as Sentry from '@sentry/browser';
import { failDatabaseQuery } from './database.js';
import { record, requestServerError } from './history.js';

export const scenarios = [
  { id: 'exception', label: '브라우저 예외', detail: '타이머 안에서 처리되지 않은 예외를 발생시킵니다.' },
  { id: 'rejection', label: 'Promise 거부', detail: '처리되지 않은 비동기 오류를 발생시킵니다.' },
  { id: 'browser-db', label: 'IndexedDB 저장소 오류', detail: '브라우저 DB에 없는 저장소를 열어 NotFoundError를 발생시킵니다.' },
  { id: 'server', label: '서버 예외', detail: 'API 요청 처리 중 예외를 발생시킵니다.' },
  { id: 'database', label: '서버 SQLite 조회 오류', detail: '메모리 DB에 없는 테이블을 조회합니다.' }
];

export async function trigger(id) {
  if (id === 'exception') {
    record('브라우저 예외 발생 요청');
    setTimeout(() => { throw new Error('fullstack-react-express: browser exception'); }, 0);
    return;
  }
  if (id === 'rejection') {
    record('Promise 거부 발생 요청');
    void Promise.reject(new Error('fullstack-react-express: unhandled rejection'));
    return;
  }
  if (id === 'browser-db') {
    try {
      await failDatabaseQuery();
      record('예상한 DB 오류가 발생하지 않았습니다.');
    } catch (error) {
      const eventId = Sentry.getClient()?.getOptions().dsn
        ? Sentry.captureException(error, { tags: { error_case: 'browser-db' } })
        : null;
      record(error.name + ': ' + error.message + (eventId ? ' · 이벤트 ID ' + eventId : ' · 이벤트 ID 없음'));
    }
    return;
  }
  try {
    record(await requestServerError(id));
  } catch (error) {
    record('API 연결 확인 필요 · ' + error.message);
  }
}
