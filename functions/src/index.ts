import {HttpsError, onCall} from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

// Inicializa o SDK do Admin
admin.initializeApp();

// --- INTERFACES ---

/**
 * Interface que define a estrutura de dados esperada para a denúncia de um cidadão.
 */
interface SubmitCitizenReportData {
  cpf: string;
  full_name: string;
  phone_number: string;
  latitude: number;
  longitude: number;
  photo_url: string;
}

/**
 * Interface que define a estrutura de dados esperada para criar um usuário.
 */
interface CreateUserData {
  full_name: string;
  email: string;
  password: string;
  role: "analyst" | "supervisor";
}

/**
 * Interface que define a estrutura de dados esperada para apagar um usuário.
 */
interface DeleteUserData {
  uid: string;
}


// --- CLOUD FUNCTIONS ---

/**
 * Função v2 'onCall' para que um cidadão anônimo envie uma nova denúncia de foco de dengue.
 * Esta função lida com a criação de um usuário 'citizen' se ele não existir
 * e, em seguida, cria o registro da denúncia.
 */
export const submitcitizenreport = onCall(async (request) => {
  // --- 1. Validação dos Dados de Entrada ---
  const data = request.data as SubmitCitizenReportData;
  const { cpf, full_name, phone_number, latitude, longitude, photo_url } = data;

  if (!cpf || !full_name || !phone_number || !latitude || !longitude || !photo_url) {
    throw new HttpsError("invalid-argument", "Dados incompletos. Todos os campos do formulário são obrigatórios.");
  }

  // --- 2. Execução da Lógica em uma Transação Atômica ---
  try {
    const reportRef = await admin.firestore().runTransaction(async (transaction) => {
      const usersRef = admin.firestore().collection("users");
      const query = usersRef.where("cpf", "==", cpf).limit(1);
      const userSnapshot = await transaction.get(query);

      let userId: string;

      if (userSnapshot.empty) {
        // Usuário não existe, então criamos um novo.
        const newUserRef = usersRef.doc(); // Cria uma referência com ID automático
        transaction.set(newUserRef, {
          cpf: cpf,
          full_name: full_name,
          phone_number: phone_number,
          role: "citizen",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        userId = newUserRef.id;
      } else {
        // Usuário já existe, pegamos seu ID.
        userId = userSnapshot.docs[0].id;
      }

      // Agora, criamos a denúncia referenciando o ID do usuário.
      const newReportRef = admin.firestore().collection("dengue_reports").doc();
      transaction.set(newReportRef, {
        user_id: userId,
        latitude: latitude,
        longitude: longitude,
        photo_url: photo_url,
        status: "pending", // Status inicial da denúncia
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      
      return newReportRef;
    });

    console.log(`Sucesso: Denúncia ${reportRef.id} registrada para o CPF ${cpf}.`);
    return {
      status: "success",
      message: "Denúncia registrada com sucesso!",
      reportId: reportRef.id,
    };
  } catch (error: any) {
    console.error(`Erro detalhado ao registrar denúncia para o CPF ${cpf}:`, error);
    throw new HttpsError("internal", "Ocorreu um erro interno ao processar sua denúncia. Por favor, tente novamente.");
  }
});


/**
 * Função v2 'onCall' para criar um novo usuário no Firebase.
 */
export const createuser = onCall(async (request) => {
  // --- 1. Verificação de Autenticação --
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Ação não permitida. Você precisa estar autenticado.");
  }

  // --- 2. Verificação de Autorização (Role de Admin) --
  const callerUid = request.auth.uid;
  const callerDoc = await admin.firestore().collection("users").doc(callerUid).get();

  if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
    throw new HttpsError("permission-denied", "Ação não permitida. Apenas administradores podem criar novos usuários.");
  }

  // --- 3. Validação dos Dados de Entrada --
  const data = request.data as CreateUserData;
  const { full_name, email, password, role } = data;

  if (!full_name || !email || !password || !role) {
    throw new HttpsError("invalid-argument", "Dados incompletos. É necessário fornecer nome completo, email, senha e função.");
  }

  // --- 4. Lógica de Criação do Usuário --
  try {
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
      displayName: full_name,
    });

    await admin.firestore().collection("users").doc(userRecord.uid).set({
      full_name: full_name,
      email: email,
      role: role,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      status: "success",
      message: `Usuário '${full_name}' criado com sucesso com o UID: ${userRecord.uid}`,
      uid: userRecord.uid,
    };
  } catch (error: any) {
    console.error("Erro detalhado ao criar usuário:", error);

    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "Este email já está em uso por outro usuário.");
    }

    throw new HttpsError("internal", "Ocorreu um erro interno ao criar o usuário. Verifique os logs da função.");
  }
});


/**
 * Função v2 'onCall' para apagar um usuário do Firebase (Auth e Firestore).
 */
export const deleteuser = onCall(async (request) => {
  // --- 1. Verificação de Autenticação e Autorização de Admin ---
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Ação não permitida. Você precisa estar autenticado.");
  }
  const callerUid = request.auth.uid;
  const callerDoc = await admin.firestore().collection("users").doc(callerUid).get();
  if (!callerDoc.exists || callerDoc.data()?.role !== "admin") {
    throw new HttpsError("permission-denied", "Ação não permitida. Apenas administradores podem apagar usuários.");
  }

  // --- 2. Validação do UID de entrada ---
  const data = request.data as DeleteUserData;
  const { uid } = data;
  if (!uid) {
    throw new HttpsError("invalid-argument", "Dados incompletos. É necessário fornecer o UID do usuário a ser apagado.");
  }

  // Segurança extra: um admin não pode se auto-apagar.
  if (uid === callerUid) {
      throw new HttpsError("permission-denied", "Um administrador não pode se auto-apagar através desta função.");
  }

  // --- 3. Lógica de Exclusão ---
  try {
    // Apaga da Autenticação primeiro. Se isto falhar, não continuamos.
    await admin.auth().deleteUser(uid);
    // Se a exclusão da auth for bem-sucedida, apaga do Firestore.
    await admin.firestore().collection("users").doc(uid).delete();

    console.log(`Sucesso: Usuário ${uid} apagado por admin ${callerUid}`);
    return {
      status: "success",
      message: `Usuário com UID: ${uid} foi apagado com sucesso.`,
    };
  } catch (error: any) {
    console.error(`Erro detalhado ao apagar usuário ${uid}:`, error);

    // Se o usuário não for encontrado na auth, pode ser que já tenha sido apagado.
    // Tentamos apagar do Firestore por garantia, e retornamos sucesso.
    if (error.code === "auth/user-not-found") {
       await admin.firestore().collection("users").doc(uid).delete().catch(); // Tenta apagar, ignora se falhar.
       return {
         status: "success",
         message: `Usuário com UID: ${uid} já não existia na autenticação. Limpeza do Firestore garantida.`,
       };
    }

    throw new HttpsError("internal", `Ocorreu um erro interno ao apagar o usuário ${uid}. Verifique os logs.`);
  }
});