import type { Middleware } from '@reduxjs/toolkit';

import { combineReducers } from 'redux';
import { configureStore } from '@reduxjs/toolkit';
import { useDispatch as useReduxDispatch, useSelector as useReduxSelector } from 'react-redux';

import chatReducer from './chat/reducer';
import lumiEditorReducer from './lumi-editor/lumiEditorSlice';

// ----------------------------------------------------------------------

const localStoragePersistenceMiddleware: Middleware = (storeApi) => (next) => (action: any) => {
  const result = next(action);
  const state = storeApi.getState() as any;
  if (
    action.type === 'lumiEditor/providerChanged' ||
    action.type === 'lumiEditor/apiEndpointChanged' ||
    action.type === 'lumiEditor/apiTokenChanged' ||
    action.type === 'lumiEditor/apiModelChanged' ||
    action.type === 'lumiEditor/transcriptionLanguageChanged'
  ) {
    const { apiConfig } = state.lumiEditor;
    if (typeof window !== 'undefined') {
      localStorage.setItem('api_provider', JSON.stringify(apiConfig.provider));
      localStorage.setItem('api_endpoint', JSON.stringify(apiConfig.apiEndpoint));
      localStorage.setItem('api_token', JSON.stringify(apiConfig.apiToken));
      localStorage.setItem('api_model', JSON.stringify(apiConfig.apiModel));
      localStorage.setItem('transcription_language', JSON.stringify(apiConfig.transcriptionLanguage));
    }
  }
  if (action.type === 'CHAT_SYSTEM_PROMPT_CHANGED') {
    if (typeof window !== 'undefined') {
      const prompt = state.chat.customSystemPrompt;
      if (prompt === null) {
        localStorage.removeItem('custom_system_prompt');
      } else {
        localStorage.setItem('custom_system_prompt', JSON.stringify(prompt));
      }
    }
  }
  return result;
};

const rootReducer = combineReducers({
  chat: chatReducer,
  lumiEditor: lumiEditorReducer,
});

const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(localStoragePersistenceMiddleware),
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;

const { dispatch } = store;

export function setupStore(preloadedState?: any) {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(localStoragePersistenceMiddleware),
    preloadedState,
  });
}

export type AppStore = ReturnType<typeof setupStore>;

const useSelector = useReduxSelector;
const useDispatch = () => useReduxDispatch<AppDispatch>();

export { store, dispatch, useSelector, useDispatch };
