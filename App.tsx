import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Scissors, 
  Zap, 
  FlaskConical, 
  GraduationCap, 
  ChevronLeft, 
  Timer, 
  Award, 
  RefreshCcw, 
  CheckCircle2, 
  XCircle,
  Home,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  BookOpen,
  Users,
  Plus,
  Save,
  LogOut,
  Trash2,
  LayoutDashboard,
  Crown,
  Sparkles,
  Star,
  UserPlus,
  MapPin,
  Calendar,
  UserX,
  UserCheck,
  ShieldAlert,
  AlertTriangle,
  Pencil,
  Database,
  RotateCcw,
  Sun,
  Moon
} from 'lucide-react';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc,
  writeBatch
} from "firebase/firestore";

import { db } from './firebase'; // Import db from the new file
import { questions as initialQuestions } from './data/questions';
import { CategoryId, CategoryInfo, Question, QuizState, User } from './types';

// Categories Configuration
const CATEGORIES: CategoryInfo[] = [
  {
    id: 'safety',
    title: 'السلامة والصحة',
    description: 'أساسيات التعقيم والوقاية المهنية',
    icon: 'shield',
    color: 'from-emerald-500 to-emerald-700'
  },
  {
    id: 'skills',
    title: 'فنون القص والتدرج',
    description: 'تقنيات الـ Fade والتعامل مع الشعر',
    icon: 'scissors',
    color: 'from-blue-500 to-blue-700'
  },
  {
    id: 'tools',
    title: 'أدوات المحترف',
    description: 'احتراف الماكينات، المقصات والسشوار',
    icon: 'zap',
    color: 'from-amber-500 to-amber-700'
  },
  {
    id: 'products',
    title: 'علوم الشعر والمنتجات',
    description: 'كيمياء الشعر ومستحضرات العناية',
    icon: 'flask',
    color: 'from-purple-500 to-purple-700'
  },
];

// Mock Users Data for Seeding
const MOCK_USERS_SEED: Omit<User, 'id'>[] = [
  { 
    firstName: 'مسؤول', 
    lastName: 'النظام', 
    city: 'الرياض',
    email: 'admin@barber.com', 
    password: 'admin123', 
    joinDate: '2023-10-01', 
    lastScore: 100, 
    status: 'active',
    role: 'admin'
  },
  { 
    firstName: 'أحمد', 
    lastName: 'محمد', 
    city: 'جدة',
    email: 'ahmed@example.com', 
    password: '123',
    joinDate: '2023-10-05', 
    lastScore: 85, 
    status: 'active',
    role: 'user' 
  },
  { 
    firstName: 'سارة', 
    lastName: 'علي', 
    city: 'الدمام',
    email: 'sara@example.com', 
    password: '123',
    joinDate: '2023-10-12', 
    lastScore: 92, 
    status: 'active',
    role: 'user' 
  }
];

const MOCK_EXAM_TIME = 25 * 60;
const MOCK_QUESTION_COUNT = 30;

