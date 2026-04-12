import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';

import { useSelector } from 'src/state';
import { selectTitle, selectOrderedContent } from 'src/state/lumi-editor';

import type { Content } from '../types';

// ----------------------------------------------------------------------

function PreviewItem({ item }: { item: Content }) {
  if (item.type === 'text') {
    return (
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
        {item.text || (
          <Typography component="span" color="text.disabled" fontStyle="italic">
            (Kein Text)
          </Typography>
        )}
      </Typography>
    );
  }

  if (item.type === 'multiple-choice') {
    return (
      <Box>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          {item.question || (
            <Typography component="span" color="text.disabled" fontStyle="italic">
              (Keine Frage)
            </Typography>
          )}
        </Typography>
        <Stack spacing={0.25}>
          {(item.answers ?? []).map((answer, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Checkbox size="small" checked={false} disabled sx={{ p: 0.5 }} />
              <Typography variant="body2">{answer.text}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>
    );
  }

  return null;
}

// ----------------------------------------------------------------------

export function PreviewCanvas() {
  const title = useSelector(selectTitle);
  const content = useSelector(selectOrderedContent);
  const isEmpty = !title && content.length === 0;

  return (
    <Box sx={{ height: '100%', overflowY: 'auto', p: 3 }}>
      {isEmpty ? (
        <Box
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            color: 'text.disabled',
          }}
        >
          <Typography variant="body2" textAlign="center">
            Noch kein Inhalt vorhanden.
            <br />
            Nutze den KI-Chat oder den Editor.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={3}>
          {title && (
            <>
              <Typography variant="h4" fontWeight={700} lineHeight={1.2}>
                {title}
              </Typography>
              <Divider />
            </>
          )}

          {content.map((item, index) => (
            <Box key={item.id}>
              <PreviewItem item={item} />
              {index < content.length - 1 && <Divider sx={{ mt: 3 }} />}
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
