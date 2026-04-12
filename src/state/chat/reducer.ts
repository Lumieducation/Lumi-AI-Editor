import type * as ActionTypes from 'src/state/action-types';

import {
  CHAT_CLEARED,
  CHAT_H5P_ERROR,
  CHAT_API_PENDING,
  CHAT_API_SETTLED,
  CHAT_MESSAGES_SET,
  CHAT_H5P_GENERATED,
  CHAT_MESSAGE_ADDED,
  CHAT_H5P_GENERATING,
  CHAT_PREVIEW_UPDATED,
  CHAT_READ_ALOUD_TOGGLED,
  CHAT_SYSTEM_PROMPT_CHANGED,
} from './action-types';

import type { ChatMessage, PreviewDocument } from './types';

export interface IChatState {
  messages: ChatMessage[];
  loading: boolean;
  h5pGenerating: boolean;
  h5pTitle: string | null;
  h5pContentJson: string | null;
  h5pError: string | null;
  preview: string;
  previewDoc: PreviewDocument | null;
  customSystemPrompt: string | null;
  readAloudEnabled: boolean;
}

const loadCustomSystemPrompt = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem('custom_system_prompt');
    return stored ? (JSON.parse(stored) as string) : null;
  } catch {
    return null;
  }
};

export const initialState: IChatState = {
  messages: [],
  loading: false,
  h5pGenerating: false,
  h5pTitle: null,
  h5pContentJson: null,
  h5pError: null,
  preview: '',
  previewDoc: null,
  customSystemPrompt: loadCustomSystemPrompt(),
  readAloudEnabled: false,
};

export default function chatReducer(
  state: IChatState = initialState,
  action: ActionTypes.ActionTypes
): IChatState {
  switch (action.type) {
    case CHAT_MESSAGE_ADDED:
      return { ...state, messages: [...state.messages, action.payload] };
    case CHAT_MESSAGES_SET:
      return { ...state, messages: action.payload };
    case CHAT_CLEARED:
      return { ...state, messages: [] };
    case CHAT_API_PENDING:
      return { ...state, loading: true };
    case CHAT_API_SETTLED:
      return { ...state, loading: false };
    case CHAT_H5P_GENERATING:
      return { ...state, h5pGenerating: true, h5pError: null };
    case CHAT_H5P_GENERATED:
      return {
        ...state,
        h5pGenerating: false,
        h5pTitle: action.payload.title,
        h5pContentJson: action.payload.contentJson,
      };
    case CHAT_H5P_ERROR:
      return { ...state, h5pGenerating: false, h5pError: action.payload };
    case CHAT_PREVIEW_UPDATED:
      return { ...state, preview: action.payload.markdown, previewDoc: action.payload.doc };
    case CHAT_SYSTEM_PROMPT_CHANGED:
      return { ...state, customSystemPrompt: action.payload };
    case CHAT_READ_ALOUD_TOGGLED:
      return { ...state, readAloudEnabled: !state.readAloudEnabled };
    default:
      return state;
  }
}
