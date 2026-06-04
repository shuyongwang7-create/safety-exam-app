import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import KnowledgeTreeScreen from '../screens/KnowledgeTreeScreen';
import ExamScreen from '../screens/ExamScreen';
import RegulationScreen from '../screens/RegulationScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        const icons: Record<string, string> = { Home: 'home', KnowledgeTree: 'git-branch', Exam: 'create', Regulation: 'library', Profile: 'person' };
        return <Ionicons name={(focused ? icons[route.name] : `${icons[route.name]}-outline`) as any} size={size} color={color} />;
      },
      tabBarActiveTintColor: '#4fc3f7', tabBarInactiveTintColor: '#888',
      tabBarStyle: { backgroundColor: '#1a1a2e', borderTopColor: '#333' },
      headerStyle: { backgroundColor: '#1a1a2e' }, headerTintColor: '#fff',
    })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: '首页' }} />
      <Tab.Screen name="KnowledgeTree" component={KnowledgeTreeScreen} options={{ title: '知识树' }} />
      <Tab.Screen name="Exam" component={ExamScreen} options={{ title: '刷题' }} />
      <Tab.Screen name="Regulation" component={RegulationScreen} options={{ title: '法规库' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: '我的' }} />
    </Tab.Navigator>
  );
}
