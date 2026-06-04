import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import type { Question, SubmitResult } from '../types';
import { examApi } from '../api/exam';

interface MockState {
  sessionId: string;
  questions: Question[];
  total: number;
  durationMinutes: number;
}

export default function MockExamScreen({ navigation }: any) {
  const [mock, setMock] = useState<MockState | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState<{ score: number; correct: number; total: number; passed: boolean } | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    loadMockExam();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (mock && timeLeft === 0 && !submitted) {
      handleSubmitAll();
    }
  }, [timeLeft]);

  const loadMockExam = async () => {
    try {
      const data: any = await examApi.getMockExam();
      setMock(data);
      setTimeLeft(data.duration_minutes * 60);
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) { if (timerRef.current) clearInterval(timerRef.current); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (e) {
      Alert.alert('错误', '加载模拟考试失败');
    }
  };

  const selectAnswer = (qId: number, answer: string) => {
    setAnswers(prev => ({ ...prev, [qId]: answer }));
  };

  const handleSubmitAll = async () => {
    if (submitted) return;
    setSubmitted(true);
    if (timerRef.current) clearInterval(timerRef.current);

    const answerList = Object.entries(answers).map(([qId, ans]) => ({
      question_id: parseInt(qId),
      user_answer: ans,
      session_id: mock!.sessionId,
      time_spent: (Date.now() - startTimeRef.current) / 1000 / mock!.total,
      exam_mode: 'exam',
    }));

    try {
      const result: any = await examApi.submitMockExam(answerList);
      setScore(result);
    } catch (e) {
      Alert.alert('提交失败', '请重试');
    }
  };

  if (!mock) return <View style={styles.center}><ActivityIndicator color="#4fc3f7" size="large" /></View>;

  if (submitted && score) {
    return (
      <View style={styles.container}>
        <View style={styles.resultCard}>
          <Text style={styles.resultEmoji}>{score.passed ? '🎉' : '😞'}</Text>
          <Text style={styles.resultTitle}>{score.passed ? '恭喜通过！' : '继续加油'}</Text>
          <Text style={styles.resultScore}>{score.score} 分</Text>
          <Text style={styles.resultDetail}>正确 {score.correct}/{score.total} 题</Text>
          <Text style={styles.resultDetail}>及格线 60 分</Text>
        </View>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>返回首页</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const q = mock.questions[currentIndex];
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <View style={styles.container}>
      {/* 计时器 */}
      <View style={styles.timerBar}>
        <Text style={[styles.timer, timeLeft < 300 && styles.timerWarn]}>
          ⏱ {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </Text>
        <Text style={styles.progress}>
          {currentIndex + 1}/{mock.total} | 已答 {Object.keys(answers).length} 题
        </Text>
      </View>

      {/* 题目 */}
      <ScrollView style={styles.qArea}>
        <View style={styles.qCard}>
          <Text style={styles.qNum}>第 {currentIndex + 1} 题</Text>
          <Text style={styles.qText}>{q.question_text}</Text>
          {q.options?.map((opt, i) => {
            const letter = String.fromCharCode(65 + i);
            const selected = answers[q.id] === opt;
            return (
              <TouchableOpacity
                key={i}
                style={[styles.opt, selected && styles.optSelected]}
                onPress={() => selectAnswer(q.id, opt)}
              >
                <Text style={[styles.optLetter, selected && styles.optLetterSelected]}>{letter}</Text>
                <Text style={styles.optText}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* 导航+交卷 */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentIndex(Math.max(0, currentIndex - 1))}>
          <Text style={styles.navText}>←</Text>
        </TouchableOpacity>
        <View style={styles.qDots}>
          {mock.questions.slice(0, 20).map((_, i) => (
            <View key={i} style={[styles.dot, answers[mock.questions[i]?.id] && styles.dotDone, i === currentIndex && styles.dotCurrent]} />
          ))}
        </View>
        <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentIndex(Math.min(mock.total - 1, currentIndex + 1))}>
          <Text style={styles.navText}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.submitBtn} onPress={() => {
          Alert.alert('确认交卷', `还有 ${mock.total - Object.keys(answers).length} 题未作答`, [
            { text: '继续答题', style: 'cancel' },
            { text: '确认交卷', style: 'destructive', onPress: handleSubmitAll },
          ]);
        }}>
          <Text style={styles.submitText}>交卷</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f0f1a' },
  timerBar: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, backgroundColor: '#1a1a2e', alignItems: 'center' },
  timer: { color: '#4fc3f7', fontSize: 20, fontWeight: 'bold', fontFamily: 'monospace' },
  timerWarn: { color: '#ef5350' },
  progress: { color: '#888', fontSize: 13 },
  qArea: { flex: 1, padding: 16 },
  qCard: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 20 },
  qNum: { color: '#888', fontSize: 12, marginBottom: 8 },
  qText: { color: '#fff', fontSize: 15, lineHeight: 24, marginBottom: 16 },
  opt: { flexDirection: 'row', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#333', marginBottom: 8, alignItems: 'center', gap: 12 },
  optSelected: { borderColor: '#4fc3f7', backgroundColor: '#16263e' },
  optLetter: { color: '#4fc3f7', fontSize: 15, fontWeight: 'bold', width: 20 },
  optLetterSelected: { color: '#fff' },
  optText: { color: '#ccc', fontSize: 14, flex: 1 },
  bottomBar: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#1a1a2e', gap: 8 },
  navBtn: { padding: 10 },
  navText: { color: '#4fc3f7', fontSize: 18 },
  qDots: { flex: 1, flexDirection: 'row', gap: 3, flexWrap: 'wrap', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#333' },
  dotDone: { backgroundColor: '#4fc3f7' },
  dotCurrent: { backgroundColor: '#ffb74d', width: 8, height: 8, borderRadius: 4 },
  submitBtn: { backgroundColor: '#ef5350', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  submitText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  resultCard: { backgroundColor: '#1a1a2e', borderRadius: 20, padding: 30, margin: 20, alignItems: 'center' },
  resultEmoji: { fontSize: 60, marginBottom: 12 },
  resultTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  resultScore: { color: '#4fc3f7', fontSize: 48, fontWeight: 'bold', marginBottom: 8 },
  resultDetail: { color: '#aaa', fontSize: 15, marginTop: 4 },
  backBtn: { backgroundColor: '#4fc3f7', marginHorizontal: 20, padding: 16, borderRadius: 12, alignItems: 'center' },
  backBtnText: { color: '#000', fontSize: 16, fontWeight: 'bold' },
});
