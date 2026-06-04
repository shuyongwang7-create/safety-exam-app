import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import KnowledgeTreeScreen from '../screens/KnowledgeTreeScreen';
import ExamScreen from '../screens/ExamScreen';
import MockExamScreen from '../screens/MockExamScreen';
import RegulationScreen from '../screens/RegulationScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const ExamStack = createNativeStackNavigator();

function ExamStackScreen() {
  return (
    <ExamStack.Navigator screenOptions={{
      headerStyle: { backgroundColor: '#1E6FFF' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '600' },
    }}>
      <ExamStack.Screen name="ExamMain" component={ExamScreen} options={{ title: '刷题' }} />
      <ExamStack.Screen name="MockExam" component={MockExamScreen} options={{ title: '模拟考试', headerBackTitle: '返回' }} />
    </ExamStack.Navigator>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        const icons: Record<string, string> = { Home: 'home', KnowledgeTree: 'grid', Exam: 'document-text', Regulation: 'book', Profile: 'person' };
        return <Ionicons name={(focused ? icons[route.name] : `${icons[route.name]}-outline`) as any} size={22} color={color} />;
      },
      tabBarActiveTintColor: '#1E6FFF', tabBarInactiveTintColor: '#B0B0B8',
      tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#E8E8ED', height: 56, paddingBottom: 6 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      headerStyle: { backgroundColor: '#1E6FFF' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '600' },
    })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: '首页', headerShown: false }} />
      <Tab.Screen name="KnowledgeTree" component={KnowledgeTreeScreen} options={{ title: '知识树' }} />
      <Tab.Screen name="Exam" component={ExamStackScreen} options={{ title: '刷题', headerShown: false }} />
      <Tab.Screen name="Regulation" component={RegulationScreen} options={{ title: '法规库' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: '我的' }} />
    </Tab.Navigator>
  );
}
