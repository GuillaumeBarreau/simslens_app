import type { RoleFilter } from '../RosterPage/rosterView';
import type { ProgressFilter } from './gearProgress';
import type { AnomalyFilter, SimMode, SimState, TrackingView } from './trackingStatus';

/** `progress` et `loots` : suivi de la progression d'équipement (SIMS-161). */
export type SortKey = 'name' | 'spec' | 'ilvl' | 'keys' | 'score' | 'report' | 'progress' | 'loots';

export type State = {
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  inputValue: string;
  inputError: string | null;
  view: TrackingView;
  stateFilter: SimState | null;
  todoOnly: boolean;
  search: string;
  anomalyFilter: AnomalyFilter;
  showGear: boolean;
  /** Filtres de la progression d'équipement (SIMS-161), comme ceux du roster. */
  classFilter: string;
  roleFilter: RoleFilter;
  progressFilter: ProgressFilter;
  /** Objet de wishlist suivi : seuls les personnages qui le veulent restent. */
  itemFilter: number | null;
};

export const initialState: State = {
  sortKey: 'ilvl',
  sortDir: 'desc',
  inputValue: '',
  inputError: null,
  view: 'overview',
  stateFilter: null,
  todoOnly: false,
  search: '',
  anomalyFilter: 'all',
  showGear: false,
  classFilter: 'all',
  roleFilter: 'all',
  progressFilter: 'all',
  itemFilter: null,
};

export const initState = (view: TrackingView): State => ({ ...initialState, view });

export type Action =
  | { type: 'SORT_BY'; payload: SortKey }
  | { type: 'SET_INPUT_VALUE'; payload: string }
  | { type: 'SET_INPUT_ERROR'; payload: string | null }
  | { type: 'SET_VIEW'; payload: TrackingView }
  | { type: 'TOGGLE_STATE_FILTER'; payload: { mode: SimMode; state: SimState } }
  | { type: 'CLEAR_STATE_FILTER' }
  | { type: 'SET_TODO_ONLY'; payload: boolean }
  | { type: 'SET_SEARCH'; payload: string }
  | { type: 'SET_ANOMALY_FILTER'; payload: AnomalyFilter }
  | { type: 'SET_CLASS_FILTER'; payload: string }
  | { type: 'SET_ROLE_FILTER'; payload: RoleFilter }
  | { type: 'SET_PROGRESS_FILTER'; payload: ProgressFilter }
  /** Choisir l'objet déjà suivi le retire. */
  | { type: 'TOGGLE_ITEM_FILTER'; payload: number | null }
  | { type: 'RESET_FILTERS' }
  | { type: 'SET_SHOW_GEAR'; payload: boolean };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SORT_BY':
      if (state.sortKey === action.payload) {
        return { ...state, sortDir: state.sortDir === 'asc' ? 'desc' : 'asc' };
      }
      return { ...state, sortKey: action.payload, sortDir: 'desc' };
    case 'SET_INPUT_VALUE':
      return { ...state, inputValue: action.payload };
    case 'SET_INPUT_ERROR':
      return { ...state, inputError: action.payload };
    case 'SET_VIEW':
      return { ...state, view: action.payload, stateFilter: null };
    case 'TOGGLE_STATE_FILTER': {
      const { mode, state: simState } = action.payload;
      const isActive = state.view === mode && state.stateFilter === simState;
      return { ...state, view: mode, stateFilter: isActive ? null : simState };
    }
    case 'CLEAR_STATE_FILTER':
      return { ...state, stateFilter: null };
    case 'SET_TODO_ONLY':
      return { ...state, todoOnly: action.payload };
    case 'SET_SEARCH':
      return { ...state, search: action.payload };
    case 'SET_ANOMALY_FILTER':
      return { ...state, anomalyFilter: action.payload };
    case 'SET_CLASS_FILTER':
      return { ...state, classFilter: action.payload };
    case 'SET_ROLE_FILTER':
      return { ...state, roleFilter: action.payload };
    case 'SET_PROGRESS_FILTER':
      return { ...state, progressFilter: action.payload };
    case 'TOGGLE_ITEM_FILTER':
      return {
        ...state,
        itemFilter: state.itemFilter === action.payload ? null : action.payload,
      };
    case 'RESET_FILTERS':
      return {
        ...state,
        stateFilter: null,
        todoOnly: false,
        search: '',
        anomalyFilter: 'all',
        classFilter: 'all',
        roleFilter: 'all',
        progressFilter: 'all',
        itemFilter: null,
      };
    case 'SET_SHOW_GEAR':
      return { ...state, showGear: action.payload };
    default:
      return state;
  }
}
