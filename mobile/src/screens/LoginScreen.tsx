import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function LoginScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const { login, register, loading } = useAuthStore();

  const handleSubmit = async () => {
    setError('');
    if (!phone || phone.length < 11) { setError('请输入正确的手机号'); return; }
    if (!password || password.length < 6) { setError('密码至少6位'); return; }
    if (isRegister && !nickname) { setError('请输入昵称'); return; }
    try {
      if (isRegister) await register(phone, password, nickname);
      else await login(phone, password);
    } catch (e: any) {
      setError(e?.response?.data?.detail || e?.message || '操作失败，请重试');
    }
  };

  return (
    <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={s.container}>
        <View style={s.header}>
          <Text style={s.logo}>📚</Text>
          <Text style={s.title}>注安学习助手</Text>
          <Text style={s.subtitle}>注册安全工程师 · AI 智能备考平台</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>{isRegister ? '创建账号' : '账号登录'}</Text>

          <Text style={s.label}>手机号</Text>
          <TextInput style={s.input} placeholder="请输入手机号" placeholderTextColor="#bbb"
            value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={11} />

          {isRegister && <>
            <Text style={s.label}>昵称</Text>
            <TextInput style={s.input} placeholder="请输入昵称" placeholderTextColor="#bbb"
              value={nickname} onChangeText={setNickname} maxLength={20} />
          </>}

          <Text style={s.label}>密码</Text>
          <TextInput style={s.input} placeholder="请输入密码（至少6位）" placeholderTextColor="#bbb"
            value={password} onChangeText={setPassword} secureTextEntry />

          {error !== '' && <Text style={s.error}>{error}</Text>}

          <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleSubmit} disabled={loading} activeOpacity={0.8}>
            {loading ? <ActivityIndicator color="#fff" /> :
              <Text style={s.btnText}>{isRegister ? '注册' : '登录'}</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setIsRegister(!isRegister); setError(''); }} style={s.switch}>
            <Text style={s.switchText}>{isRegister ? '已有账号？去登录' : '没有账号？去注册'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#1E6FFF' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 56, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', marginBottom: 6 },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  cardTitle: { fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 4 },
  input: { backgroundColor: '#F5F6FA', borderRadius: 10, padding: 14, fontSize: 16, color: '#1A1A2E',
    borderWidth: 1, borderColor: '#E8E8ED', marginBottom: 14 },
  error: { color: '#FF3B30', fontSize: 13, textAlign: 'center', marginBottom: 8 },
  btn: { backgroundColor: '#1E6FFF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 6 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  switch: { alignItems: 'center', marginTop: 18 },
  switchText: { color: '#1E6FFF', fontSize: 14 },
});
