import type { RootState, AppDispatch } from 'src/state';
import type { Content } from 'src/state/lumi-editor/types';

import { PROVIDERS } from 'src/state/lumi-editor/providers';
import { worksheetContentsSet, worksheetTitleChanged } from 'src/state/lumi-editor/lumiEditorSlice';
import {
  selectTitle,
  selectApiToken,
  selectApiModel,
  selectProvider,
  selectApiEndpoint,
  selectOrderedContent,
} from 'src/state/lumi-editor/lumiEditorSelectors';

import { chatMessageAdded } from './actions';
import { buildSystemPrompt } from './prompts';
import { selectCustomSystemPrompt } from './selectors';
import { CHAT_API_PENDING, CHAT_API_SETTLED } from './action-types';

// ----------------------------------------------------------------------

export const ASSISTANT_SENDER_ID = 'assistant';

// ----------------------------------------------------------------------

type WorksheetUpdatePayload = {
  title?: string;
  content?: Array<
    | { type: 'text'; text: string }
    | { type: 'multiple-choice'; question: string; answers: { text: string; correct: boolean }[] }
  >;
};

/** Strips [WORKSHEET_UPDATE: {...}] from raw AI output and attempts to parse
 *  the JSON payload. The block is always removed from the returned text, even
 *  when the JSON is malformed. */
function extractWorksheetBlock(raw: string): {
  displayText: string;
  payload: WorksheetUpdatePayload | null;
} {
  const blockStart = raw.indexOf('[WORKSHEET_UPDATE:');
  if (blockStart === -1) return { displayText: raw, payload: null };

  const jsonStart = raw.indexOf('{', blockStart);
  if (jsonStart === -1) return { displayText: raw, payload: null };

  // Walk forward counting braces to find the matching closing brace
  let depth = 0;
  let jsonEnd = -1;
  for (let i = jsonStart; i < raw.length; i++) {
    if (raw[i] === '{') depth++;
    else if (raw[i] === '}') {
      depth--;
      if (depth === 0) {
        jsonEnd = i;
        break;
      }
    }
  }

  // If braces are unbalanced, strip from marker start to end of string
  if (jsonEnd === -1) {
    return { displayText: raw.slice(0, blockStart).trim(), payload: null };
  }

  // Find the closing ] of the outer marker; if missing, strip to end of string
  const blockEnd = raw.indexOf(']', jsonEnd);
  const displayText =
    blockEnd === -1
      ? raw.slice(0, blockStart).trim()
      : (raw.slice(0, blockStart) + raw.slice(blockEnd + 1)).trim();

  try {
    const payload = JSON.parse(raw.slice(jsonStart, jsonEnd + 1)) as WorksheetUpdatePayload;
    return { displayText, payload };
  } catch {
    console.warn('Failed to parse WORKSHEET_UPDATE JSON:', raw.slice(jsonStart, jsonEnd + 1));
    return { displayText, payload: null };
  }
}

function applyWorksheetUpdate(update: WorksheetUpdatePayload, dispatch: AppDispatch): void {
  if (update.title !== undefined) {
    dispatch(worksheetTitleChanged(update.title));
  }

  if (update.content !== undefined) {
    const newContent: Content[] = update.content.map((item) => {
      const id = crypto.randomUUID();
      if (item.type === 'text') {
        return { id, type: 'text' as const, text: item.text };
      }
      // multiple-choice
      return {
        id,
        type: 'multiple-choice' as const,
        question: item.question,
        answers: item.answers,
      };
    });
    dispatch(worksheetContentsSet(newContent));
  }
}

// ----------------------------------------------------------------------

const MOCK_MODE = import.meta.env.VITE_MOCK_CHAT === 'true';

/** Returns a canned echo response for local development (no API key needed). */
function mockReply(userMessage: string): string {
  return `[Mock] Du hast geschrieben: „${userMessage}"`;
}

// ----------------------------------------------------------------------

export const sendMessage =
  (body: string, senderId: string, audioUrl?: string) =>
  async (dispatch: AppDispatch, getState: () => RootState): Promise<void> => {
    dispatch({ type: CHAT_API_PENDING });
    dispatch(
      chatMessageAdded({
        id: crypto.randomUUID(),
        role: senderId === ASSISTANT_SENDER_ID ? 'assistant' : 'user',
        content: body,
        createdAt: Date.now(),
        audioUrl,
      })
    );

    if (MOCK_MODE) {
      await new Promise((r) => setTimeout(r, 400)); // simulate network delay
      dispatch(
        chatMessageAdded({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: mockReply(body),
          createdAt: Date.now(),
        })
      );
      dispatch({ type: CHAT_API_SETTLED });
      return;
    }

    try {
      const state = getState();
      const { messages } = state.chat;
      const apiToken = selectApiToken(state);
      const apiEndpoint = selectApiEndpoint(state);
      const apiModel = selectApiModel(state);
      const provider = selectProvider(state);
      const title = selectTitle(state);
      const content = selectOrderedContent(state);

      const customSystemPrompt = selectCustomSystemPrompt(state);
      const systemPrompt = customSystemPrompt ?? buildSystemPrompt(title, content);
      const currentStateJson = JSON.stringify({ title, content });

      // Inject the current editor state into the last user message (API only, not stored in state)
      const openAiMessages = messages.map((msg, index) => {
        if (index === messages.length - 1 && msg.role === 'user') {
          return {
            role: msg.role,
            content: `${msg.content}\n\n[Aktueller Stand des Arbeitsblatts: ${currentStateJson}]`,
          };
        }
        return { role: msg.role, content: msg.content };
      });

      const requestBody: Record<string, unknown> = {
        messages: [{ role: 'system', content: systemPrompt }, ...openAiMessages],
      };

      if (PROVIDERS[provider].requiresModel) {
        requestBody.model = apiModel;
      }

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        const technical: string =
          data?.error?.message ?? data?.message ?? `HTTP ${response.status} ${response.statusText}`;

        const friendly: Record<number, string> = {
          401: 'Der API-Schlüssel ist ungültig oder abgelaufen. Bitte überprüfe deine KI-Einstellungen.',
          403: 'Zugriff verweigert. Der API-Schlüssel hat keine Berechtigung für diesen Endpunkt.',
          429: 'Zu viele Anfragen. Dein API-Kontingent ist aufgebraucht oder das Limit wurde erreicht. Bitte warte einen Moment.',
          500: 'Der KI-Dienst hat einen internen Fehler gemeldet. Bitte versuche es später erneut.',
          502: 'Der KI-Dienst ist vorübergehend nicht erreichbar (Bad Gateway).',
          503: 'Der KI-Dienst ist momentan überlastet oder in Wartung. Bitte versuche es später erneut.',
        };

        const userMessage =
          friendly[response.status] ??
          `Unbekannter Fehler vom KI-Dienst (Status ${response.status}).`;

        throw new Error(`${userMessage}\n\nTechnische Details (für den Support):\n${technical}`);
      }

      const rawReply: string = data.choices[0].message.content;

      // Strip worksheet block from chat text and apply update if parseable
      const { displayText: reply, payload } = extractWorksheetBlock(rawReply);
      if (payload) {
        applyWorksheetUpdate(payload, dispatch);
      }

      dispatch(
        chatMessageAdded({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: reply,
          createdAt: Date.now(),
        })
      );
    } catch (error) {
      console.error('Chat API error:', error);
      dispatch(
        chatMessageAdded({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Fehler: ${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
          createdAt: Date.now(),
        })
      );
    } finally {
      dispatch({ type: CHAT_API_SETTLED });
    }
  };
