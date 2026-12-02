import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

export async function failDatabaseQuery() {
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const database = new SQL.Database();
  try {
    database.exec('SELECT id FROM gtip_missing_measurements');
  } finally {
    database.close();
  }
}
