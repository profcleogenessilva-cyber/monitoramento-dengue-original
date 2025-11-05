import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User, signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

// Tipos
interface AuthContextType {
  user: User | null;
  loading: boolean;
  userRole: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}

// Contexto
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};

// Provider
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserRole(userDoc.data().role);
        } else {
          setUserRole(null); // Documento não encontrado
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const loggedInUser = userCredential.user;

      const userDocRef = doc(db, 'users', loggedInUser.uid);
      const userDoc = await getDoc(userDocRef);

      // LÓGICA DE CORREÇÃO: Se o documento não existir, crie-o!
      if (!userDoc.exists()) {
        console.log('Documento de usuário não encontrado. Criando um novo...');
        // Define a role baseada no email. Adicione outras lógicas se necessário.
        const role = email === 'admin@sistema.com' ? 'admin' : 'default-user'; 
        await setDoc(userDocRef, { role: role });
        setUserRole(role);
        console.log(`Documento criado com a role: ${role}`);
      } else {
        const role = userDoc.data().role;
        setUserRole(role);
        console.log(`Usuário logado com a role: ${role}`);
      }
      
      setUser(loggedInUser);

    } catch (error: any) {
      console.error("Auth error:", error);
      if (error.code === 'auth/invalid-credential') {
        throw new Error('Email ou senha incorretos.');
      }
      throw new Error('Ocorreu um erro durante o login.');
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setUserRole(null);
  };

  const value = {
    user,
    loading,
    userRole,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
