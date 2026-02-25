import * as admin from "firebase-admin";
import { z } from "zod";
import { onCall, HttpsError, CallableRequest } from "firebase-functions/v2/https";

admin.initializeApp();

const db = admin.firestore();

// --- Esquema de Validação para Criação de Usuário ---
const UserCreationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(3),
  role: z.enum(['analyst', 'supervisor']),
});

// --- Cloud Function para Criar Usuário ---
export const createuser = onCall(async (request: CallableRequest<any>) => {
  if (!request.auth || (request.auth.token as any).role !== 'admin') {
    throw new HttpsError("permission-denied", "Apenas administradores podem criar usuários.");
  }
  const validationResult = UserCreationSchema.safeParse(request.data);
  if (!validationResult.success) {
    throw new HttpsError("invalid-argument", "Dados inválidos.", validationResult.error.format());
  }
  const { email, password, full_name, role } = validationResult.data;
  try {
    const userRecord = await admin.auth().createUser({ email, password, displayName: full_name });
    await admin.auth().setCustomUserClaims(userRecord.uid, { role });
    
    const newUserDoc = {
      full_name,
      email,
      role,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection("users").doc(userRecord.uid).set(newUserDoc);

    // Retorna o usuário recém-criado para o cliente
    return {
      status: "success",
      message: `Usuário ${full_name} criado com sucesso.`,
      user: {
        id: userRecord.uid,
        full_name,
        email,
        role,
        createdAt: new Date().toISOString(), // Data para atualização otimista no cliente
      },
    };

  } catch (error: any) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "E-mail já está em uso.");
    }
    throw new HttpsError("internal", "Erro ao criar usuário.");
  }
});

// --- Cloud Function para Deletar Usuário (MAIS ROBUSTA) ---
export const deleteuser = onCall(async (request: CallableRequest<{ uid: string }>) => {
  if (!request.auth || (request.auth.token as any).role !== 'admin') {
    throw new HttpsError('permission-denied', 'Apenas administradores podem deletar.');
  }
  
  const { uid } = request.data;
  if (!uid || typeof uid !== 'string') {
      throw new HttpsError('invalid-argument', 'O UID do usuário é obrigatório.');
  }

  // 1. Tenta deletar o usuário da Autenticação
  try {
    await admin.auth().deleteUser(uid);
    console.log(`Usuário da autenticação deletado com sucesso: ${uid}`);
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      // Usuário "fantasma" (não existe na auth, mas pode existir no firestore). Isso não é um erro.
      console.log(`Usuário da autenticação com UID ${uid} não encontrado. Provavelmente um registro órfão.`);
    } else {
      // Outros erros de autenticação devem ser tratados.
      console.error("Erro ao deletar usuário da autenticação:", error);
      throw new HttpsError('internal', 'Erro ao deletar da autenticação.', { details: error.message });
    }
  }

  // 2. Deleta o documento do Firestore de qualquer maneira
  try {
    await db.collection('users').doc(uid).delete();
    console.log(`Documento do Firestore deletado com sucesso para o UID: ${uid}`);
    return { status: "success", message: 'Usuário deletado com sucesso.' };
  } catch (error: any) {
    console.error("Erro ao deletar documento do Firestore:", error);
    throw new HttpsError('internal', 'Erro ao deletar registro do banco de dados.', { details: error.message });
  }
});

// --- Esquema de Validação para ATUALIZAÇÃO de Usuário ---
const UserUpdateSchema = z.object({
  uid: z.string(),
  full_name: z.string().min(3, "Nome completo deve ter no mínimo 3 caracteres."),
  role: z.enum(['analyst', 'supervisor'], { message: "Função inválida." }),
});

// --- Cloud Function para ATUALIZAR Usuário ---
export const updateuser = onCall(async (request: CallableRequest<any>) => {
  if (!request.auth || (request.auth.token as any).role !== 'admin') {
    throw new HttpsError("permission-denied", "Apenas administradores podem atualizar usuários.");
  }
const validationResult = UserUpdateSchema.safeParse(request.data);
  if (!validationResult.success) {
    throw new HttpsError("invalid-argument", "Dados inválidos.", validationResult.error.format());
  }
  const { uid, full_name, role } = validationResult.data;
  try {
    await admin.auth().setCustomUserClaims(uid, { role });
    await admin.auth().updateUser(uid, { displayName: full_name });
    await db.collection("users").doc(uid).update({
      full_name,
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    // Retorna os dados atualizados do usuário
    return {
      status: "success",
      message: `Usuário ${full_name} atualizado com sucesso.`,
      user: {
        id: uid,
        full_name,
        role,
      },
    };

  } catch (error) {
    throw new HttpsError("internal", "Erro ao atualizar usuário.");
  }
});


// --- Esquema de Validação para Registrar Denúncia ---
const ReportSchema = z.object({
  cpf: z.string().length(11, "CPF inválido."),
  latitude: z.number(),
  longitude: z.number(),
  photo_url: z.string().url(),
  full_name: z.string().min(3).optional(),
  phone_number: z.string().min(10).optional(),
});

// --- Cloud Function para Registrar Denúncia ---
export const submitcitizenreport = onCall(async (request: CallableRequest<any>) => {
  try {
    const validatedData = ReportSchema.parse(request.data);
    let userId = request.auth?.uid;
    const userData: { [key: string]: any } = { cpf: validatedData.cpf, role: 'citizen' };
    if (validatedData.full_name) userData.full_name = validatedData.full_name;
    if (validatedData.phone_number) userData.phone_number = validatedData.phone_number;

    if (!userId) {
      const userQuery = await db.collection('users').where('cpf', '==', validatedData.cpf).limit(1).get();
      if (!userQuery.empty) {
        userId = userQuery.docs[0].id;
        await userQuery.docs[0].ref.set({ ...userData, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      } else {
        const newUserRef = await db.collection('users').add({ ...userData, createdAt: admin.firestore.FieldValue.serverTimestamp() });
        userId = newUserRef.id;
      }
    } else {
      await db.collection('users').doc(userId).set({ ...userData, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    }

    const reportRef = await db.collection('dengue_reports').add({
      user_id: userId,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      latitude: validatedData.latitude,
      longitude: validatedData.longitude,
      photo_url: validatedData.photo_url,
      cpf: validatedData.cpf,
      full_name: validatedData.full_name || 'Anônimo',
      phone_number: validatedData.phone_number || 'Não informado',
    });
    
    return { success: true, reportId: reportRef.id };
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new HttpsError('invalid-argument', 'Dados da denúncia inválidos.', error.errors);
    }
    throw new HttpsError('internal', 'Erro ao registrar a denúncia.');
  }
});