import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function ProfileScreen() {
  const { nickname, logout } = useAuthStore();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>👤 {nickname}</Text>
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>退出登录</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', padding: 20 },
  title: { fontSize: 24, color: '#fff', marginBottom: 20 },
  logoutBtn: { backgroundColor: '#ef5350', padding: 14, borderRadius: 8, alignSelf: 'flex-start' },
  logoutText: { color: '#fff', fontWeight: 'bold' },
});
