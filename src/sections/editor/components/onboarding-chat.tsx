import * as React from 'react';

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

import type { ChatMessage } from '../types';

// ----------------------------------------------------------------------

const STARTER_SUGGESTIONS = [
  'Hilf mir ein Arbeitsblatt zu erstellen',
  'Erstelle ein Quiz für mich',
  'Was kannst du für mich tun?',
];

function parseMessage(content: string): { text: string; suggestions: string[] } {
  const match = content.match(/\[VORSCHLÄGE:\s*(.+?)\]/s);
  if (!match) return { text: content.trim(), suggestions: [] };
  const suggestions = match[1].split('|').map((s) => s.trim()).filter(Boolean);
  const text = content.replace(match[0], '').trim();
  return { text, suggestions };
}

// ----------------------------------------------------------------------

type OnboardingChatProps = {
  apiToken: string;
  chatMessages: ChatMessage[];
  chatInput: string;
  chatLoading: boolean;
  chatMessagesEndRef: React.RefObject<HTMLDivElement | null>;
  readAloudEnabled: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  speakingMessageId: string | null;
  sttSupported: boolean;
  ttsSupported: boolean;
  onSkipToEditor: () => void;
  onChatInputChange: (value: string) => void;
  onSendMessage: () => void;
  onSuggestionClick: (text: string) => void;
  onReadAloudToggle: () => void;
  onMicClick: () => void;
  onSpeakMessage: (text: string, id: string) => void;
  onStopSpeaking: () => void;
};