function App() {
  const [view, setView] = useState<'home' | 'login' | 'register' | 'admin-dashboard' | 'menu' | 'quiz'>('home');
  const [adminTab, setAdminTab] = useState<'users' | 'questions' | 'add-question' | 'database'>('users');
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme ? JSON.parse(savedTheme) : true;
  });

  // Data State
  const [questionsList, setQuestionsList] = useState<Question[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Loading State
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration Form State
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // New/Edit Question Form State
  const [editingQuestionId, setEditingQuestionId] = useState<string | number | null>(null);
  const [newQuestion, setNewQuestion] = useState<Partial<Question>>({
    options: { A: '', B: '', C: '', D: '' },
    category: 'safety',
    correctAnswer: 'A'
  });

  // Quiz State
  const [quizState, setQuizState] = useState<QuizState>({
    isActive: false,
    mode: 'safety',
    questions: [],
    currentIndex: 0,
    score: 0,
    showResult: false,
    answers: {}
  });

  // Confirmation Modal State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: 'DELETE_USER' | 'TOGGLE_STATUS' | 'TOGGLE_ROLE' | 'DELETE_QUESTION' | 'SAVE_QUESTION';
    title: string;
    message: string;
    payload: any;
  }>({
    isOpen: false,
    type: 'DELETE_USER',
    title: '',
    message: '',
    payload: null
  });

  // --- Theme Effect ---
  useEffect(() => {
    localStorage.setItem('theme', JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // --- Initial Data Fetching from Firestore ---
  useEffect(() => {
    const loadData = async () => {
      setIsLoadingData(true);
      try {
        // Load Users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        let loadedUsers: User[] = [];
        
        if (usersSnapshot.empty) {
            // Seed initial users if empty
            const batch = writeBatch(db);
            const seededUsers = MOCK_USERS_SEED.map((u, i) => {
                const id = `seed_${i}`;
                const userWithId = { ...u, id };
                const ref = doc(db, 'users', id);
                batch.set(ref, userWithId);
                return userWithId as User;
            });
            await batch.commit();
            loadedUsers = seededUsers;
        } else {
            loadedUsers = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
        }
        setUsersList(loadedUsers);

        // Load Questions
        const questionsSnapshot = await getDocs(collection(db, 'questions'));
        let loadedQuestions: Question[] = [];

        if (questionsSnapshot.empty) {
            // Seed initial questions if empty
            const batch = writeBatch(db);
            loadedQuestions = initialQuestions.map(q => {
                const id = String(q.id); // Ensure ID is string
                const qWithId = { ...q, id };
                const ref = doc(db, 'questions', id);
                batch.set(ref, qWithId);
                return qWithId;
            });
            await batch.commit();
        } else {
            loadedQuestions = questionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Question));
        }
        setQuestionsList(loadedQuestions);

      } catch (error) {
          console.error("Error loading data from Firebase:", error);
          alert("حدث خطأ في الاتصال بقاعدة البيانات. سيتم العمل بوضع غير متصل مؤقتاً.");
          // Fallback to local data to prevent white screen
          setUsersList(MOCK_USERS_SEED.map((u, i) => ({ ...u, id: `local_${i}` })));
          setQuestionsList(initialQuestions);
      } finally {
          setIsLoadingData(false);
      }
    };

    loadData();
  }, []);

  const getIcon = (name: string, size = 24, className="") => {
    switch (name) {
      case 'shield': return <ShieldCheck size={size} className={className} />;
      case 'scissors': return <Scissors size={size} className={className} />;
      case 'zap': return <Zap size={size} className={className} />;
      case 'flask': return <FlaskConical size={size} className={className} />;
      default: return <ShieldCheck size={size} className={className} />;
    }
  };

  // --- Auth Handlers ---

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    
    // Simulate network delay for UX
    await new Promise(resolve => setTimeout(resolve, 800));
    
    try {
        const normalizedEmail = email.trim().toLowerCase();
        // Since we loaded users into state, we can check locally for this simple app
        // In a real app with Auth, we would use signInWithEmailAndPassword
        const user = usersList.find(u => u.email.toLowerCase() === normalizedEmail);
        
        if (user) {
            if (user.password === password) {
                 if (user.status === 'banned') {
                    alert('عذراً، تم حظر حسابك من قبل المسؤول. لا يمكنك الدخول.');
                    setIsLoggingIn(false);
                    return;
                 }
                 setCurrentUser(user);
                 if (user.role === 'admin') {
                   setView('admin-dashboard');
                 } else {
                   setView('menu');
                 }
            } else {
                alert('كلمة المرور غير صحيحة');
            }
        } else {
            alert('البريد الإلكتروني غير مسجل');
        }
    } catch (error) {
        console.error("Login Error:", error);
        alert("حدث خطأ أثناء تسجيل الدخول");
    } finally {
        setIsLoggingIn(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);

    if (!regFirstName || !regLastName || !regCity || !regEmail || !regPassword) {
      alert('يرجى ملء جميع الحقول');
      setIsLoggingIn(false);
      return;
    }

    const emailExists = usersList.some(u => u.email.toLowerCase() === regEmail.trim().toLowerCase());
    if (emailExists) {
        alert('البريد الإلكتروني مسجل مسبقاً');
        setIsLoggingIn(false);
        return;
    }

    try {
      const today = new Date().toISOString().split('T')[0];
      const newId = 'user_' + Date.now();
      
      const newUser: User = {
        id: newId,
        firstName: regFirstName,
        lastName: regLastName,
        city: regCity,
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        joinDate: today,
        lastScore: 0,
        status: 'active',
        role: 'user'
      };

      // Save to Firestore
      await setDoc(doc(db, 'users', newId), newUser);
      
      // Update local state
      setUsersList(prev => [...prev, newUser]);
      setCurrentUser(newUser);
      setView('menu');
      
      // Reset form
      setRegFirstName('');
      setRegLastName('');
      setRegCity('');
      setRegEmail('');
      setRegPassword('');
    } catch (error) {
        console.error("Register Error:", error);
        alert("حدث خطأ أثناء إنشاء الحساب في قاعدة البيانات");
    } finally {
        setIsLoggingIn(false);
    }
  };

  // --- Confirmation & Actions Logic ---

  const triggerConfirm = (type: typeof confirmDialog.type, title: string, message: string, payload: any) => {
    setConfirmDialog({ isOpen: true, type, title, message, payload });
  };

  const closeConfirm = () => {
    setConfirmDialog(prev => ({ ...prev, isOpen: false }));
  };

  const handleConfirmAction = async () => {
    const { type, payload } = confirmDialog;
    
    try {
        switch (type) {
            case 'DELETE_USER': {
                await deleteDoc(doc(db, 'users', String(payload)));
                setUsersList(prev => prev.filter(u => u.id !== payload));
                setSelectedUser(null);
                break;
            }
            case 'TOGGLE_STATUS': {
                const userToUpdate = usersList.find(u => u.id === payload);
                if (userToUpdate) {
                    const newStatus = userToUpdate.status === 'active' ? 'banned' : 'active';
                    await updateDoc(doc(db, 'users', String(payload)), { status: newStatus });
                    
                    const updatedList = usersList.map(u => u.id === payload ? { ...u, status: newStatus } : u) as User[];
                    setUsersList(updatedList);
                    
                    if (selectedUser?.id === payload) {
                        setSelectedUser({ ...selectedUser, status: newStatus } as User);
                    }
                }
                break;
            }
            case 'TOGGLE_ROLE': {
                const userToUpdate = usersList.find(u => u.id === payload);
                if (userToUpdate) {
                    const newRole = userToUpdate.role === 'admin' ? 'user' : 'admin';
                    await updateDoc(doc(db, 'users', String(payload)), { role: newRole });
                    
                    const updatedList = usersList.map(u => u.id === payload ? { ...u, role: newRole } : u) as User[];
                    setUsersList(updatedList);

                    if (selectedUser?.id === payload) {
                        setSelectedUser({ ...selectedUser, role: newRole } as User);
                    }
                }
                break;
            }
            case 'DELETE_QUESTION': {
                await deleteDoc(doc(db, 'questions', String(payload)));
                setQuestionsList(prev => prev.filter(q => q.id !== payload));
                break;
            }
            case 'SAVE_QUESTION':
                await handleSaveQuestionData();
                break;
        }
    } catch (error) {
        console.error("Action Error:", error);
        alert("فشلت العملية، يرجى المحاولة مرة أخرى.");
    }
    
    closeConfirm();
  };

  // --- Admin User Actions Wrappers ---

  const requestToggleUserStatus = (user: User) => {
    if (user.id === currentUser?.id) { alert('لا يمكنك حظر نفسك!'); return; }
    const action = user.status === 'active' ? 'حظر' : 'فك حظر';
    triggerConfirm('TOGGLE_STATUS', `تأكيد ${action} المستخدم`, `هل أنت متأكد من رغبتك في ${action} المستخدم ${user.firstName}؟`, user.id);
  };

  const requestToggleUserRole = (user: User) => {
    if (user.id === currentUser?.id) { alert('لا يمكنك تغيير صلاحياتك بنفسك!'); return; }
    const action = user.role === 'admin' ? 'إزالة صلاحيات المسؤول' : 'تعيين كمسؤول';
    triggerConfirm('TOGGLE_ROLE', 'تغيير الصلاحيات', `هل أنت متأكد من ${action} للمستخدم ${user.firstName}؟`, user.id);
  };

  const requestDeleteUser = (user: User) => {
    if (user.id === currentUser?.id) { alert('لا يمكنك حذف حسابك من هنا!'); return; }
    triggerConfirm('DELETE_USER', 'حذف المستخدم', `تحذير: هذا الإجراء لا يمكن التراجع عنه. هل أنت متأكد من حذف المستخدم ${user.firstName} نهائياً؟`, user.id);
  };

  // --- Question Management ---

  const requestAddOrUpdateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.question || !newQuestion.options?.A || !newQuestion.options?.B) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }
    const action = editingQuestionId ? 'تعديل' : 'إضافة';
    triggerConfirm('SAVE_QUESTION', `حفظ ${action} السؤال`, `هل أنت متأكد من حفظ البيانات؟`, null);
  };

  const handleSaveQuestionData = async () => {
    const qData = {
        question: newQuestion.question!,
        options: newQuestion.options as any,
        correctAnswer: newQuestion.correctAnswer as any,
        category: newQuestion.category as any
    };

    if (editingQuestionId) {
        // Update existing in Firestore
        await updateDoc(doc(db, 'questions', String(editingQuestionId)), qData);
        // Update local state
        setQuestionsList(prev => prev.map(q => q.id === editingQuestionId ? { ...q, ...qData } : q));
        setAdminTab('questions');
    } else {
        // Add new to Firestore
        const newId = 'q_' + Date.now();
        const newQ: Question = { 
            id: newId, 
            ...qData 
        };
        await setDoc(doc(db, 'questions', newId), newQ);
        
        // Update local state
        setQuestionsList(prev => [...prev, newQ]);
        
        alert('تم إضافة السؤال بنجاح!');
        // Keep on form but clear it
        setNewQuestion({ options: { A: '', B: '', C: '', D: '' }, category: 'safety', correctAnswer: 'A', question: '' });
    }
  };

  const startEditQuestion = (question: Question) => {
    setNewQuestion({ ...question });
    setEditingQuestionId(question.id);
    setAdminTab('add-question');
  };

  const requestDeleteQuestion = (id: string | number) => {
    triggerConfirm('DELETE_QUESTION', 'حذف السؤال', 'هل أنت متأكد من حذف هذا السؤال من قاعدة البيانات؟', id);
  };

  const resetQuestionForm = () => {
    setNewQuestion({ options: { A: '', B: '', C: '', D: '' }, category: 'safety', correctAnswer: 'A', question: '' });
    setEditingQuestionId(null);
  };
  
  // --- Quiz Functions ---

  const startQuiz = (mode: CategoryId) => {
    let quizQuestions: Question[] = [];
    if (mode === 'mock') {
      const shuffled = [...questionsList].sort(() => 0.5 - Math.random());
      quizQuestions = shuffled.slice(0, MOCK_QUESTION_COUNT);
    } else if (mode === 'practice') {
      quizQuestions = [...questionsList];
    } else {
      quizQuestions = questionsList.filter(q => q.category === mode); 
    }
    setQuizState({
      isActive: true,
      mode,
      questions: quizQuestions,
      currentIndex: 0,
      score: 0,
      showResult: false,
      timeLeft: mode === 'mock' ? MOCK_EXAM_TIME : undefined,
      answers: {}
    });
    setView('quiz');
  };

  useEffect(() => {
    let timer: any;
    if (quizState.isActive && quizState.mode === 'mock' && !quizState.showResult && (quizState.timeLeft || 0) > 0) {
      timer = setInterval(() => {
        setQuizState(prev => {
            if((prev.timeLeft || 0) <= 1) {
                return { ...prev, showResult: true, timeLeft: 0 };
            }
            return { ...prev, timeLeft: (prev.timeLeft || 0) - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [quizState.isActive, quizState.mode, quizState.showResult, quizState.timeLeft]);

  const handleAnswer = (optionKey: string) => {
    const currentQuestion = quizState.questions[quizState.currentIndex];
    
    // Prevent re-answering
    if (quizState.answers[String(currentQuestion.id)]) return;

    const isCorrect = optionKey === currentQuestion.correctAnswer;
    setQuizState(prev => {
        const newScore = isCorrect ? prev.score + 1 : prev.score;
        const newAnswers = { ...prev.answers, [String(currentQuestion.id)]: optionKey };
        return { ...prev, score: newScore, answers: newAnswers };
    });
  };

  const nextQuestion = () => {
    setQuizState(prev => {
        const isLast = prev.currentIndex === prev.questions.length - 1;
        if (isLast) { return { ...prev, showResult: true }; }
        return { ...prev, currentIndex: prev.currentIndex + 1 };
    });
  };
  
  const prevQuestion = () => {
    setQuizState(prev => {
        if (prev.currentIndex === 0) return prev;
        return { ...prev, currentIndex: prev.currentIndex - 1 };
    });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- Common Components ---
  const Background = () => (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div className="absolute inset-0 bg-barber-pattern"></div>
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-900/20 rounded-full blur-[100px]"></div>
    </div>
  );

  const Logo = ({ large = false }: { large?: boolean }) => (
    <div className={`relative flex items-center justify-center ${large ? 'w-32 h-32 mb-8' : 'w-16 h-16 mb-4'} mx-auto`}>
       <div className="absolute inset-0 border-2 border-amber-500/30 rounded-full animate-pulse"></div>
       <div className={`absolute inset-2 border border-amber-500/50 rounded-full`}></div>
       <div className={`${large ? 'p-6' : 'p-3'} bg-gradient-to-br from-slate-100 to-white dark:from-slate-800 dark:to-black rounded-full shadow-2xl gold-glow relative z-10`}>
          <Scissors className="text-amber-500" size={large ? 48 : 24} />
       </div>
       {large && <div className="absolute -top-2 -right-2 text-amber-400 animate-float"><Sparkles size={24} /></div>}
    </div>
  );

  const ThemeToggle = () => (
    <button
        onClick={toggleTheme}
        className="p-2 rounded-xl bg-white/10 hover:bg-black/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 transition-colors border border-slate-200 dark:border-white/10"
        title={isDarkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
    >
        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
  
  // Confirmation Modal Component
  const ConfirmationModal = () => {
      if (!confirmDialog.isOpen) return null;
      return (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                  <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-amber-500/10 rounded-full text-amber-500">
                          <AlertTriangle size={24} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">{confirmDialog.title}</h3>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
                      {confirmDialog.message}
                  </p>
                  <div className="flex gap-3">
                      <button onClick={closeConfirm} className="flex-1 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-white font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                          إلغاء
                      </button>
                      <button onClick={handleConfirmAction} className="flex-1 py-3 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-500 transition-colors shadow-lg shadow-amber-900/20">
                          تأكيد
                      </button>
                  </div>
              </div>
          </div>
      );
  };

  // --- Main Render ---
  return (
    <div className="min-h-screen font-sans selection:bg-amber-500/30 selection:text-amber-800 dark:selection:text-amber-200 relative overflow-x-hidden" dir="rtl">
      <Background />
      
      {/* Header / Nav (if logged in) */}
      {(view === 'menu' || view === 'admin-dashboard' || view === 'quiz') && (
        <nav className="relative z-10 px-6 py-4 flex justify-between items-center border-b border-slate-200 dark:border-white/5 backdrop-blur-md bg-white/70 dark:bg-black/20">
          <div className="flex items-center gap-3" onClick={() => setView('menu')}>
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-700 rounded-xl flex items-center justify-center shadow-lg shadow-amber-900/20 cursor-pointer">
              <Scissors className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-500 dark:from-white dark:to-slate-400 bg-clip-text text-transparent hidden sm:block cursor-pointer">
              أكاديمية الحلاقة
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {currentUser && (
              <div className="flex items-center gap-3 pl-4 border-l border-slate-300 dark:border-white/10">
                 <div className="text-left hidden sm:block">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{currentUser.firstName}</p>
                    <p className="text-xs text-amber-600 dark:text-amber-500">{currentUser.role === 'admin' ? 'مسؤول النظام' : 'عضو متدرب'}</p>
                 </div>
                 <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-300">
                    <Users size={20} />
                 </div>
              </div>
            )}
            <button 
              onClick={() => { setCurrentUser(null); setView('home'); }}
              className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
              title="تسجيل الخروج"
            >
              <LogOut size={20} />
            </button>
          </div>
        </nav>
      )}

      {/* Views */}
      <main className="relative z-10 container mx-auto px-4 py-8">
        
        {/* HOME VIEW */}
        {view === 'home' && (
          <div className="flex flex-col items-center justify-center min-h-[80vh] text-center max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700 relative">
            <div className="absolute top-0 left-0">
               <ThemeToggle />
            </div>
            <Logo large />
            <h1 className="text-5xl md:text-6xl font-black text-slate-900 dark:text-white mb-6 tracking-tight">
              احترف مهنة <span className="text-amber-500">الحلاقة</span>
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-400 mb-10 leading-relaxed max-w-lg">
              منصتك الأولى لتعلم فنون الحلاقة، اختبار مهاراتك، والحصول على شهادة معتمدة.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
              <button 
                onClick={() => setView('login')}
                className="flex-1 py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-amber-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                تسجيل الدخول
              </button>
              <button 
                onClick={() => setView('register')}
                className="flex-1 py-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-2xl font-bold text-lg border border-slate-200 dark:border-slate-700 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                حساب جديد
              </button>
            </div>
          </div>
        )}

        {/* LOGIN VIEW */}
        {view === 'login' && (
          <div className="max-w-md mx-auto mt-10">
            <div className="flex justify-between items-center mb-6">
                <button onClick={() => setView('home')} className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <ChevronLeft size={20} />
                    <span>العودة للرئيسية</span>
                </button>
                <ThemeToggle />
            </div>
            
            <div className="bg-white/80 dark:bg-slate-900/50 backdrop-blur-xl border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">مرحباً بعودتك</h2>
                <p className="text-slate-500 dark:text-slate-400">سجل دخولك للمتابعة</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">البريد الإلكتروني</label>
                  <div className="relative">
                    <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={20} />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pr-12 pl-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                      placeholder="name@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">كلمة المرور</label>
                  <div className="relative">
                    <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={20} />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pr-12 pl-12 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                      placeholder="••••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={isLoggingIn}
                  className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-amber-900/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoggingIn ? <Loader2 className="animate-spin" /> : 'دخول'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* REGISTER VIEW */}
        {view === 'register' && (
           <div className="max-w-md mx-auto mt-4">
            <div className="flex justify-between items-center mb-6">
                <button onClick={() => setView('home')} className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                    <ChevronLeft size={20} />
                    <span>العودة للرئيسية</span>
                </button>
                <ThemeToggle />
            </div>
            <div className="bg-white/80 dark:bg-slate-900/50 backdrop-blur-xl border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">إنشاء حساب</h2>
                <p className="text-slate-500 dark:text-slate-400">انضم إلينا وابدأ رحلة الاحتراف</p>
              </div>
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">الاسم الأول</label>
                    <input 
                      type="text" 
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">الاسم الأخير</label>
                    <input 
                      type="text" 
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">المدينة</label>
                    <input 
                      type="text" 
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                    />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">البريد الإلكتروني</label>
                  <input 
                    type="email" 
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">كلمة المرور</label>
                  <input 
                    type="password" 
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={isLoggingIn}
                  className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-amber-900/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 mt-4"
                >
                  {isLoggingIn ? <Loader2 className="animate-spin mx-auto" /> : 'إنشاء الحساب'}
                </button>
              </form>
            </div>
           </div>
        )}

        {/* MENU / DASHBOARD */}
        {view === 'menu' && (
          <div className="max-w-5xl mx-auto animate-in fade-in duration-500">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">اختر مسارك التعليمي</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                مجموعة متكاملة من الاختبارات والمواد التعليمية المصممة لرفع مستواك المهني في عالم الحلاقة
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
              {CATEGORIES.map((cat) => (
                <div 
                  key={cat.id}
                  onClick={() => startQuiz(cat.id)}
                  className="group relative bg-white/60 dark:bg-slate-900/40 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-3xl p-6 hover:border-amber-500/50 transition-all cursor-pointer overflow-hidden hover:shadow-2xl hover:shadow-amber-900/10"
                >
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${cat.color} opacity-10 rounded-bl-[100px] transition-all group-hover:scale-150 duration-700`}></div>
                  <div className="relative z-10 flex items-start gap-6">
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                      {getIcon(cat.icon, 32, "text-white")}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">{cat.title}</h3>
                      <p className="text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-300 transition-colors">{cat.description}</p>
                    </div>
                    <div className="self-center">
                       <ChevronLeft className="text-slate-400 dark:text-slate-600 group-hover:text-amber-500 transition-colors transform group-hover:-translate-x-2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <button onClick={() => startQuiz('mock')} className="bg-gradient-to-r from-slate-100 to-white dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 p-6 rounded-2xl flex items-center justify-between group hover:border-amber-500/30 transition-all">
                  <div className="flex items-center gap-4">
                     <div className="p-3 bg-indigo-500/20 rounded-xl text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                        <Timer size={24} />
                     </div>
                     <div className="text-right">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white">الاختبار التجريبي الشامل</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">محاكاة للاختبار الحقيقي بوقت محدد</p>
                     </div>
                  </div>
               </button>
               <button onClick={() => startQuiz('practice')} className="bg-gradient-to-r from-slate-100 to-white dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 p-6 rounded-2xl flex items-center justify-between group hover:border-amber-500/30 transition-all">
                  <div className="flex items-center gap-4">
                     <div className="p-3 bg-emerald-500/20 rounded-xl text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                        <BookOpen size={24} />
                     </div>
                     <div className="text-right">
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white">بنك الأسئلة الشامل</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">تصفح جميع الأسئلة للمراجعة</p>
                     </div>
                  </div>
               </button>
            </div>
            
            {currentUser?.role === 'admin' && (
                <div className="mt-8 flex justify-center">
                    <button 
                        onClick={() => setView('admin-dashboard')} 
                        className="flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-700 transition-colors"
                    >
                        <LayoutDashboard size={20} />
                        <span>لوحة تحكم المسؤول</span>
                    </button>
                </div>
            )}
          </div>
        )}
        
        {/* QUIZ VIEW */}
        {view === 'quiz' && quizState.isActive && (
            <div className="max-w-4xl mx-auto">
               {!quizState.showResult ? (
                   <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                      {/* Quiz Header */}
                      <div className="flex items-center justify-between mb-8">
                         <div className="flex items-center gap-4">
                            <button onClick={() => setView('menu')} className="p-2 hover:bg-black/5 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
                                <LogOut size={20} className="rotate-180" />
                            </button>
                            <div>
                               <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                                 {quizState.mode === 'mock' ? 'اختبار تجريبي' : 
                                  quizState.mode === 'practice' ? 'تدريب شامل' :
                                  CATEGORIES.find(c => c.id === quizState.mode)?.title}
                               </h2>
                               <p className="text-slate-600 dark:text-slate-400 text-sm">
                                  السؤال {quizState.currentIndex + 1} من {quizState.questions.length}
                               </p>
                            </div>
                         </div>
                         {quizState.mode === 'mock' && (
                             <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${ (quizState.timeLeft || 0) < 60 ? 'bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400' } font-mono text-xl`}>
                                 <Timer size={20} />
                                 {formatTime(quizState.timeLeft || 0)}
                             </div>
                         )}
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full mb-8 overflow-hidden">
                          <div 
                             className="h-full bg-amber-500 transition-all duration-500 ease-out"
                             style={{ width: `${((quizState.currentIndex + 1) / quizState.questions.length) * 100}%` }}
                          ></div>
                      </div>

                      {/* Question Card */}
                      <div className="bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 mb-8 shadow-2xl relative overflow-hidden">
                          <div className="relative z-10">
                              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-8 leading-relaxed">
                                  {quizState.questions[quizState.currentIndex]?.question}
                              </h3>
                              
                              <div className="grid gap-4">
                                  {Object.entries(quizState.questions[quizState.currentIndex]?.options || {}).map(([key, value]) => {
                                      const currentQuestion = quizState.questions[quizState.currentIndex];
                                      const userAnswer = quizState.answers[String(currentQuestion.id)];
                                      const isAnswered = !!userAnswer;
                                      
                                      const isSelected = userAnswer === key;
                                      const isCorrect = currentQuestion.correctAnswer === key;
                                      
                                      // Styles logic
                                      let buttonStyle = "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800";
                                      let icon = null;

                                      if (isAnswered) {
                                           if (isSelected && isCorrect) {
                                               // User selected this, and it is right
                                               buttonStyle = "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
                                               icon = <CheckCircle2 size={18} />;
                                           } else if (isSelected && !isCorrect) {
                                               // User selected this, and it is WRONG
                                               buttonStyle = "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400";
                                               icon = <XCircle size={18} />;
                                           } else if (!isSelected && isCorrect) {
                                               // User didn't select this, but it WAS the right answer (show correction)
                                               buttonStyle = "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
                                               icon = <CheckCircle2 size={18} />;
                                           } else {
                                               // Not selected, not the answer
                                               buttonStyle = "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 text-slate-400 dark:text-slate-500 opacity-50";
                                           }
                                      } else if (isSelected) {
                                           // Fallback (shouldn't really happen with current logic)
                                           buttonStyle = "border-amber-500 bg-amber-500/10 text-slate-900 dark:text-white";
                                      }

                                      return (
                                          <button
                                              key={key}
                                              onClick={() => handleAnswer(key)}
                                              disabled={isAnswered}
                                              className={`w-full text-right p-6 rounded-2xl border-2 transition-all duration-200 flex items-center justify-between group ${buttonStyle}`}
                                          >
                                              <span className="text-lg font-medium">{value}</span>
                                              {icon && (
                                                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                                                      isCorrect ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-red-500 bg-red-500 text-white'
                                                  }`}>
                                                      {isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                                                  </div>
                                              )}
                                              {!isAnswered && (
                                                <div className="w-6 h-6 rounded-full border-2 border-slate-300 dark:border-slate-700 group-hover:border-slate-500 dark:group-hover:border-slate-500"></div>
                                              )}
                                          </button>
                                      );
                                  })}
                              </div>
                          </div>
                      </div>

                      {/* Controls */}
                      <div className="flex justify-between items-center">
                          <button 
                              onClick={prevQuestion}
                              disabled={quizState.currentIndex === 0}
                              className="px-6 py-3 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold"
                          >
                              السابق
                          </button>
                          
                          <button 
                              onClick={nextQuestion}
                              className="px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-black rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors shadow-lg hover:shadow-amber-500/20 flex items-center gap-2"
                          >
                              {quizState.currentIndex === quizState.questions.length - 1 ? 'إنهاء الاختبار' : 'التالي'}
                              <ChevronLeft size={20} />
                          </button>
                      </div>

                   </div>
               ) : (
                   /* Results View */
                   <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center max-w-2xl mx-auto shadow-2xl animate-in zoom-in-95 duration-500">
                       <div className="w-24 h-24 bg-gradient-to-br from-amber-400 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-orange-500/30">
                           <Award size={48} className="text-white" />
                       </div>
                       
                       <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">اكتمل الاختبار!</h2>
                       <p className="text-slate-600 dark:text-slate-400 mb-8">إليك ملخص أداءك في هذا الاختبار</p>
                       
                       <div className="flex justify-center gap-8 mb-10">
                           <div className="text-center">
                               <div className="text-5xl font-black text-amber-500 mb-2">{quizState.score}</div>
                               <div className="text-sm text-slate-500 dark:text-slate-400 uppercase tracking-wider">النتيجة</div>
                           </div>
                           <div className="w-px bg-slate-300 dark:bg-slate-700"></div>
                           <div className="text-center">
                               <div className="text-5xl font-black text-slate-800 dark:text-slate-300 mb-2">{Math.round((quizState.score / quizState.questions.length) * 100)}%</div>
                               <div className="text-sm text-slate-500 dark:text-slate-400 uppercase tracking-wider">النسبة</div>
                           </div>
                       </div>
                       
                       <div className="flex gap-4 justify-center">
                           <button onClick={() => setView('menu')} className="px-8 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl font-bold transition-colors">
                               القائمة الرئيسية
                           </button>
                           <button onClick={() => startQuiz(quizState.mode)} className="px-8 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold shadow-lg shadow-amber-900/20 transition-colors flex items-center gap-2">
                               <RefreshCcw size={20} />
                               إعادة الاختبار
                           </button>
                       </div>
                   </div>
               )}
            </div>
        )}

        {/* ADMIN DASHBOARD */}
        {view === 'admin-dashboard' && currentUser?.role === 'admin' && (
            <div className="animate-in fade-in duration-500">
                <div className="flex items-center gap-4 mb-8">
                    <button onClick={() => setView('menu')} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                        <ChevronLeft className="text-slate-900 dark:text-white" />
                    </button>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">لوحة التحكم</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Sidebar */}
                    <div className="md:col-span-1 space-y-2">
                        <button 
                            onClick={() => setAdminTab('users')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${adminTab === 'users' ? 'bg-amber-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'}`}
                        >
                            <Users size={20} />
                            <span>المستخدمين</span>
                        </button>
                        <button 
                            onClick={() => setAdminTab('questions')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${adminTab === 'questions' ? 'bg-amber-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'}`}
                        >
                            <Database size={20} />
                            <span>بنك الأسئلة</span>
                        </button>
                        <button 
                            onClick={() => { resetQuestionForm(); setAdminTab('add-question'); }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${adminTab === 'add-question' ? 'bg-amber-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'}`}
                        >
                            <Plus size={20} />
                            <span>إضافة سؤال</span>
                        </button>
                    </div>

                    {/* Content Area */}
                    <div className="md:col-span-3 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 min-h-[500px]">
                        {/* Users Tab */}
                        {adminTab === 'users' && (
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                    <Users className="text-amber-500" />
                                    قائمة المستخدمين ({usersList.length})
                                </h3>
                                <div className="space-y-4">
                                    {usersList.map(user => (
                                        <div key={user.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between group hover:border-slate-400 dark:hover:border-slate-600 transition-colors">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-bold text-slate-900 dark:text-white">{user.firstName} {user.lastName}</h4>
                                                    {user.role === 'admin' && <Crown size={16} className="text-amber-500" />}
                                                    {user.status === 'banned' && <span className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-600 dark:text-red-400">محظور</span>}
                                                </div>
                                                <p className="text-sm text-slate-500">{user.email} • {user.city}</p>
                                            </div>
                                            <div className="flex items-center gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                <button 
                                                    onClick={() => requestToggleUserRole(user)}
                                                    className="p-2 hover:bg-amber-500/10 text-amber-500 rounded-lg" 
                                                    title="تغيير الصلاحية"
                                                >
                                                    <Crown size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => requestToggleUserStatus(user)}
                                                    className={`p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg ${user.status === 'active' ? 'text-slate-400' : 'text-green-500'}`} 
                                                    title={user.status === 'active' ? 'حظر' : 'فك الحظر'}
                                                >
                                                    {user.status === 'active' ? <UserX size={18} /> : <UserCheck size={18} />}
                                                </button>
                                                <button 
                                                    onClick={() => requestDeleteUser(user)}
                                                    className="p-2 hover:bg-red-500/10 text-red-500 dark:text-red-400 rounded-lg" 
                                                    title="حذف"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Questions Tab */}
                        {adminTab === 'questions' && (
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                    <Database className="text-amber-500" />
                                    إدارة الأسئلة ({questionsList.length})
                                </h3>
                                <div className="space-y-4">
                                    {questionsList.map((q, idx) => (
                                        <div key={q.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-start justify-between group hover:border-slate-400 dark:hover:border-slate-600 transition-colors">
                                            <div className="flex gap-4">
                                                <span className="text-slate-400 dark:text-slate-500 font-mono text-sm mt-1">#{idx + 1}</span>
                                                <div>
                                                    <p className="text-slate-900 dark:text-white font-medium mb-1 line-clamp-2">{q.question}</p>
                                                    <div className="flex gap-2">
                                                        <span className={`text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400`}>
                                                            {CATEGORIES.find(c => c.id === q.category)?.title || q.category}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={() => startEditQuestion(q)}
                                                    className="p-2 hover:bg-blue-500/10 text-blue-500 dark:text-blue-400 rounded-lg"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => requestDeleteQuestion(q.id)}
                                                    className="p-2 hover:bg-red-500/10 text-red-500 dark:text-red-400 rounded-lg"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Add/Edit Question Tab */}
                        {adminTab === 'add-question' && (
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                    {editingQuestionId ? <Pencil className="text-amber-500" /> : <Plus className="text-amber-500" />}
                                    {editingQuestionId ? 'تعديل سؤال' : 'إضافة سؤال جديد'}
                                </h3>
                                <form onSubmit={requestAddOrUpdateQuestion} className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">نص السؤال</label>
                                        <textarea 
                                            value={newQuestion.question}
                                            onChange={e => setNewQuestion({...newQuestion, question: e.target.value})}
                                            className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors min-h-[100px]"
                                            placeholder="أدخل نص السؤال هنا..."
                                        />
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">التصنيف</label>
                                            <select 
                                                value={newQuestion.category}
                                                onChange={e => setNewQuestion({...newQuestion, category: e.target.value as any})}
                                                className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                                            >
                                                {CATEGORIES.map(cat => (
                                                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">الإجابة الصحيحة</label>
                                            <select 
                                                value={newQuestion.correctAnswer}
                                                onChange={e => setNewQuestion({...newQuestion, correctAnswer: e.target.value as any})}
                                                className="w-full bg-white dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                                            >
                                                <option value="A">الخيار A</option>
                                                <option value="B">الخيار B</option>
                                                <option value="C">الخيار C</option>
                                                <option value="D">الخيار D</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400">الخيارات</label>
                                        {['A', 'B', 'C', 'D'].map((opt) => (
                                            <div key={opt} className="flex items-center gap-4">
                                                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${newQuestion.correctAnswer === opt ? 'bg-amber-500 text-black' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                                                    {opt}
                                                </span>
                                                <input 
                                                    type="text"
                                                    value={newQuestion.options?.[opt as keyof typeof newQuestion.options] || ''}
                                                    onChange={e => setNewQuestion({
                                                        ...newQuestion, 
                                                        options: { ...newQuestion.options!, [opt]: e.target.value }
                                                    })}
                                                    className={`flex-1 bg-white dark:bg-slate-950/50 border rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none transition-colors ${newQuestion.correctAnswer === opt ? 'border-amber-500/50' : 'border-slate-200 dark:border-slate-800 focus:border-amber-500'}`}
                                                    placeholder={`الخيار ${opt}`}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        {editingQuestionId && (
                                            <button 
                                                type="button"
                                                onClick={resetQuestionForm}
                                                className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                            >
                                                إلغاء
                                            </button>
                                        )}
                                        <button 
                                            type="submit"
                                            className="flex-1 py-4 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-500 transition-colors shadow-lg shadow-amber-900/20"
                                        >
                                            {editingQuestionId ? 'حفظ التغييرات' : 'إضافة السؤال'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )}

      </main>

      <ConfirmationModal />
    </div>
  );
}

export default App;