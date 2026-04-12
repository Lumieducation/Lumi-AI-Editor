import * as React from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Container from '@mui/material/Container';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';

import { useSelector, useDispatch } from 'src/state';
import {
  selectTitle,
  selectApiToken,
  selectOrderedContent,
  createContentHelper,
  worksheetContentsSet,
  worksheetTitleChanged,
  worksheetContentAdded,
  worksheetContentUpdated,
  worksheetContentDeleted,
  worksheetContentDuplicated,
} from 'src/state/lumi-editor';
import { generateText, generateQuestion } from 'src/state/lumi-editor/lumiEditorThunks';

import { ContentItem } from './content-item';
import { WelcomeState } from './welcome-state';
import { MCQContentRenderer } from './mcq-content';
import { TextContentRenderer } from './text-content';
import { ContentSkeleton } from './content-skeleton';
import { CommandMenu } from './command-menu';
import { ContentMenu } from './content-menu';
import { TurnIntoMenu } from './turn-into-menu';
import { ContentOptionsGrid } from './content-options-grid';
import { mcqToText, textToMcq } from '../utils/mcq-parser';
import { useMenus } from '../hooks/use-menus';
import { useFocusState } from '../hooks/use-focus-state';
import { useDragDrop } from '../hooks/use-drag-drop';

import type { Content, ContentType, CommandOption, GeneratingSkeleton } from '../types';

// ----------------------------------------------------------------------

type EditorCanvasProps = {
  onStartGuidedCreation: () => void;
};

