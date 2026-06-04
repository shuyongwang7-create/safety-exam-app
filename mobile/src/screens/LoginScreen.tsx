import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function LoginScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const { login, register, loading } = useAuthStore();

  const handleSubmit = async () => {
    if (!phone || !password) { Alert.alert('提示', '请填写手机号和密码'); return; }
    if (isRegister && !nickname) { Alert.alert('提示', '请填写昵称'); return; }
    try {
      if (isRegister) await register(phone, password, nickname);
      else await login(phone, password);
    } catch (e: any) {
      Alert.alert('错误', e.response?.data?.detail || '操作失败，请重试');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📚 注安学习助手</Text>
      <Text style={styles.subtitle}>注册安全工程师 AI 智能学习平台</Text>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="手机号" placeholderTextColor="#666" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={11} />
        {isRegister && <TextInput style={styles.input} placeholder="昵称" placeholderTextColor="#666" value={nickname} onChangeText={setNickname} maxLength={20} />}
        <TextInput style={styles.input} placeholder="密码" placeholderTextColor="#666" value={password} onChangeText={setPassword} secureTextEntry />
        <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.btnText}>{isRegister ? '注册' : '登录'}</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsRegister(!isRegister)} style={{ alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: '#4fc3f7', fontSize: 14 }}>{isRegister ? '已有账号？去登录' : '没有账号？去注册'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a', justifyContent: 'center', padding: 30 },
  title: { color: '#4fc3f7', fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#888', fontSize: 14, textAlign: 'center', marginBottom: 40 },
  form: { gap: 14 },
  input: { backgroundColor: '#1a1a2e', color: '#fff', padding: 16, borderRadius: 10, fontSize: 16, borderWidth: 1, borderColor: '#333' },
  btn: { backgroundColor: '#4fc3f7', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#000', fontSize: 18, fontWeight: 'bold' },
});
