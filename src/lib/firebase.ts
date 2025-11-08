import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

// ATENÇÃO: A configuração do Firebase foi HARDCODED para corrigir um erro de ambiente.
// O ideal é que estas variáveis venham do seu arquivo .env.local
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "monitoramento-dengue-618-9a70c.firebaseapp.com",
  projectId: "monitoramento-dengue-618-9a70c",
  storageBucket: "monitoramento-dengue-618-9a70c.firebasestorage.app", // CORRIGIDO
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Inicializar o Firebase
const app = initializeApp(firebaseConfig);

// Obter as instâncias dos serviços
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
// Força o SDK a procurar funções na região correta.
const functions = getFunctions(app, 'us-central1');

// Exportar todos os serviços
export { app, auth, db, storage, functions };
