import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { useExamStore } from '../store/examStore';

export default function HomeScreen({ navigation }: any) {
  const { nickname } = useAuthStore();
  const { stats, loadStats } = useExamStore();

  useEffect(() => { loadStats(); }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>👋 {nickname || '学员'}，下午好</Text>
      <View style={styles.progressCard}>
        <Text style={styles.progressText}>今日已完成 {stats?.today_count || 0} 题</Text>
        <Text style={styles.progressSub}>正确率 {stats?.correct_rate || 0}%</Text>
      </View>
      <View style={styles.streakCard}>
        <Text style={styles.streakText}>🔥 连续打卡 {stats?.streak_days || 0} 天</Text>
      </View>
      <TouchableOpacity style={styles.startButton} onPress={() => navigation.navigate('Exam')}>
        <Text style={styles.startButtonText}>开始今日学习 →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', padding: 20 },
  greeting: { fontSize: 22, color: '#fff', fontWeight: 'bold', marginBottom: 20 },
  progressCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 20, alignItems: 'center', marginBottom: 12 },
  progressText: { fontSize: 18, color: '#4fc3f7', fontWeight: 'bold' },
  progressSub: { fontSize: 14, color: '#aaa', marginTop: 4 },
  streakCard: { backgroundColor: '#1a1a2e', borderRadius: 12, padding: 16, marginBottom: 24 },
  streakText: { fontSize: 16, color: '#ffb74d', textAlign: 'center' },
  startButton: { backgroundColor: '#4fc3f7', borderRadius: 12, padding: 18, alignItems: 'center' },
  startButtonText: { fontSize: 18, color: '#000', fontWeight: 'bold' },
});