export function OnboardingChat({
  apiToken,
  chatMessages,
  chatInput,
  chatLoading,
  chatMessagesEndRef,
  readAloudEnabled,
  isListening,
  isSpeaking: _isSpeaking,
  speakingMessageId,
  sttSupported,
  ttsSupported,
  onSkipToEditor,
  onChatInputChange,
  onSendMessage,
  onSuggestionClick,
  onReadAloudToggle,
  onMicClick,
  onSpeakMessage,
  onStopSpeaking,
}: OnboardingChatProps) {
  const hasMessages = chatMessages.length > 0;

  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflowY: 'auto',
        px: 2,
        pb: 4,
      }}
    >
      {/* Inner container — centered, max-width */}
      <Box
        sx={{
          width: '100%',
          maxWidth: 720,
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
        }}
      >
        {/* Top bar: TTS toggle + skip */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', pt: 2, pb: 1, gap: 1 }}>
          {ttsSupported && (
            <Tooltip title={readAloudEnabled ? 'Vorlesen deaktivieren' : 'Antworten vorlesen'} placement="bottom">
              <IconButton
                size="small"
                onClick={onReadAloudToggle}
                color={readAloudEnabled ? 'primary' : 'default'}
                aria-label={readAloudEnabled ? 'Vorlesen deaktivieren' : 'Antworten vorlesen'}
                aria-pressed={readAloudEnabled}
              >
                <Iconify
                  icon={readAloudEnabled ? 'solar:volume-loud-bold' : 'solar:volume-cross-bold'}
                  width={20}
                />
              </IconButton>
            </Tooltip>
          )}
          <Button
            size="small"
            variant="text"
            color="inherit"
            endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={16} />}
            onClick={onSkipToEditor}
            sx={{ color: 'text.secondary', fontSize: '0.8rem' }}
          >
            Zum Editor wechseln
          </Button>
        </Box>

        {/* Welcome heading — only when no messages */}
        {!hasMessages && (
          <Stack alignItems="center" spacing={1.5} sx={{ pt: 6, pb: 5 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: (theme) =>
                  `linear-gradient(135deg, ${theme.palette.primary.main}, #3498DB)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Iconify icon="solar:cup-star-bold" width={28} sx={{ color: '#fff' }} />
            </Box>
            <Typography variant="h4" fontWeight={700} textAlign="center">
              Willkommen bei Lumi
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              textAlign="center"
              sx={{ maxWidth: 480 }}
            >
              Ich helfe dir, interaktive Lernmaterialien schnell zu erstellen.
              <br />
              Womit soll ich beginnen?
            </Typography>
          </Stack>
        )}

        {/* Messages area */}
        {hasMessages && (
          <Box
            sx={{
              flexGrow: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              pt: 2,
              pb: 1,
            }}
          >
            {chatMessages.map((msg) => {
              const { text, suggestions } = parseMessage(msg.content);
              const isAssistant = msg.role === 'assistant';
              const isThisMessageSpeaking = speakingMessageId === msg.id;

              return (
                <Box
                  key={msg.id}
                  sx={{ alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}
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
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {text}
                    </Typography>
                  </Paper>

                  {isAssistant && ttsSupported && (
                    <Box sx={{ mt: 0.25 }}>
                      <Tooltip
                        title={isThisMessageSpeaking ? 'Vorlesen stoppen' : 'Vorlesen'}
                        placement="bottom"
                      >
                        <IconButton
                          size="small"
                          onClick={() =>
                            isThisMessageSpeaking
                              ? onStopSpeaking()
                              : onSpeakMessage(text, msg.id)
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
                          onClick={() => onSuggestionClick(s)}
                          sx={{ cursor: 'pointer' }}
                        />
                      ))}
                    </Stack>
                  )}
                </Box>
              );
            })}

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
        )}

        {/* Loading indicator when no messages yet */}
        {!hasMessages && chatLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', pb: 2 }}>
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

        {/* Listening indicator */}
        {isListening && (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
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
            <Typography variant="caption" color="text.secondary">
              Sprachaufnahme läuft…
            </Typography>
          </Stack>
        )}

        {/* Input area */}
        <Box sx={{ mt: hasMessages ? 2 : 0 }}>
          <Paper
            elevation={2}
            sx={{
              borderRadius: 3,
              overflow: 'hidden',
              border: (theme) => `1px solid ${alpha(theme.palette.divider, 0.6)}`,
            }}
          >
            <TextField
              fullWidth
              multiline
              maxRows={4}
              placeholder="Womit soll ich dir helfen?"
              variant="outlined"
              value={chatInput}
              onChange={(e) => onChatInputChange(e.target.value)}
              disabled={chatLoading || !apiToken}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onSendMessage();
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  border: 'none',
                  '& fieldset': { border: 'none' },
                },
              }}
              slotProps={{
                input: {
                  startAdornment: sttSupported ? (
                    <Tooltip
                      title={isListening ? 'Aufnahme stoppen' : 'Spracheingabe'}
                      placement="top"
                    >
                      <span>
                        <IconButton
                          size="small"
                          onClick={onMicClick}
                          disabled={chatLoading || !apiToken}
                          color={isListening ? 'error' : 'default'}
                          aria-label={isListening ? 'Aufnahme stoppen' : 'Spracheingabe starten'}
                          aria-pressed={isListening}
                          sx={{ mr: 0.5 }}
                        >
                          <Iconify
                            icon={isListening ? 'solar:microphone-bold' : 'solar:microphone-linear'}
                            width={20}
                          />
                        </IconButton>
                      </span>
                    </Tooltip>
                  ) : null,
                  endAdornment: (
                    <IconButton
                      color="primary"
                      onClick={onSendMessage}
                      disabled={chatLoading || !apiToken || !chatInput.trim()}
                      aria-label="Nachricht senden"
                    >
                      {chatLoading ? (
                        <CircularProgress size={20} />
                      ) : (
                        <Iconify icon="solar:forward-bold" />
                      )}
                    </IconButton>
                  ),
                },
              }}
            />
          </Paper>

          {!apiToken && (
            <Typography
              variant="caption"
              color="warning.main"
              sx={{ display: 'block', mt: 0.75, textAlign: 'center' }}
            >
              Bitte gib deinen API-Token in der Kopfzeile ein, um zu beginnen.
            </Typography>
          )}
        </Box>

        {/* Starter suggestion chips — only when no messages */}
        {!hasMessages && (
          <Stack
            direction="row"
            flexWrap="wrap"
            justifyContent="center"
            gap={1}
            sx={{ mt: 2 }}
          >
            {STARTER_SUGGESTIONS.map((suggestion) => (
              <Chip
                key={suggestion}
                label={suggestion}
                variant="outlined"
                onClick={() => onSuggestionClick(suggestion)}
                disabled={!apiToken || chatLoading}
                sx={{ cursor: 'pointer', borderRadius: 2 }}
              />
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
}
