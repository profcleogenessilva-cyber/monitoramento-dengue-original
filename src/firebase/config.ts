
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

// Configuração do Firebase a partir das variáveis de ambiente
const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_ID
};

// Validação para garantir que as variáveis de ambiente foram carregadas
if (!firebaseConfig.apiKey) {
  throw new Error("Chave de API do Firebase (VITE_API_KEY) não encontrada. Verifique seu arquivo .env");
}

// Inicializa os serviços do Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Inicializa o Firebase Functions
const functions = getFunctions(app, 'us-central1');

// --- EMULADOR (APENAS PARA DESENVOLVIMENTO LOCAL) ---
// Se estiver rodando o projeto localmente com emuladores, descomente as linhas abaixo
// import { connectFunctionsEmulator } from "firebase/functions";
// connectFunctionsEmulator(functions, "localhost", 5001);

export { app, auth, db, storage, functions };
