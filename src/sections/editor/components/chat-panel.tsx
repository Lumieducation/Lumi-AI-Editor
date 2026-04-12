import * as React from 'react';

export type ChatPanelHandle = {
  focusInput: () => void;
  toggleRecording: () => void;
};

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import { alpha } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { sendMessage } from 'src/state/chat/thunks';
import { useSelector, useDispatch } from 'src/state';
import { chatMessageAdded, chatReadAloudToggled } from 'src/state/chat/actions';
import {
  selectChatLoading,
  selectChatMessages,
  selectReadAloudEnabled,
} from 'src/state/chat/selectors';
import {
  selectApiToken,
  selectApiEndpoint,
  selectTranscriptionLanguage,
} from 'src/state/lumi-editor';

import { useSpeech } from '../hooks/use-speech';

// ----------------------------------------------------------------------

function parseMessage(content: string): { text: string; suggestions: string[] } {
  const match = content.match(/\[VORSCHLÄGE:\s*(.+?)\]/s);
  if (!match) return { text: content.trim(), suggestions: [] };
  const suggestions = match[1]
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  const text = content.replace(match[0], '').trim();
  return { text, suggestions };
}

// ----------------------------------------------------------------------

type ChatPanelProps = {
  onStartGuidedCreation: () => void;
};