export function EditorCanvas({ onStartGuidedCreation }: EditorCanvasProps) {
  const dispatch = useDispatch();
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);
  const apiToken = useSelector(selectApiToken);

  const [generatingSkeletons, setGeneratingSkeletons] = React.useState<GeneratingSkeleton[]>([]);
  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const menus = useMenus();
  const focusState = useFocusState();
  const dragDrop = useDragDrop(content, (newContent) => dispatch(worksheetContentsSet(newContent)));

  const handleGenerateQuestion = async (
    mode: 'create' | 'addBelow' | 'transform',
    targetContentId: string | null
  ) => {
    if (!apiToken.trim()) {
      setSnackbar({ open: true, message: 'Bitte geben Sie einen API-Token ein', severity: 'error' });
      return;
    }
    const skeletonId = `skeleton-${Date.now()}`;
    setGeneratingSkeletons((prev) => [
      ...prev,
      { id: skeletonId, type: 'multiple-choice', mode, targetContentId },
    ]);
    try {
      const result = await dispatch(generateQuestion({ mode, targetContentId })).unwrap();
      if (mode === 'create') {
        dispatch(worksheetContentAdded({ content: result, index: 0 }));
      } else if (mode === 'addBelow' && targetContentId) {
        const targetIndex = content.findIndex((c) => c.id === targetContentId);
        dispatch(worksheetContentAdded({ content: result, index: targetIndex + 1 }));
      } else if (mode === 'transform' && targetContentId) {
        dispatch(
          worksheetContentsSet(
            content.map((item) =>
              item.id === targetContentId ? { ...result, id: targetContentId } : item
            )
          )
        );
      }
      setSnackbar({
        open: true,
        message:
          mode === 'transform' ? 'Inhalt erfolgreich umgewandelt' : 'Frage erfolgreich generiert',
        severity: 'success',
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Fehler beim Generieren der Frage',
        severity: 'error',
      });
    } finally {
      setGeneratingSkeletons((prev) => prev.filter((s) => s.id !== skeletonId));
    }
  };

  const handleGenerateText = async (
    mode: 'create' | 'addBelow' | 'transform',
    targetContentId: string | null
  ) => {
    if (!apiToken.trim()) {
      setSnackbar({ open: true, message: 'Bitte geben Sie einen API-Token ein', severity: 'error' });
      return;
    }
    const skeletonId = `skeleton-${Date.now()}`;
    setGeneratingSkeletons((prev) => [
      ...prev,
      { id: skeletonId, type: 'text', mode, targetContentId },
    ]);
    try {
      const result = await dispatch(generateText({ mode, targetContentId })).unwrap();
      if (mode === 'create') {
        dispatch(worksheetContentAdded({ content: result, index: 0 }));
      } else if (mode === 'addBelow' && targetContentId) {
        const targetIndex = content.findIndex((c) => c.id === targetContentId);
        dispatch(worksheetContentAdded({ content: result, index: targetIndex + 1 }));
      } else if (mode === 'transform' && targetContentId) {
        dispatch(
          worksheetContentsSet(
            content.map((item) =>
              item.id === targetContentId ? { ...result, id: targetContentId } : item
            )
          )
        );
      }
      setSnackbar({
        open: true,
        message:
          mode === 'transform' ? 'Inhalt erfolgreich umgewandelt' : 'Text erfolgreich generiert',
        severity: 'success',
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Fehler beim Generieren des Textes',
        severity: 'error',
      });
    } finally {
      setGeneratingSkeletons((prev) => prev.filter((s) => s.id !== skeletonId));
    }
  };

  const handleCommandSelect = (option: CommandOption) => {
    if (menus.commandMenu.contentId === null) return;
    if (menus.commandMenu.mode === 'addBelow') {
      const newContent = createContentHelper(option.contentType);
      const currentIndex = content.findIndex((c) => c.id === menus.commandMenu.contentId);
      dispatch(worksheetContentAdded({ content: newContent, index: currentIndex + 1 }));
    }
    menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' });
  };

  const handleWelcomeContentCreate = (option: CommandOption) => {
    if (!title || title.trim() === '') return;
    const newContent = createContentHelper(option.contentType);
    dispatch(worksheetContentsSet([newContent]));
  };

  const handleTurnInto = (contentId: string, targetType: ContentType) => {
    const newContent = createContentHelper(targetType);
    dispatch(
      worksheetContentsSet(
        content.map((item) => (item.id === contentId ? { ...newContent, id: contentId } : item))
      )
    );
    menus.setContentMenu({ anchor: null, contentId: null });
    menus.setTurnIntoMenuAnchor(null);
  };

  const handleAITurnInto = (contentId: string, targetType: ContentType) => {
    if (targetType === 'multiple-choice') {
      handleGenerateQuestion('transform', contentId);
    } else if (targetType === 'text') {
      handleGenerateText('transform', contentId);
    }
    menus.setContentMenu({ anchor: null, contentId: null });
    menus.setTurnIntoMenuAnchor(null);
  };

  const renderContentItem = (item: Content) => {
    switch (item.type) {
      case 'text':
        return (
          <TextContentRenderer
            item={item}
            isFocused={focusState.focusedTextId === item.id}
            onFocus={() => focusState.setFocusedTextId(item.id)}
            onBlur={() => focusState.setFocusedTextId(null)}
            onChange={(text) => dispatch(worksheetContentUpdated({ id: item.id, updates: { text } }))}
          />
        );
      case 'multiple-choice':
        return (
          <MCQContentRenderer
            item={item}
            isFocused={focusState.focusedMCQId === item.id}
            mcqTextValue={focusState.mcqTextValue}
            onFocus={(currentValue) => {
              focusState.setFocusedMCQId(item.id);
              focusState.setMcqTextValue(currentValue || mcqToText(item));
            }}
            onBlur={(textValue) => {
              if (textValue.trim()) {
                dispatch(worksheetContentUpdated({ id: item.id, updates: textToMcq(textValue) }));
              }
              focusState.setFocusedMCQId(null);
            }}
            onChange={focusState.setMcqTextValue}
            onAnswerToggle={(answerIndex, newCorrectValue) => {
              const newAnswers = [...(item.answers || [])];
              newAnswers[answerIndex] = { ...newAnswers[answerIndex], correct: newCorrectValue };
              dispatch(worksheetContentUpdated({ id: item.id, updates: { answers: newAnswers } }));
            }}
          />
        );
      default:
        return <Typography>Nicht unterstützter Inhaltstyp</Typography>;
    }
  };

  return (
    <>
      <Box sx={{ py: 4 }}>
        <Paper
          sx={{ margin: 'auto', padding: 2.5, width: '100%', maxWidth: '1000px' }}
          elevation={5}
        >
          <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
            <Stack spacing={3}>
              <InputBase
                value={title}
                onChange={(e) => dispatch(worksheetTitleChanged(e.target.value))}
                placeholder="Titel"
                fullWidth
                sx={{
                  backgroundColor: 'transparent',
                  '& input': { fontSize: 36, fontWeight: 700, lineHeight: 1.2 },
                }}
              />

              <Stack spacing={2}>
                {content.length === 0 && generatingSkeletons.length === 0 ? (
                  !title || title.trim() === '' ? (
                    <WelcomeState onStartGuidedCreation={onStartGuidedCreation} />
                  ) : (
                    <ContentOptionsGrid
                      onCreateContent={handleWelcomeContentCreate}
                      onOpenAiDialog={(contentType) => {
                        if (contentType === 'multiple-choice') {
                          handleGenerateQuestion('create', null);
                        } else {
                          handleGenerateText('create', null);
                        }
                      }}
                    />
                  )
                ) : (
                  <>
                    {generatingSkeletons
                      .filter((s) => s.mode === 'create')
                      .map((s) => (
                        <ContentSkeleton key={s.id} type={s.type} />
                      ))}

                    {content.map((item) => {
                      const isActive =
                        focusState.focusedTextId === item.id ||
                        focusState.focusedMCQId === item.id;
                      const isDropTarget = dragDrop.dropTargetId === item.id;
                      const transformSkeleton = generatingSkeletons.find(
                        (s) => s.mode === 'transform' && s.targetContentId === item.id
                      );

                      return (
                        <React.Fragment key={item.id}>
                          {transformSkeleton ? (
                            <ContentSkeleton type={transformSkeleton.type} />
                          ) : (
                            <ContentItem
                              item={item}
                              isActive={isActive}
                              isDropTarget={isDropTarget}
                              dropPosition={dragDrop.dropPosition}
                              onDelete={() => dispatch(worksheetContentDeleted(item.id))}
                              onAddBelow={(e) =>
                                menus.setCommandMenu({
                                  anchor: e.currentTarget,
                                  contentId: item.id,
                                  mode: 'addBelow',
                                })
                              }
                              onMenuOpen={(e) =>
                                menus.setContentMenu({ anchor: e.currentTarget, contentId: item.id })
                              }
                              onDragStart={(e) => dragDrop.handleDragStart(e, item.id)}
                              onDragEnd={() => dragDrop.setDragId(null)}
                              onDragOver={(e) => dragDrop.handleDragOver(e, item.id)}
                              onDrop={(e) => dragDrop.handleDrop(e, item.id)}
                            >
                              {renderContentItem(item)}
                            </ContentItem>
                          )}

                          {generatingSkeletons
                            .filter((s) => s.mode === 'addBelow' && s.targetContentId === item.id)
                            .map((s) => (
                              <ContentSkeleton key={s.id} type={s.type} />
                            ))}
                        </React.Fragment>
                      );
                    })}
                  </>
                )}
              </Stack>
            </Stack>
          </Container>
        </Paper>
      </Box>

      <CommandMenu
        menuState={menus.commandMenu}
        onClose={() => menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' })}
        onSelect={handleCommandSelect}
        onAIButtonClick={(contentType, contentId) => {
          const mode = menus.commandMenu.mode === 'transform' ? 'transform' : 'addBelow';
          if (contentType === 'multiple-choice') {
            handleGenerateQuestion(mode, contentId);
          } else if (contentType === 'text') {
            handleGenerateText(mode, contentId);
          }
          menus.setCommandMenu({ anchor: null, contentId: null, mode: 'transform' });
        }}
      />

      <ContentMenu
        menuState={menus.contentMenu}
        onClose={() => menus.setContentMenu({ anchor: null, contentId: null })}
        onDuplicate={() => {
          if (menus.contentMenu.contentId) {
            dispatch(worksheetContentDuplicated(menus.contentMenu.contentId));
          }
          menus.setContentMenu({ anchor: null, contentId: null });
        }}
        onTurnIntoHover={(e) => menus.setTurnIntoMenuAnchor(e.currentTarget)}
        onTurnIntoClick={(e) => menus.setTurnIntoMenuAnchor(e.currentTarget)}
      />

      <TurnIntoMenu
        anchorEl={menus.turnIntoMenuAnchor}
        onClose={() => menus.setTurnIntoMenuAnchor(null)}
        onMouseLeave={() => menus.setTurnIntoMenuAnchor(null)}
        onSelect={(contentType) => {
          if (menus.contentMenu.contentId) handleTurnInto(menus.contentMenu.contentId, contentType);
        }}
        onAITransform={(contentType) => {
          if (menus.contentMenu.contentId)
            handleAITurnInto(menus.contentMenu.contentId, contentType);
        }}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
