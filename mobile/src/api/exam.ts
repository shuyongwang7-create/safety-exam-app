import apiClient from './client';
import type { DailyExam, SubmitResult, DashboardStats } from '../types';

export const examApi = {
  async getDailyExam() { const { data } = await apiClient.get<DailyExam>('/exam/daily'); return data; },
  async submitAnswer(questionId: number, userAnswer: string, sessionId: string, timeSpent?: number) {
    const { data } = await apiClient.post<SubmitResult>('/exam/submit', {
      question_id: questionId, user_answer: userAnswer, session_id: sessionId, time_spent: timeSpent, exam_mode: 'practice',
    });
    return data;
  },
  async getDashboard() { const { data } = await apiClient.get<DashboardStats>('/stats/dashboard'); return data; },
  async checkIn() { const { data } = await apiClient.post('/checkin'); return data; },
  async getMockExam() { const { data } = await apiClient.get('/exam/mock'); return data; },
  async submitMockExam(answers: Array<{question_id: number; user_answer: string; session_id: string; time_spent?: number; exam_mode: string}>) {
    const { data } = await apiClient.post('/exam/mock/submit-all', answers);
    return data;
  },
};
