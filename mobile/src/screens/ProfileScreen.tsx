import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function ProfileScreen() {
  const { nickname, logout } = useAuthStore();

  return (
    <ScrollView style={s.container}>
      <View style={s.header}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{nickname?.charAt(0) || '学'}</Text>
        </View>
        <Text style={s.name}>{nickname || '学员'}</Text>
        <Text style={s.bio}>注册安全工程师备考中</Text>
      </View>

      <View style={s.menu}>
        <TouchableOpacity style={s.menuItem}>
          <Text style={s.menuIcon}>📊</Text>
          <Text style={s.menuText}>学习统计</Text>
          <Text style={s.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.menuItem}>
          <Text style={s.menuIcon}>📝</Text>
          <Text style={s.menuText}>我的笔记</Text>
          <Text style={s.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.menuItem}>
          <Text style={s.menuIcon}>🔴</Text>
          <Text style={s.menuText}>错题本</Text>
          <Text style={s.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.menuItem}>
          <Text style={s.menuIcon}>📅</Text>
          <Text style={s.menuText}>打卡日历</Text>
          <Text style={s.menuArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={s.logoutBtn} onPress={logout}>
        <Text style={s.logoutText}>退出登录</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6FA' },
  header: { backgroundColor: '#1E6FFF', padding: 30, paddingTop: 50, alignItems: 'center' },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '700' },
  name: { color: '#fff', fontSize: 20, fontWeight: '700' },
  bio: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4 },
  menu: { backgroundColor: '#fff', margin: 16, borderRadius: 14, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F0F0F5' },
  menuIcon: { fontSize: 18, marginRight: 12 },
  menuText: { fontSize: 15, color: '#1A1A2E', flex: 1 },
  menuArrow: { fontSize: 20, color: '#ccc' },
  logoutBtn: { backgroundColor: '#fff', marginHorizontal: 16, padding: 16, borderRadius: 14, alignItems: 'center' },
  logoutText: { color: '#FF3B30', fontSize: 15, fontWeight: '600' },
});