export const ChatPanel = React.forwardRef<ChatPanelHandle, ChatPanelProps>(function ChatPanel(
  { onStartGuidedCreation },
  ref
) {
  const dispatch = useDispatch();

  const apiToken = useSelector(selectApiToken);
  const apiEndpoint = useSelector(selectApiEndpoint);
  const transcriptionLanguage = useSelector(selectTranscriptionLanguage);
  const chatMessages = useSelector(selectChatMessages);
  const chatLoading = useSelector(selectChatLoading);
  const readAloudEnabled = useSelector(selectReadAloudEnabled);

  const [chatInput, setChatInput] = React.useState('');
  const chatMessagesEndRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const onTranscript = React.useCallback(
    (text: string, audioUrl?: string) => {
      if (!text.trim() || !apiToken.trim()) return;
      dispatch(sendMessage(text, 'user', audioUrl));
    },
    [apiToken, dispatch]
  );

  const onError = React.useCallback(
    (message: string, audioUrl?: string) => {
      if (audioUrl) {
        dispatch(
          chatMessageAdded({
            id: crypto.randomUUID(),
            role: 'user',
            content: '[Sprachaufnahme]',
            createdAt: Date.now(),
            audioUrl,
          })
        );
      }
      dispatch(
        chatMessageAdded({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Fehler: ${message}`,
          createdAt: Date.now(),
        })
      );
    },
    [dispatch]
  );

  const speech = useSpeech({ apiToken, apiEndpoint, transcriptionLanguage, onTranscript, onError });

  React.useImperativeHandle(ref, () => ({
    focusInput: () => inputRef.current?.focus(),
    toggleRecording: () => {
      if (!speech.sttSupported || chatLoading || !apiToken || speech.isTranscribing) return;
      if (speech.isListening) speech.stopListening();
      else speech.startListening();
    },
  }), [speech, chatLoading, apiToken]);

  const lastReadMessageRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!readAloudEnabled) return;
    const last = chatMessages[chatMessages.length - 1];
    if (!last || last.role !== 'assistant') return;
    if (last.id === lastReadMessageRef.current) return;
    lastReadMessageRef.current = last.id;
    const text = last.content.replace(/\[VORSCHLÄGE:.*?\]/s, '').trim();
    speech.speak(text, last.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatMessages, readAloudEnabled]);

  React.useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = () => {
    if (!apiToken.trim() || !chatInput.trim()) return;
    const userInput = chatInput;
    setChatInput('');
    dispatch(sendMessage(userInput, 'user'));
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Iconify icon="solar:robot-bold" width={22} sx={{ color: 'primary.main' }} />
          <Typography variant="h6">KI-Assistent</Typography>
        </Stack>

        {speech.ttsSupported && (
          <Button
            size="medium"
            variant="text"
            color={readAloudEnabled ? 'primary' : 'inherit'}
            onClick={() => dispatch(chatReadAloudToggled())}
            startIcon={
              <Iconify
                icon={readAloudEnabled ? 'solar:volume-loud-bold' : 'solar:volume-cross-bold'}
                width={20}
              />
            }
            aria-pressed={readAloudEnabled}
            sx={{ width: 220, justifyContent: 'flex-start' }}
          >
            {readAloudEnabled ? 'Vorlesen deaktivieren' : 'Alle Antworten vorlesen'}
          </Button>
        )}
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          pt: 2,
          pb: 2,
          px: 6,
          overflow: 'hidden',
        }}
      >
        {/* Messages area */}
        <Box
          sx={{
            flexGrow: 1,
            overflowY: 'auto',
            backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.04),
            borderRadius: 2,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {chatMessages.length === 0 ? (
            <Stack spacing={2} alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
              <Iconify
                icon="solar:robot-bold"
                width={56}
                sx={{ color: 'primary.main', opacity: 0.4 }}
              />
              <Typography color="text.secondary" textAlign="center" variant="body2">
                Bitte mich, dir bei deinem Arbeitsblatt zu helfen!
                <br />
                Ich kann Inhalte hinzufügen, Fragen beantworten und mehr.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={onStartGuidedCreation}
                startIcon={<Iconify icon="solar:robot-bold" width={18} />}
                disabled={!apiToken}
              >
                Geführte Erstellung starten
              </Button>
            </Stack>
          ) : (
            chatMessages.map((msg) => {
              const { text, suggestions } = parseMessage(msg.content);
              const isAssistant = msg.role === 'assistant';
              const isThisMessageSpeaking = speech.speakingId === msg.id;

              return (
                <Box
                  key={msg.id}
                  sx={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                  }}
                >
                  <Paper
                    sx={{
                      p: 1.5,
                      backgroundColor: (theme) =>
                        msg.role === 'user'
                          ? theme.palette.primary.main
                          : theme.palette.background.paper,
                      color: (theme) =>
                        msg.role === 'user'
                          ? theme.palette.primary.contrastText
                          : theme.palette.text.primary,
                      borderRadius: 2,
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                    >
                      {text}
                    </Typography>

                    {msg.audioUrl && (
                      <Box sx={{ mt: 1 }}>
                        <audio controls src={msg.audioUrl} style={{ width: '100%', height: 32 }} />
                      </Box>
                    )}
                  </Paper>

                  {isAssistant && speech.ttsSupported && (
                    <Box sx={{ mt: 0.25 }}>
                      <Tooltip
                        title={isThisMessageSpeaking ? 'Vorlesen stoppen' : 'Vorlesen'}
                        placement="bottom"
                      >
                        <IconButton
                          size="small"
                          onClick={() =>
                            isThisMessageSpeaking
                              ? speech.stopSpeaking()
                              : speech.speak(text, msg.id)
                          }
                          aria-label={isThisMessageSpeaking ? 'Vorlesen stoppen' : 'Vorlesen'}
                          sx={{ opacity: 0.6, '&:hover': { opacity: 1 } }}
                        >
                          <Iconify
                            icon={
                              isThisMessageSpeaking
                                ? 'solar:stop-circle-bold'
                                : 'solar:volume-loud-bold'
                            }
                            width={16}
                          />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )}

                  {suggestions.length > 0 && (
                    <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
                      {suggestions.map((s) => (
                        <Chip
                          key={s}
                          label={s}
                          size="small"
                          variant="outlined"
                          onClick={() => dispatch(sendMessage(s, 'user'))}
                          sx={{ cursor: 'pointer' }}
                        />
                      ))}
                    </Stack>
                  )}
                </Box>
              );
            })
          )}

          {chatLoading && (
            <Box sx={{ alignSelf: 'flex-start' }}>
              <Paper
                sx={{
                  p: 1.5,
                  backgroundColor: (theme) => theme.palette.background.paper,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">
                  Denke nach...
                </Typography>
              </Paper>
            </Box>
          )}

          <div ref={chatMessagesEndRef} />
        </Box>

        {/* Listening / transcribing indicator */}
        {(speech.isListening || speech.isTranscribing) && (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.5, mb: 0.5 }}>
            {speech.isTranscribing ? (
              <CircularProgress size={10} />
            ) : (
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'error.main',
                  animation: 'pulse 1.2s ease-in-out infinite',
                  '@keyframes pulse': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.3 },
                  },
                }}
              />
            )}
            <Typography variant="caption" color="text.secondary">
              {speech.isTranscribing ? 'Transkription läuft…' : 'Sprachaufnahme läuft…'}
            </Typography>
            {speech.isListening && (
              <Box
                sx={{
                  flex: 1,
                  height: 4,
                  borderRadius: 1,
                  bgcolor: 'action.hover',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    height: '100%',
                    borderRadius: 1,
                    bgcolor: speech.audioLevel > 0.05 ? 'error.main' : 'text.disabled',
                    width: `${Math.min(speech.audioLevel * 100, 100)}%`,
                    transition: 'width 0.1s ease, background-color 0.2s',
                  }}
                />
              </Box>
            )}
          </Stack>
        )}

        {/* Input */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{ mt: speech.isListening || speech.isTranscribing ? 0 : 2 }}
        >
          {speech.sttSupported && (
            <Button
              variant="outlined"
              color={speech.isListening ? 'error' : 'inherit'}
              onClick={() =>
                speech.isListening ? speech.stopListening() : speech.startListening()
              }
              disabled={chatLoading || !apiToken || speech.isTranscribing}
              aria-label={speech.isListening ? 'Aufnahme stoppen' : 'Spracheingabe starten'}
              aria-pressed={speech.isListening}
              sx={{ flexShrink: 0, minWidth: 0 }}
            >
              <Iconify
                icon={speech.isListening ? 'solar:microphone-bold' : 'solar:microphone-linear'}
                width={20}
              />
              <Box sx={{ position: 'relative', display: { xs: 'none', md: 'block' }, ml: 1 }}>
                <Box sx={{ visibility: 'hidden' }}>Spracheingabe</Box>
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center' }}>
                  {speech.isListening ? 'Stoppen' : 'Spracheingabe'}
                </Box>
              </Box>
            </Button>
          )}

          <TextField
            fullWidth
            placeholder="Bitte die KI um Hilfe bei deinem Arbeitsblatt..."
            variant="outlined"
            size="small"
            inputRef={inputRef}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={chatLoading || !apiToken}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={handleSend}
            disabled={chatLoading || !apiToken || !chatInput.trim()}
            aria-label="Nachricht senden"
            sx={{ flexShrink: 0, minWidth: 0 }}
          >
            {chatLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <Iconify icon="solar:forward-bold" width={20} />
            )}
            <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, ml: 1 }}>
              Senden
            </Box>
          </Button>
        </Stack>
      </Box>
    </Box>
  );
});
