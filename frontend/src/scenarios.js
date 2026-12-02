import { record, requestServerError } from './history.js';

export const scenarios = [
  { id: 'exception', label: '습도 미리보기', detail: '선택한 측정 항목의 이름을 브라우저에 표시합니다.' },
  { id: 'rejection', label: '저장된 보고서 열기', detail: '보고서를 비동기로 읽어 측정 항목 목록을 표시합니다.' },
  { id: 'server', label: '습도 항목 상세 보기', detail: '서버에서 선택한 측정 항목을 찾아 이름을 표시합니다.' },
  { id: 'database', label: '측정 건수 조회', detail: 'PostgreSQL에서 측정 건수를 집계합니다.' }
];

const measurements = [{ id: 'temperature', label: '온도' }];

export function trigger(id) {
  if (id === 'exception') {
    record('습도 미리보기 요청');
    requestAnimationFrame(() => {
      const selected = measurements.find(item => item.id === 'humidity');
      record(selected.label);
    });
    return;
  }
  if (id === 'rejection') {
    record('저장된 보고서 열기 요청');
    import('./report.json').then(({ default: report }) => {
      record(report.items.map(item => item.label).join(', '));
    });
    return;
  }
  if (id === 'server' || id === 'database') {
    requestServerError(id).then(record).catch(error => record('API 연결 확인 필요 · ' + error.message));
  }
}
