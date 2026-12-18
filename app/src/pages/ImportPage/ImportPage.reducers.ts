import type { SlimRow } from './utils';

export type State = {
  csvText: string;
  rowsAll: SlimRow[];
  status: string | null;
  detectedDelimiter: string;
  fileName: string;
  skippedPlayers: string[];
  /** WoW Forever : joueurs que plusieurs personnages pourraient être (SIMS-161). */
  ambiguousPlayers: string[];
};

export const initialState: State = {
  csvText: '',
  rowsAll: [],
  status: null,
  detectedDelimiter: ',',
  fileName: '',
  skippedPlayers: [],
  ambiguousPlayers: [],
};

export type Action =
  | { type: 'SET_CSV_TEXT'; payload: string }
  | { type: 'SET_ROWS_ALL'; payload: SlimRow[] }
  | { type: 'SET_STATUS'; payload: string | null }
  | { type: 'SET_DETECTED_DELIMITER'; payload: string }
  | { type: 'SET_FILE_NAME'; payload: string }
  | { type: 'SET_IMPORT_REPORT'; payload: { skipped: string[]; ambiguous: string[] } }
  /** Remplace une réponse de l'addon dans toutes les lignes qui la portent. */
  | { type: 'REPLACE_RESPONSE'; payload: { from: string; to: string } };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_CSV_TEXT':
      return { ...state, csvText: action.payload };
    case 'SET_ROWS_ALL':
      return { ...state, rowsAll: action.payload };
    case 'SET_STATUS':
      return { ...state, status: action.payload };
    case 'SET_DETECTED_DELIMITER':
      return { ...state, detectedDelimiter: action.payload };
    case 'SET_FILE_NAME':
      return { ...state, fileName: action.payload };
    case 'SET_IMPORT_REPORT':
      return {
        ...state,
        skippedPlayers: action.payload.skipped,
        ambiguousPlayers: action.payload.ambiguous,
      };
    case 'REPLACE_RESPONSE': {
      const { from, to } = action.payload;
      return {
        ...state,
        rowsAll: state.rowsAll.map((row) =>
          row.response === from ? { ...row, response: to } : row,
        ),
      };
    }
    default:
      return state;
  }
}
