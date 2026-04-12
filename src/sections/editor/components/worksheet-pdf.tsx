import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';

import type { Content } from '../types';

// ----------------------------------------------------------------------

const styles = StyleSheet.create({
  page: {
    paddingVertical: 48,
    paddingHorizontal: 56,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 26,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 12,
    color: '#111827',
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    marginTop: 24,
    marginBottom: 0,
  },
  bodyText: {
    fontSize: 11,
    lineHeight: 1.8,
    color: '#374151',
  },
  question: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 8,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    gap: 8,
  },
  checkbox: {
    width: 13,
    height: 13,
    borderWidth: 1.5,
    borderColor: '#6b7280',
    borderRadius: 2,
    flexShrink: 0,
  },
  answerText: {
    fontSize: 11,
    color: '#374151',
    flex: 1,
  },
});

// ----------------------------------------------------------------------

function TextItem({ text }: { text: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.bodyText}>{text || '(Kein Text)'}</Text>
    </View>
  );
}

function MCQItem({ question, answers }: { question: string; answers: { text: string }[] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.question}>{question || '(Keine Frage)'}</Text>
      {answers.map((answer, i) => (
        <View key={i} style={styles.answerRow}>
          <View style={styles.checkbox} />
          <Text style={styles.answerText}>{answer.text}</Text>
        </View>
      ))}
    </View>
  );
}

function ContentSection({ item, isLast }: { item: Content; isLast: boolean }) {
  const rendered =
    item.type === 'text' ? (
      <TextItem text={item.text ?? ''} />
    ) : item.type === 'multiple-choice' ? (
      <MCQItem question={item.question ?? ''} answers={item.answers ?? []} />
    ) : null;

  if (!rendered) return null;

  return (
    <>
      {rendered}
      {!isLast && <View style={styles.sectionDivider} />}
    </>
  );
}

// ----------------------------------------------------------------------

type WorksheetPDFProps = {
  title: string;
  content: Content[];
};

export function WorksheetPDF({ title, content }: WorksheetPDFProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {title && <Text style={styles.title}>{title}</Text>}
        {title && content.length > 0 && <View style={styles.divider} />}
        {content.map((item, index) => (
          <ContentSection key={item.id} item={item} isLast={index === content.length - 1} />
        ))}
      </Page>
    </Document>
  );
}
