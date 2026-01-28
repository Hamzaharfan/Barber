export type CategoryId = 'safety' | 'skills' | 'tools' | 'products' | 'mock' | 'practice';

export interface Question {
  id: string | number; // Updated to support Firestore String IDs
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  category: CategoryId;
}

export interface QuizState {
  isActive: boolean;
  mode: CategoryId;
  questions: Question[];
  currentIndex: number;
  score: number;
  showResult: boolean;
  timeLeft?: number; // In seconds, for mock exam
  answers: { [questionId: string]: string }; // Updated key to string
}

export interface CategoryInfo {
  id: CategoryId;
  title: string;
  description: string;
  icon: string;
  color: string;
}

export interface User {
  id: string | number; // Updated to support Firestore String IDs
  firstName: string;
  lastName: string;
  city: string;
  email: string;
  password?: string; // Stored for mock authentication
  joinDate: string;
  lastScore: number;
  status: 'active' | 'banned'; // 'banned' prevents login
  role: 'user' | 'admin';
}