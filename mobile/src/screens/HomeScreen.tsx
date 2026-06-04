import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { useExamStore } from '../store/examStore';
import type { EnhancedDashboard } from '../types';

export default function HomeScreen({ navigation }: any) {
  const { nickname } = useAuthStore();
  const { stats, loadStats } = useExamStore();
  const enhanced = stats as EnhancedDashboard | null;

  useEffect(() => { loadStats(); }, []);

  const today = enhanced?.today_count || 0;
  const goal = 30;
  const progress = Math.min(100, Math.round((today / goal) * 100));

  return (
    <ScrollView style={s.container} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Hi, {nickname || '学员'}</Text>
          <Text style={s.date}>坚持就是胜利，继续加油！</Text>
        </View>
        <View style={s.streakBadge}>
          <Text style={s.streakNum}>{enhanced?.streak_days || 0}</Text>
          <Text style={s.streakLabel}>连续打卡</Text>
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.cardTitle}>今日学习进度</Text>
        <View style={s.progressRow}>
          <View style={s.progressCircle}>
            <Text style={s.progressPercent}>{progress}%</Text>
          </View>
          <View style={s.progressInfo}>
            <Text style={s.progressDone}>已完成 {today} / {goal} 题</Text>
            <View style={s.progressBar}>
              <View style={[s.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
        </View>
      </View>

      <View style={s.row}>
        <View style={[s.miniCard, { flex: 1 }]}>
          <Text style={s.miniVal}>{enhanced?.total_questions || 0}</Text>
          <Text style={s.miniLabel}>累计做题</Text>
        </View>
        <View style={[s.miniCard, { flex: 1 }]}>
          <Text style={[s.miniVal, { color: '#34C759' }]}>{enhanced?.correct_rate || 0}%</Text>
          <Text style={s.miniLabel}>正确率</Text>
        </View>
        <View style={[s.miniCard, { flex: 1 }]}>
          <Text style={[s.miniVal, { color: '#FF9500' }]}>{enhanced?.memory?.due_today || 0}</Text>
          <Text style={s.miniLabel}>待复习</Text>
        </View>
      </View>

      <Text style={s.sectionTitle}>快捷入口</Text>
      <View style={s.row}>
        <TouchableOpacity style={s.quickBtn} onPress={() => navigation.navigate('Exam')} activeOpacity={0.8}>
          <Text style={s.quickIcon}>📝</Text>
          <Text style={s.quickLabel}>每日练习</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.quickBtn} onPress={() => navigation.navigate('MockExam')} activeOpacity={0.8}>
          <Text style={s.quickIcon}>🏆</Text>
          <Text style={s.quickLabel}>模拟考试</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.quickBtn} onPress={() => navigation.navigate('KnowledgeTree')} activeOpacity={0.8}>
          <Text style={s.quickIcon}>🌳</Text>
          <Text style={s.quickLabel}>知识树</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.quickBtn} onPress={() => navigation.navigate('Regulation')} activeOpacity={0.8}>
          <Text style={s.quickIcon}>📚</Text>
          <Text style={s.quickLabel}>法规库</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={s.startBtn} onPress={() => navigation.navigate('Exam')} activeOpacity={0.85}>
        <Text style={s.startText}>开始今日学习 →</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  header: { backgroundColor: '#1E6FFF', padding: 24, paddingTop: 50, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: '#fff', fontSize: 22, fontWeight: '700' },
  date: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },
  streakBadge: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 12, alignItems: 'center', minWidth: 60 },
  streakNum: { color: '#fff', fontSize: 22, fontWeight: '700' },
  streakLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },
  card: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: -10, borderRadius: 14, padding: 20,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A2E', marginBottom: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  progressCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#E8F0FE', alignItems: 'center', justifyContent: 'center' },
  progressPercent: { color: '#1E6FFF', fontSize: 20, fontWeight: '700' },
  progressInfo: { flex: 1 },
  progressDone: { color: '#555', fontSize: 14, marginBottom: 8 },
  progressBar: { height: 8, backgroundColor: '#E8E8ED', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: '#1E6FFF', borderRadius: 4 },
  row: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 14 },
  miniCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  miniVal: { fontSize: 22, fontWeight: '700', color: '#1E6FFF' },
  miniLabel: { fontSize: 12, color: '#999', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A2E', marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
  quickBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  quickIcon: { fontSize: 28, marginBottom: 6 },
  quickLabel: { fontSize: 13, color: '#555', fontWeight: '500' },
  startBtn: { backgroundColor: '#1E6FFF', marginHorizontal: 16, marginTop: 20, borderRadius: 14, padding: 18, alignItems: 'center' },
  startText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
