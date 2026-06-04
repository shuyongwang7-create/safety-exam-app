import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useExamStore } from '../store/examStore';
import type { SubmitResult } from '../types';

function QuestionCard({ question, qNum, total, result, onSubmit }: {
  question: any; qNum: number; total: number; result?: SubmitResult; onSubmit: (answer: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const isSubmitted = !!result;
  const isCorrect = result?.is_correct;

  const handleSelect = (opt: string) => {
    if (isSubmitted) return;
    setSelected(opt);
    onSubmit(opt.replace(/^[A-D][.、]\s*/, ''));
  };

  return (
    <View style={qstyles.card}>
      <View style={qstyles.header}>
        <Text style={qstyles.qNum}>{qNum}/{total}</Text>
        <View style={qstyles.typeBadge}><Text style={qstyles.typeText}>{question.question_type === 'single_choice' ? '单选' : question.question_type === 'fill_blank' ? '填空' : question.question_type}</Text></View>
        <View style={qstyles.diffBadge}><Text style={qstyles.diffText}>难度{question.difficulty}</Text></View>
      </View>
      <Text style={qstyles.qText}>{question.question_text}</Text>
      {question.options && (
        <View style={qstyles.opts}>
          {question.options.map((opt: string, i: number) => {
            const letter = String.fromCharCode(65 + i);
            const isCorrectAnswer = isSubmitted && opt.startsWith(result!.correct_answer);
            const isWrongSelected = isSubmitted && selected === opt && !isCorrect;
            let bg = '#16213e', border = '#333';
            if (isCorrectAnswer) { bg = '#1a3d1a'; border = '#66bb6a'; }
            if (isWrongSelected) { bg = '#3d1a1a'; border = '#ef5350'; }
            return (
              <TouchableOpacity key={i} style={[qstyles.opt, { backgroundColor: bg, borderColor: border }]} onPress={() => handleSelect(opt)} disabled={isSubmitted}>
                <Text style={qstyles.optLetter}>{letter}</Text>
                <Text style={qstyles.optText}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      {isSubmitted && (
        <View style={[qstyles.fb, { backgroundColor: isCorrect ? '#1a3d1a' : '#3d1a1a' }]}>
          <Text style={{ color: isCorrect ? '#66bb6a' : '#ef5350', fontSize: 14, fontWeight: 'bold' }}>
            {isCorrect ? '✅ 回答正确！' : `❌ 正确答案：${result!.correct_answer}`}
          </Text>
          {result!.analysis && <Text style={qstyles.analysis}>{result!.analysis}</Text>}
        </View>
      )}
    </View>
  );
}

const qstyles = StyleSheet.create({
  card: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  qNum: { color: '#888', fontSize: 12 },
  typeBadge: { backgroundColor: '#16213e', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  typeText: { color: '#4fc3f7', fontSize: 11 },
  diffBadge: { backgroundColor: '#16213e', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  diffText: { color: '#ffb74d', fontSize: 11 },
  qText: { color: '#fff', fontSize: 15, lineHeight: 24, marginBottom: 16 },
  opts: { gap: 8 },
  opt: { flexDirection: 'row', padding: 12, borderRadius: 8, borderWidth: 1, alignItems: 'center', gap: 10 },
  optLetter: { color: '#4fc3f7', fontSize: 15, fontWeight: 'bold', width: 20 },
  optText: { color: '#ccc', fontSize: 14, flex: 1 },
  fb: { marginTop: 14, padding: 12, borderRadius: 8 },
  analysis: { color: '#aaa', fontSize: 13, marginTop: 6, lineHeight: 20 },
});

export default function ExamScreen({ navigation }: any) {
  const { questions, currentIndex, total, loading, results, loadDailyExam, submitAnswer, nextQuestion, prevQuestion } = useExamStore();
  const [startTime, setStartTime] = useState(Date.now());

  useEffect(() => { loadDailyExam(); }, []);
  useEffect(() => { setStartTime(Date.now()); }, [currentIndex]);

  const handleSubmit = async (answer: string) => {
    const q = questions[currentIndex];
    if (!q) return;
    await submitAnswer(q.id, answer, (Date.now() - startTime) / 1000);
  };

  if (loading) return <View style={s.center}><ActivityIndicator color="#4fc3f7" size="large" /></View>;

  const q = questions[currentIndex];
  const done = results.size;
  const correct = Array.from(results.values()).filter(r => r.is_correct).length;

  return (
    <View style={s.container}>
      {/* 模式切换 */}
      <View style={{ flexDirection: 'row', padding: 12, gap: 10, backgroundColor: '#1a1a2e' }}>
        <TouchableOpacity style={{ backgroundColor: '#4fc3f7', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 }}>
          <Text style={{ color: '#000', fontWeight: 'bold' }}>每日练习</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ backgroundColor: '#16213e', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 }}
          onPress={() => navigation.navigate('MockExam')}
        >
          <Text style={{ color: '#ffb74d', fontWeight: 'bold' }}>模拟考试</Text>
        </TouchableOpacity>
      </View>
      <View style={s.progressBar}><View style={[s.fill, { width: `${total ? (done/total)*100 : 0}%` }]} /></View>
      <View style={s.stats}><Text style={s.stat}>✅ {correct}</Text><Text style={s.stat}>❌ {done-correct}</Text><Text style={s.stat}>📝 {done}/{total}</Text></View>
      <ScrollView style={{ flex: 1, padding: 16 }} contentContainerStyle={{ flexGrow: 1 }}>
        {q && <QuestionCard question={q} qNum={currentIndex + 1} total={total} result={results.get(q.id)} onSubmit={handleSubmit} />}
      </ScrollView>
      <View style={s.nav}>
        <TouchableOpacity style={[s.navBtn, currentIndex===0 && s.disabled]} onPress={prevQuestion} disabled={currentIndex===0}>
          <Text style={s.navText}>← 上一题</Text>
        </TouchableOpacity>
        <Text style={s.progText}>{currentIndex+1}/{total}</Text>
        <TouchableOpacity style={[s.navBtn, currentIndex>=total-1 && s.disabled]} onPress={nextQuestion} disabled={currentIndex>=total-1}>
          <Text style={s.navText}>下一题 →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f0f1a' },
  progressBar: { height: 3, backgroundColor: '#333' },
  fill: { height: 3, backgroundColor: '#4fc3f7' },
  stats: { flexDirection: 'row', justifyContent: 'center', gap: 20, paddingVertical: 10 },
  stat: { color: '#aaa', fontSize: 13 },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#1a1a2e' },
  navBtn: { backgroundColor: '#16213e', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  disabled: { opacity: 0.3 },
  navText: { color: '#4fc3f7', fontWeight: 'bold' },
  progText: { color: '#888', fontSize: 14 },
});
