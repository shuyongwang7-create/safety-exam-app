import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function LoginScreen() {
  const { login, register, loading } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  const handleSubmit = async () => {
    if (!phone || !password) { Alert.alert('提示', '请输入手机号和密码'); return; }
    if (isRegister && !nickname) { Alert.alert('提示', '请输入昵称'); return; }
    try {
      if (isRegister) { await register(phone, password, nickname); }
      else { await login(phone, password); }
    } catch (e: any) {
      Alert.alert('错误', e?.response?.data?.detail || e?.message || '操作失败');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>注安学习助手</Text>
      <TextInput style={styles.input} placeholder="手机号" placeholderTextColor="#666" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextInput style={styles.input} placeholder="密码" placeholderTextColor="#666" value={password} onChangeText={setPassword} secureTextEntry />
      {isRegister && <TextInput style={styles.input} placeholder="昵称" placeholderTextColor="#666" value={nickname} onChangeText={setNickname} />}
      <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? '请稍候...' : (isRegister ? '注册' : '登录')}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
        <Text style={styles.switchText}>{isRegister ? '已有账号？去登录' : '没有账号？去注册'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', justifyContent: 'center', padding: 30 },
  title: { fontSize: 28, color: '#4fc3f7', fontWeight: 'bold', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#1a1a2e', color: '#fff', borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16 },
  button: { backgroundColor: '#4fc3f7', borderRadius: 8, padding: 16, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  switchText: { color: '#4fc3f7', textAlign: 'center', fontSize: 14 },
});
