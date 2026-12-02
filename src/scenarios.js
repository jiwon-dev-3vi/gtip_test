import { record } from './history.js';

export const scenarios = [
  { id: 'exception', label: '브라우저 예외', detail: '타이머 안에서 처리되지 않은 예외를 발생시킵니다.' },
  { id: 'rejection', label: 'Promise 거부', detail: '처리되지 않은 비동기 오류를 발생시킵니다.' }
];

export async function trigger(id) {
  if (id === 'exception') {
    record('브라우저 예외 발생 요청');
    setTimeout(() => { throw new Error('frontend-react: browser exception'); }, 0);
    return;
  }
  if (id === 'rejection') {
    record('Promise 거부 발생 요청');
    void Promise.reject(new Error('frontend-react: unhandled rejection'));
    return;
  }
}
