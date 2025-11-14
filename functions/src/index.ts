
import * as functions from "firebase-functions";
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
  // 1. Verificar se o chamador é um administrador autenticado
  if (!request.auth || (request.auth.token as any).role !== 'admin') {
    throw new HttpsError(
      "permission-denied",
      "Ação não permitida. Apenas administradores podem criar usuários."
    );
  }

  // 2. Validar os dados recebidos do frontend usando o Zod
  const validationResult = UserCreationSchema.safeParse(request.data);
  if (!validationResult.success) {
    throw new HttpsError(
      "invalid-argument",
      "Os dados fornecidos são inválidos.",
      validationResult.error.format()
    );
  }

  // Se a validação passou, podemos usar os dados com segurança
  const { email, password, full_name, role } = validationResult.data;

  try {
    // 3. Usar o Admin SDK para criar o usuário no Firebase Authentication
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
      displayName: full_name,
    });

    // 4. Definir a custom claim 'role' para o novo usuário
    await admin.auth().setCustomUserClaims(userRecord.uid, { role: role });

    // 5. Salvar os dados adicionais (role, nome, etc.) no Firestore
    // O ID do documento será o mesmo UID do usuário criado na autenticação
    await db.collection("users").doc(userRecord.uid).set({
      full_name: full_name,
      email: email,
      role: role,
      createdAt: admin.firestore.FieldValue.serverTimestamp(), // Adiciona data de criação
    });

    // 6. Retornar uma resposta de sucesso para o frontend
    return {
      status: "success",
      message: `Usuário ${full_name} (${email}) criado com sucesso.`,
      uid: userRecord.uid,
    };

  } catch (error: any) {
    // 7. Lidar com erros comuns do Firebase
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "Este endereço de e-mail já está em uso por outra conta.");
    }
    
    console.error("Erro detalhado ao criar usuário:", error);
    throw new HttpsError("internal", "Ocorreu um erro inesperado ao criar o usuário.");
  }
});


// --- Cloud Function para Deletar Usuário ---
export const deleteuser = onCall(async (request: CallableRequest<{ uid: string }>) => {
  if (!request.auth || (request.auth.token as any).role !== 'admin') {
    throw new HttpsError('permission-denied', 'Apenas administradores podem deletar usuários.');
  }
  
  const uid = request.data.uid;
  if (!uid) {
    throw new HttpsError('invalid-argument', 'UID do usuário é obrigatório.');
  }

  try {
    await admin.auth().deleteUser(uid);
    await db.collection('users').doc(uid).delete();
    functions.logger.info(`Usuário ${uid} deletado com sucesso.`);
    return { result: 'Usuário deletado com sucesso.' };
  } catch (error) {
    functions.logger.error(`Erro ao deletar usuário ${uid}:`, error);
    throw new HttpsError('internal', 'Erro ao deletar o usuário.');
  }
});

// --- Esquema de Validação para Registrar Denúncia (ATUALIZADO) ---
const ReportSchema = z.object({
  cpf: z.string().length(11, "CPF deve ter 11 dígitos."),
  latitude: z.number(),
  longitude: z.number(),
  photo_url: z.string().url(),
  full_name: z.string().min(3, "Nome completo é obrigatório.").optional(), // Campo opcional
  phone_number: z.string().min(10, "Telefone inválido.").optional(), // Campo opcional
});

// --- Cloud Function para Registrar Denúncia (ATUALIZADA) ---
export const submitcitizenreport = onCall(async (request: CallableRequest<any>) => {
  try {
    const validatedData = ReportSchema.parse(request.data);
    let userId = request.auth?.uid;

    const userData: { [key: string]: any } = {
        cpf: validatedData.cpf,
        role: 'citizen',
    };

    if (validatedData.full_name) {
        userData.full_name = validatedData.full_name;
    }
    if (validatedData.phone_number) {
        userData.phone_number = validatedData.phone_number;
    }

    if (!userId) {
      const userQuery = await db.collection('users').where('cpf', '==', validatedData.cpf).limit(1).get();
      if (!userQuery.empty) {
        userId = userQuery.docs[0].id;
        // Atualiza os dados do usuário se ele já existir
        await userQuery.docs[0].ref.set({ ...userData, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });

      } else {
        const newUserRef = await db.collection('users').add({
            ...userData,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        userId = newUserRef.id;
      }
    } else {
        const userRef = db.collection('users').doc(userId);
        await userRef.set({ ...userData, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    }

    const reportRef = await db.collection('dengue_reports').add({
      user_id: userId,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      location: new admin.firestore.GeoPoint(validatedData.latitude, validatedData.longitude),
      photo_url: validatedData.photo_url,
    });
    
    functions.logger.info(`Sucesso: Denúncia ${reportRef.id} registrada para o usuário ${userId}.`);
    return { success: true, reportId: reportRef.id };

  } catch (error) {
    if (error instanceof z.ZodError) {
      functions.logger.error("Erro de validação Zod:", error.errors);
      throw new HttpsError('invalid-argument', 'Dados da denúncia são inválidos.', error.errors);
    }
    functions.logger.error("Erro Interno ao submeter denúncia:", error);
    throw new HttpsError('internal', 'Ocorreu um erro ao registrar a denúncia.');
  }
});
