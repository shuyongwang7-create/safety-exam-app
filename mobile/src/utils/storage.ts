import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_info';

export const storage = {
  async setToken(token: string) { await AsyncStorage.setItem(TOKEN_KEY, token); },
  async getToken(): Promise<string | null> { return AsyncStorage.getItem(TOKEN_KEY); },
  async removeToken() { await AsyncStorage.removeItem(TOKEN_KEY); },
  async setUser(user: object) { await AsyncStorage.setItem(USER_KEY, JSON.stringify(user)); },
  async getUser<T>(): Promise<T | null> {
    const json = await AsyncStorage.getItem(USER_KEY);
    return json ? JSON.parse(json) : null;
  },
  async removeUser() { await AsyncStorage.removeItem(USER_KEY); },
  async clear() { await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]); },
};
