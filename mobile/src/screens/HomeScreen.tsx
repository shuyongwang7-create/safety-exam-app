import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { useExamStore } from '../store/examStore';
import type { EnhancedDashboard } from '../types';

export default function HomeScreen({ navigation }: any) {
  const { nickname } = useAuthStore();
  const { stats, loadStats } = useExamStore();
  const enhanced = stats as EnhancedDashboard | null;

  useEffect(() => { loadStats(); }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.greeting}>👋 {nickname || '学员'}，加油！</Text>

      {/* 今日进度 */}
      <View style={styles.progressCard}>
        <Text style={styles.progressText}>今日已完成 {enhanced?.today_count || 0} 题</Text>
        <Text style={styles.progressSub}>总正确率 {enhanced?.correct_rate || 0}% | 累计 {enhanced?.total_questions || 0} 题</Text>
      </View>

      {/* 连续打卡 + FSRS */}
      <View style={styles.row}>
        <View style={[styles.miniCard, { flex: 1 }]}>
          <Text style={styles.miniLabel}>🔥 连续打卡</Text>
          <Text style={styles.miniValue}>{enhanced?.streak_days || 0} 天</Text>
        </View>
        <View style={[styles.miniCard, { flex: 1 }]}>
          <Text style={styles.miniLabel}>🧠 待复习</Text>
          <Text style={styles.miniValue}>{enhanced?.memory?.due_today || 0} 项</Text>
        </View>
        <View style={[styles.miniCard, { flex: 1 }]}>
          <Text style={styles.miniLabel}>✅ 已掌握</Text>
          <Text style={styles.miniValue}>{enhanced?.memory?.mastered || 0} 项</Text>
        </View>
      </View>

      {/* 各科掌握度 */}
      {enhanced?.subject_mastery && enhanced.subject_mastery.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 各科掌握度</Text>
          {enhanced.subject_mastery.map((s) => (
            <View key={s.subject_id} style={styles.masteryRow}>
              <Text style={styles.masteryName}>{s.icon} {s.subject_name}</Text>
              <View style={styles.masteryBar}>
                <View style={[styles.masteryFill, { width: `${s.correct_rate}%`, backgroundColor: s.correct_rate >= 80 ? '#66bb6a' : s.correct_rate >= 60 ? '#ffb74d' : '#ef5350' }]} />
              </View>
              <Text style={styles.masteryRate}>{s.correct_rate}%</Text>
            </View>
          ))}
        </View>
      )}

      {/* 薄弱章节 */}
      {enhanced?.weak_chapters && enhanced.weak_chapters.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ 薄弱章节 Top 5</Text>
          {enhanced.weak_chapters.map((w, i) => (
            <View key={i} style={styles.weakRow}>
              <Text style={styles.weakRank}>#{i+1}</Text>
              <Text style={styles.weakName} numberOfLines={1}>{w.chapter_name}</Text>
              <Text style={styles.weakCount}>错{w.wrong_count}题</Text>
            </View>
          ))}
        </View>
      )}

      {/* 近7天趋势 */}
      {enhanced?.daily_trend && enhanced.daily_trend.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 近7天正确率</Text>
          <View style={styles.trendRow}>
            {enhanced.daily_trend.map((d, i) => (
              <View key={i} style={styles.trendBar}>
                <View style={[styles.trendFill, { height: `${Math.max(5, d.correct_rate)}%`, backgroundColor: d.correct_rate >= 80 ? '#66bb6a' : d.correct_rate >= 60 ? '#ffb74d' : '#ef5350' }]} />
                <Text style={styles.trendLabel}>{d.date.slice(5)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 开始学习 */}
      <TouchableOpacity style={styles.startButton} onPress={() => navigation.navigate('Exam')}>
        <Text style={styles.startButtonText}>开始今日学习 →</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', padding: 20 },
  greeting: { fontSize: 22, color: '#fff', fontWeight: 'bold', marginBottom: 16 },
  progressCard: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 20, alignItems: 'center', marginBottom: 12 },
  progressText: { fontSize: 20, color: '#4fc3f7', fontWeight: 'bold' },
  progressSub: { fontSize: 13, color: '#aaa', marginTop: 4 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  miniCard: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 14, alignItems: 'center' },
  miniLabel: { color: '#888', fontSize: 12 },
  miniValue: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  section: { backgroundColor: '#1a1a2e', borderRadius: 14, padding: 16, marginBottom: 12 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  masteryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  masteryName: { color: '#ccc', fontSize: 13, width: 100 },
  masteryBar: { flex: 1, height: 8, backgroundColor: '#333', borderRadius: 4, overflow: 'hidden' },
  masteryFill: { height: 8, borderRadius: 4 },
  masteryRate: { color: '#aaa', fontSize: 12, width: 40, textAlign: 'right' },
  weakRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 8 },
  weakRank: { color: '#ef5350', fontSize: 13, fontWeight: 'bold', width: 24 },
  weakName: { color: '#ccc', fontSize: 13, flex: 1 },
  weakCount: { color: '#ffb74d', fontSize: 12 },
  trendRow: { flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: 6, justifyContent: 'space-around' },
  trendBar: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  trendFill: { width: '70%', borderRadius: 4, minHeight: 4 },
  trendLabel: { color: '#888', fontSize: 9, marginTop: 4 },
  startButton: { backgroundColor: '#4fc3f7', borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 4 },
  startButtonText: { fontSize: 18, color: '#000', fontWeight: 'bold' },
});