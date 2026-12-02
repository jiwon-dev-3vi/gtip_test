import { record, requestServerError } from './history.js';

export const scenarios = [
  { id: 'exception', label: '브라우저 예외', detail: '타이머 안에서 처리되지 않은 예외를 발생시킵니다.' },
  { id: 'rejection', label: 'Promise 거부', detail: '처리되지 않은 비동기 오류를 발생시킵니다.' },
  { id: 'server', label: '서버 예외', detail: 'API 요청 처리 중 예외를 발생시킵니다.' },
  { id: 'database', label: 'PostgreSQL 조회 오류', detail: 'PostgreSQL에 없는 테이블을 조회합니다.' }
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
  try {
    record(await requestServerError(id));
  } catch (error) {
    record('API 연결 확인 필요 · ' + error.message);
  }
}
