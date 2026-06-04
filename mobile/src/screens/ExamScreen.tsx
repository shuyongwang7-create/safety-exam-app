import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useExamStore } from '../store/examStore';
import type { SubmitResult } from '../types';

function QuestionCard({ question, qNum, total, result, onSubmit }: {
  question: any; qNum: number; total: number; result?: SubmitResult; onSubmit: (answer: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const isSubmitted = !!result;

  const handleSelect = (letter: string) => {
    if (isSubmitted) return;
    setSelected(letter);
    onSubmit(letter);
  };

  return (
    <View style={q.card}>
      <View style={q.header}>
        <Text style={q.num}>{qNum}/{total}</Text>
        <Text style={q.type}>{question.question_type === 'single_choice' ? '单选题' : '填空题'}</Text>
        <Text style={q.diff}>难度 {question.difficulty}/5</Text>
      </View>

      <Text style={q.text}>{question.question_text}</Text>

      {question.options && (
        <View style={q.opts}>
          {question.options.map((opt: string, i: number) => {
            const letter = String.fromCharCode(65 + i);
            const isCorrect = isSubmitted && letter === result!.correct_answer?.trim().toUpperCase();
            const isWrong = isSubmitted && selected === letter && !result!.is_correct;
            const isRight = isSubmitted && selected === letter && result!.is_correct;
            return (
              <TouchableOpacity key={i} activeOpacity={0.7} disabled={isSubmitted}
                style={[q.opt, isRight && q.optRight, isWrong && q.optWrong, isCorrect && q.optCorrect]}
                onPress={() => handleSelect(letter)}>
                <View style={[q.letter, isRight && q.letterRight, isWrong && q.letterWrong, isCorrect && q.letterCorrect]}>
                  <Text style={[q.letterText, (isRight || isWrong || isCorrect) && { color: '#fff' }]}>{letter}</Text>
                </View>
                <Text style={q.optText}>{opt.replace(/^[A-D][.、]\s*/, '')}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {isSubmitted && (
        <View style={[q.fb, result!.is_correct ? q.fbRight : q.fbWrong]}>
          <Text style={q.fbTitle}>{result!.is_correct ? '回答正确！' : `正确答案：${result!.correct_answer}`}</Text>
          {result!.analysis && <Text style={q.fbText}>{result!.analysis}</Text>}
        </View>
      )}
    </View>
  );
}

const q = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  num: { color: '#999', fontSize: 13 },
  type: { backgroundColor: '#E8F0FE', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, color: '#1E6FFF', fontSize: 12, fontWeight: '600' },
  diff: { color: '#FF9500', fontSize: 12, marginLeft: 'auto' },
  text: { color: '#1A1A2E', fontSize: 16, lineHeight: 26, marginBottom: 20, fontWeight: '500' },
  opts: { gap: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, backgroundColor: '#F8F9FC', borderWidth: 1.5, borderColor: '#E8E8ED', gap: 12 },
  optRight: { backgroundColor: '#EBFFF0', borderColor: '#34C759' },
  optWrong: { backgroundColor: '#FFF0F0', borderColor: '#FF3B30' },
  optCorrect: { backgroundColor: '#EBFFF0', borderColor: '#34C759' },
  letter: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E8E8ED', alignItems: 'center', justifyContent: 'center' },
  letterRight: { backgroundColor: '#34C759' },
  letterWrong: { backgroundColor: '#FF3B30' },
  letterCorrect: { backgroundColor: '#34C759' },
  letterText: { color: '#555', fontSize: 14, fontWeight: '600' },
  optText: { color: '#333', fontSize: 15, flex: 1, lineHeight: 22 },
  fb: { marginTop: 16, padding: 14, borderRadius: 10 },
  fbRight: { backgroundColor: '#EBFFF0' },
  fbWrong: { backgroundColor: '#FFF0F0' },
  fbTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  fbText: { color: '#666', fontSize: 13, lineHeight: 20, marginTop: 6 },
});

export default function ExamScreen({ navigation }: any) {
  const { questions, currentIndex, total, loading, results, loadDailyExam, submitAnswer, nextQuestion, prevQuestion } = useExamStore();
  const [startTime, setStartTime] = useState(Date.now());

  useEffect(() => { loadDailyExam(); }, []);
  useEffect(() => { setStartTime(Date.now()); }, [currentIndex]);

  const handleSubmit = async (answer: string) => {
    const qq = questions[currentIndex];
    if (!qq) return;
    await submitAnswer(qq.id, answer, (Date.now() - startTime) / 1000);
  };

  if (loading) return <View style={st.center}><ActivityIndicator color="#1E6FFF" size="large" /></View>;

  const qq = questions[currentIndex];
  const done = results.size;
  const correct = Array.from(results.values()).filter(r => r.is_correct).length;

  return (
    <View style={st.container}>
      {/* 模式切换 */}
      <View style={st.modeBar}>
        <TouchableOpacity style={st.modeActive}>
          <Text style={st.modeActiveText}>每日练习</Text>
        </TouchableOpacity>
        <TouchableOpacity style={st.modeBtn} onPress={() => navigation.navigate('MockExam')}>
          <Text style={st.modeText}>模拟考试</Text>
        </TouchableOpacity>
      </View>

      {/* 统计条 */}
      <View style={st.statBar}>
        <View style={st.progressBar}><View style={[st.progressFill, { width: `${total ? (done / total) * 100 : 0}%` }]} /></View>
        <Text style={st.statText}>✅{correct} ❌{done - correct} 📝{done}/{total}</Text>
      </View>

      {/* 题目 */}
      <ScrollView style={{ flex: 1, padding: 16 }} contentContainerStyle={{ flexGrow: 1 }}>
        {qq && <QuestionCard question={qq} qNum={currentIndex + 1} total={total} result={results.get(qq.id)} onSubmit={handleSubmit} />}
      </ScrollView>

      {/* 底部导航 */}
      <View style={st.bottom}>
        <TouchableOpacity style={[st.navBtn, currentIndex === 0 && st.navDisabled]} onPress={prevQuestion} disabled={currentIndex === 0}>
          <Text style={st.navText}>上一题</Text>
        </TouchableOpacity>
        <Text style={{ color: '#999', fontSize: 14 }}>{currentIndex + 1}/{total}</Text>
        <TouchableOpacity style={[st.navBtn, currentIndex >= total - 1 && st.navDisabled]} onPress={nextQuestion} disabled={currentIndex >= total - 1}>
          <Text style={st.navText}>下一题</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F6FA' },
  modeBar: { flexDirection: 'row', padding: 12, paddingTop: 8, gap: 10 },
  modeActive: { backgroundColor: '#1E6FFF', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  modeActiveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  modeBtn: { backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  modeText: { color: '#555', fontWeight: '500', fontSize: 14 },
  statBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12, paddingBottom: 6 },
  progressBar: { flex: 1, height: 3, backgroundColor: '#E8E8ED', borderRadius: 2 },
  progressFill: { height: 3, backgroundColor: '#1E6FFF', borderRadius: 2 },
  statText: { color: '#999', fontSize: 12 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E8E8ED' },
  navBtn: { backgroundColor: '#F5F6FA', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  navDisabled: { opacity: 0.3 },
  navText: { color: '#1E6FFF', fontWeight: '600', fontSize: 14 },
});
