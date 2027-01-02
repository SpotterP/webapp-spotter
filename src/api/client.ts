import { API_URL } from '../config';
import { loadSession, purgeLegacySession, saveSession } from '../auth/session';
import { translate } from '../i18n';
import type { ImportResult } from '../pages/importData';
import type {
  BodyMeasurement,
  BodyWeight,
  HeartRate,
  PhotoVisibility,
  ProgressPhoto,
  SessionPhoto,
  SharedSession,
  Measure,
  ExerciseAchievements,
  Exercise,
  ExerciseCategory,
  ExerciseStats,
  Food,
  FriendRef,
  FriendSession,
  FriendsData,
  Group,
  GroupMessage,
  GroupsData,
  GroupStats,
  LoginResponse,
  Meal,
  MealEstimate,
  MealEstimateAudio,
  MealEstimatePhoto,
  MealTime,
  DayMeals,
  MuscleComparison,
  MuscleRanks,
  PageInfo,
  PeriodMuscles,
  Progress,
  ProgressSummary,
  TrainingSession,
  User,
  Workout,
  WorkoutTemplate,
  Supplement,
  SupplementInput,
  Readiness,
  ReadinessSignal,
  ReadinessSignalInput,
  PetSpecies,
  MusicConnection,
  MusicPlaylist,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// El backend marca con este código los 401 de token caducado. El refresco se decide por
// el código y no por el texto del mensaje: una redacción distinta no debe desloguear.
const TOKEN_EXPIRED_CODE = 'TOKEN_EXPIRED';

// Respaldo temporal para un backend anterior a los códigos (despliegue escalonado): si el
// cuerpo no trae `code`, se sigue aceptando el mensaje de siempre. No es el criterio
// principal y se puede borrar cuando el backend con `code` esté desplegado en producción.
const TOKEN_EXPIRED_MESSAGE = 'El token ha caducado';

/**
 * Decide si un 401 es un token caducado que merece renovarse. Manda el `code`; el mensaje
 * solo cuenta cuando el cuerpo no trae código (backend viejo).
 */
function isTokenExpired(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const { code, message } = body as { code?: unknown; message?: unknown };
  if (typeof code === 'string') return code === TOKEN_EXPIRED_CODE;
  return message === TOKEN_EXPIRED_MESSAGE;
}

async function parse(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function toError(status: number, body: unknown): ApiError {
  const message =
    body && typeof body === 'object' && 'message' in body ? String(body.message) : null;
  return new ApiError(status, message ?? translate('errors.generic'));
}

async function send(path: string, init: RequestInit, token?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  // Con FormData (subir un archivo) el navegador pone el Content-Type él solo
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  // El refresh token viaja en una cookie HttpOnly que solo se manda y se recibe en /auth
  const credentials: RequestCredentials | undefined = path.startsWith('/auth/')
    ? 'include'
    : undefined;
  try {
    return await fetch(`${API_URL}${path}`, { ...init, headers, credentials });
  } catch {
    throw new ApiError(0, translate('errors.network'));
  }
}

async function publicRequest<T>(path: string, body?: unknown): Promise<T> {
  const response = await send(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await parse(response);
  if (!response.ok) throw toError(response.status, data);
  return data as T;
}

// Lo único público de la API que se lee: un entrenamiento compartido con un enlace. Sin sesión, sin token y
// sin intento de refresco: lo abre quien no tiene cuenta.
async function publicGet<T>(path: string): Promise<T> {
  const response = await send(path, { method: 'GET' });
  const data = await parse(response);
  if (!response.ok) throw toError(response.status, data);
  return data as T;
}

let refreshing: Promise<string> | null = null;

function refreshToken(): Promise<string> {
  refreshing ??= (async () => {
    try {
      // Sin cuerpo: el refresh token lo manda el navegador en la cookie
      const { token } = await publicRequest<{ token: string }>('/auth/refresh');
      const session = loadSession();
      if (session) saveSession({ ...session, token });
      return token;
    } catch (error) {
      // Un 401/403 significa que la sesión ya no sirve: se borra para que la UI no siga
      // creyendo que hay sesión. Un fallo de red, un 5xx o un 429 (demasiados intentos)
      // son pasajeros y la sesión se conserva.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        saveSession(null);
      }
      throw error;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/**
 * Recupera la sesión al abrir o recargar la web: el token de acceso no se guarda, así que
 * se pide uno nuevo con la cookie y con él se carga el usuario. Si no hay cookie válida
 * (o no hay red) se queda sin sesión y la web lleva al login; nunca lanza.
 */
export async function restoreSession(): Promise<void> {
  purgeLegacySession();
  try {
    const token = await refreshToken();
    const response = await send('/users/me', {}, token);
    const data = await parse(response);
    if (!response.ok) throw toError(response.status, data);
    saveSession({ token, user: (data as { user: User }).user });
  } catch {
    saveSession(null);
  }
}

// `file` es para las rutas que devuelven un archivo: si va bien se lee como Blob y no como JSON
async function request<T>(path: string, init: RequestInit = {}, file = false): Promise<T> {
  const read = (result: Response) => (file && result.ok ? result.blob() : parse(result));
  const session = loadSession();
  if (!session) {
    // Sin sesión guardada (otra pestaña la borró, o quedó inválida) hay que avisar a la
    // UI: si no, queda logueada para siempre mientras todas las peticiones dan 401.
    saveSession(null);
    throw new ApiError(401, translate('errors.noSession'));
  }

  let response = await send(path, init, session.token);
  let data: unknown = await read(response);

  // Solo el token caducado se renueva. Cualquier otro 401 (sesión revocada, token
  // inválido o ausente) cae abajo, que borra la sesión y propaga el error.
  if (response.status === 401 && isTokenExpired(data)) {
    const token = await refreshToken();
    response = await send(path, init, token);
    data = await read(response);
  }

  if (!response.ok) {
    if (response.status === 401) saveSession(null);
    throw toError(response.status, data);
  }
  return data as T;
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    publicRequest<{ user: User }>('/auth/register', input),
  login: (input: { email: string; password: string }) =>
    publicRequest<LoginResponse>('/auth/login', input),
  // Entrar con Keycloak: se envía el access token que da Keycloak y devuelve la misma sesión que login
  keycloakLogin: (input: { accessToken: string }) =>
    publicRequest<LoginResponse>('/auth/keycloak', input),
  // Pide el correo para recuperar la contraseña. Responde 204 exista el email o no
  forgotPassword: (input: { email: string }) =>
    publicRequest<null>('/auth/forgot-password', input),
  // Elige la contraseña nueva con el token del correo. 400 si el token no vale, ya se usó o ha caducado
  resetPassword: (input: { token: string; newPassword: string }) =>
    publicRequest<null>('/auth/reset-password', input),
  // Cerrar sesión en el servidor sube el `tokenVersion` del usuario, así que deja de
  // servir tanto el access token como el refresh token. Sin esta llamada, el refresh
  // token seguiría siendo válido días después de que el usuario crea que ha salido.
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  me: () => request<{ user: User }>('/users/me'),
  // Importa el archivo spotter-mis-datos.json (el de GET /users/me/export) a la cuenta. 422 con el motivo si no vale
  importData: (file: Record<string, unknown>) =>
    request<ImportResult>('/users/me/import', { method: 'POST', body: JSON.stringify(file) }),
  // Borra la cuenta tras comprobar la contraseña: 400 si no es correcta, 409 si es el único administrador
  deleteAccount: (password: string) =>
    request<void>('/users/me', { method: 'DELETE', body: JSON.stringify({ password }) }),
  // Descarga todos los datos del usuario: JSON con todo o CSV con los entrenamientos
  exportData: (format: 'json' | 'csv') => request<Blob>(`/users/me/export?format=${format}`, {}, true),
  // Edita el nombre, el email, el peso (kg), el objetivo de peso (kg) y/o los objetivos de calorías al día y de entrenos del usuario. El rol no se puede cambiar. 409 si el email ya lo usa otra persona.
  updateMe: (input: { name?: string; email?: string; username?: string; weightKg?: number; weightGoalKg?: number; calorieGoal?: number; weeklyGoal?: number }) =>
    request<{ user: User }>('/users/me', { method: 'PUT', body: JSON.stringify(input) }),
  // Cambia la contraseña. Si la actual no es correcta responde 400 (no 401: un 401 cerraría la sesión).
  // Si va bien, el servidor cierra todas las sesiones, también esta.
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    request<null>('/users/me/password', { method: 'PUT', body: JSON.stringify(input) }),
  myWorkouts: () => request<{ workouts: Workout[] }>('/users/me/workouts'),
  myProgress: () => request<{ progress: Progress }>('/users/me/progress'),
  // La racha de días, el récord de cada ejercicio y lo levantado cada semana
  progressSummary: () => request<{ summary: ProgressSummary }>('/users/me/progress/summary'),
  // El rango de fuerza relativa de cada grupo muscular
  muscleRanks: () => request<{ ranks: MuscleRanks }>('/users/me/progress/muscle-ranks'),
  // Récords y evolución del usuario en un ejercicio. Si nunca lo ha hecho, todo a 0 y sin puntos
  exerciseStats: (exerciseId: string) =>
    request<{ stats: ExerciseStats }>(`/users/me/progress/exercises/${exerciseId}`),
  // Los músculos trabajados entre `from` (incluido) y `to` (excluido). El periodo se calcula en la hora del navegador
  muscles: (from: Date, to: Date) =>
    request<{ muscles: PeriodMuscles }>(
      `/users/me/progress/muscles?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
    ),
  // 100 es el máximo que da la API en una página
  mySessions: () =>
    request<{ sessions: TrainingSession[]; pagination: PageInfo }>('/users/me/sessions?limit=100'),
  mySessionsPage: (page: number, limit: number) =>
    request<{ sessions: TrainingSession[]; pagination: PageInfo }>(`/users/me/sessions?page=${page}&limit=${limit}`),
  // Compartir un entrenamiento con un enlace. Compartir dos veces da el mismo código; dejar de compartir
  // responde 204 aunque no estuviera compartido
  shareSession: (sessionId: string) =>
    request<{ token: string; url: string }>(`/users/me/sessions/${sessionId}/share`, { method: 'POST' }),
  unshareSession: (sessionId: string) =>
    request<void>(`/users/me/sessions/${sessionId}/share`, { method: 'DELETE' }),
  sharedSession: (token: string) =>
    publicGet<{ session: SharedSession }>(`/shared/sessions/${encodeURIComponent(token)}`),
  // Las fotos de un entrenamiento. No tienen dirección pública: se piden con la sesión
  sessionPhotoImage: (sessionId: string, photoId: string) =>
    request<Blob>(`/users/me/sessions/${sessionId}/photos/${photoId}`, {}, true),
  addSessionPhoto: (sessionId: string, file: File, visibility: PhotoVisibility) => {
    const form = new FormData();
    form.append('file', file);
    form.append('visibility', visibility);
    return request<{ photo: SessionPhoto }>(`/users/me/sessions/${sessionId}/photos`, { method: 'POST', body: form });
  },
  // Las fotos de progreso: también privadas, la imagen se pide con la sesión
  listProgressPhotos: () => request<{ photos: ProgressPhoto[] }>('/users/me/progress-photos'),
  addProgressPhoto: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ photo: ProgressPhoto }>('/users/me/progress-photos', { method: 'POST', body: form });
  },
  deleteProgressPhoto: (photoId: string) =>
    request<void>(`/users/me/progress-photos/${photoId}`, { method: 'DELETE' }),
  progressPhotoImage: (photoId: string) => request<Blob>(`/users/me/progress-photos/${photoId}`, {}, true),
  setPhotoVisibility: (sessionId: string, photoId: string, visibility: PhotoVisibility) =>
    request<{ photo: SessionPhoto }>(`/users/me/sessions/${sessionId}/photos/${photoId}`, {
      method: 'PATCH',
      body: JSON.stringify({ visibility }),
    }),
  deleteSessionPhoto: (sessionId: string, photoId: string) =>
    request<void>(`/users/me/sessions/${sessionId}/photos/${photoId}`, { method: 'DELETE' }),
  // Las medidas del cuerpo
  myMeasurements: () => request<{ bodyMeasurements: BodyMeasurement[] }>('/users/me/body-measurements'),
  addMeasurement: (input: Partial<Record<Measure, number>> & { date: string }) =>
    request<{ bodyMeasurement: BodyMeasurement }>('/users/me/body-measurements', { method: 'POST', body: JSON.stringify(input) }),
  deleteMeasurement: (id: string) => request<void>(`/users/me/body-measurements/${id}`, { method: 'DELETE' }),
  // El peso corporal: la lista va del más reciente al más viejo
  myBodyWeights: () => request<{ bodyWeights: BodyWeight[] }>('/users/me/body-weights'),
  addBodyWeight: (input: { weightKg: number; date: string }) =>
    request<{ bodyWeight: BodyWeight }>('/users/me/body-weights', { method: 'POST', body: JSON.stringify(input) }),
  deleteBodyWeight: (id: string) => request<void>(`/users/me/body-weights/${id}`, { method: 'DELETE' }),
  // Las pulsaciones: la lista va de la más reciente a la más vieja
  myHeartRates: () => request<{ heartRates: HeartRate[] }>('/users/me/heart-rate'),
  addHeartRate: (input: { bpm: number; date: string }) =>
    request<{ heartRate: HeartRate }>('/users/me/heart-rate', { method: 'POST', body: JSON.stringify(input) }),
  deleteHeartRate: (id: string) => request<void>(`/users/me/heart-rate/${id}`, { method: 'DELETE' }),
  // Los logros por pesos clave de cada ejercicio que el usuario ha hecho
  myAchievements: () => request<{ achievements: ExerciseAchievements[] }>('/users/me/achievements'),
  // Los días (AAAA-MM-DD) de un mes (AAAA-MM) en los que el usuario ha entrenado
  trainedDays: (month: string) =>
    request<{ days: string[] }>(`/users/me/sessions/days?month=${encodeURIComponent(month)}`),
  // Busca alimentos del catálogo por nombre (sin mayúsculas ni tildes). Sin texto, da los primeros por orden alfabético
  foods: (search: string, limit = 8) =>
    request<{ foods: Food[]; pagination: PageInfo }>(
      `/foods?${new URLSearchParams({ search, limit: String(limit) })}`,
    ),
  // Las comidas de un día (AAAA-MM-DD) con el total de calorías
  myMeals: (date: string) => request<DayMeals>(`/users/me/meals?${new URLSearchParams({ date })}`),
  // Estima por texto usando Gemma y referencias de USDA FoodData Central.
  estimateMeal: (description: string) =>
    request<MealEstimate>('/users/me/meals/estimate', { method: 'POST', body: JSON.stringify({ description }) }),
  // Estima por audio: manda la grabación en multipart (campo `audio`). 422 si el audio está vacío o
  // no se entiende, 429 si se pasa el límite y 503 si el servicio de estimación está caído.
  // El Content-Type lo pone el navegador al mandar FormData (con el boundary del multipart).
  estimateMealAudio: (file: Blob) => {
    const form = new FormData();
    // El nombre de fichero solo le da una pista del formato al servidor: webm si no lo sabemos
    const extension = file.type.includes('mp4') ? 'mp4' : file.type.includes('ogg') ? 'ogg' : 'webm';
    form.append('audio', file, `audio.${extension}`);
    return request<MealEstimateAudio>('/users/me/meals/estimate-audio', { method: 'POST', body: form });
  },
  // Estima por foto: manda la imagen en multipart (campo `photo`). 422 si falta la foto, si el tipo no vale
  // o si no se reconoce comida, 429 si se pasa el límite y 503 si el servicio de estimación está caído.
  // La foto no se guarda en el servidor. El Content-Type lo pone el navegador al mandar FormData.
  estimateMealPhoto: (file: Blob) => {
    const form = new FormData();
    // El nombre de fichero solo le da una pista del formato al servidor: jpeg, png o webp
    const extension = file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg';
    form.append('photo', file, `foto.${extension}`);
    return request<MealEstimatePhoto>('/users/me/meals/estimate-photo', { method: 'POST', body: form });
  },
  // Guarda una propuesta devuelta por estimateMeal; los tokens temporales impiden alterar sus valores.
  addEstimatedMeal: (input: { items: Array<{ estimateToken: string; grams: number }>; date: string; mealTime: MealTime }) =>
    request<{ meals: Meal[]; totalCalories: number }>('/users/me/meals/batch', { method: 'POST', body: JSON.stringify(input) }),
  // Apunta una comida: la API calcula las calorías. 404 si el alimento no existe, 422 si los gramos no valen
  addMeal: (input: { food: string; grams: number; date: string; mealTime?: MealTime }) =>
    request<{ meal: Meal }>('/users/me/meals', { method: 'POST', body: JSON.stringify(input) }),
  deleteMeal: (mealId: string) => request<void>(`/users/me/meals/${mealId}`, { method: 'DELETE' }),
  // Mis amigos y mis solicitudes pendientes (recibidas y enviadas)
  myFriends: () => request<FriendsData>('/users/me/friends'),
  // Envía una solicitud de amistad por email. 404 si no existe, 409 si ya la envió, 422 si es el suyo
  sendFriendRequest: (username: string) =>
    request<unknown>('/users/me/friends', { method: 'POST', body: JSON.stringify({ username }) }),
  // Acepta una solicitud que me han enviado
  acceptFriendRequest: (requestId: string) =>
    request<unknown>(`/users/me/friends/${requestId}/accept`, { method: 'POST' }),
  // Compara mis músculos con los de una amiga en los últimos días. 404 si no son amigas, 422 si los días no valen
  // Cancelar (la que envié) o rechazar (la que recibí) una solicitud pendiente
  deleteFriendRequest: (requestId: string) =>
    request<void>(`/users/me/friends/requests/${requestId}`, { method: 'DELETE' }),

  compareWithFriend: (friendId: string, days: number) =>
    request<{ comparison: MuscleComparison }>(`/users/me/friends/${friendId}/compare?${new URLSearchParams({ days: String(days) })}`),
  // Los entrenamientos de una amiga y sus fotos compartidas. 404 si ya no son amigas
  friendSessions: (friendId: string, page: number, limit: number) =>
    request<{ friend: FriendRef; sessions: FriendSession[]; pagination: PageInfo }>(
      `/users/me/friends/${encodeURIComponent(friendId)}/sessions?page=${page}&limit=${limit}`,
    ),
  friendSession: (friendId: string, sessionId: string) =>
    request<{ friend: FriendRef; session: FriendSession }>(
      `/users/me/friends/${encodeURIComponent(friendId)}/sessions/${encodeURIComponent(sessionId)}`,
    ),
  friendPhotoImage: (friendId: string, sessionId: string, photoId: string) =>
    request<Blob>(`/users/me/friends/${friendId}/sessions/${sessionId}/photos/${photoId}`, {}, true),
  // Las rutinas de una amiga con sus ejercicios, series y repeticiones. 404 si ya no son amigas
  friendWorkouts: (friendId: string) =>
    request<{ friend: FriendRef; workouts: Workout[] }>(
      `/users/me/friends/${encodeURIComponent(friendId)}/workouts`,
    ),
  // Copia la rutina de una amiga a mis rutinas: la copia es mía y sin días; si ya tenía una con ese
  // nombre el servidor la llama "Pierna (2)". 404 si no son amigas o la rutina no es suya
  copyFriendWorkout: (friendId: string, workoutId: string) =>
    request<{ workout: Workout }>(
      `/users/me/friends/${encodeURIComponent(friendId)}/workouts/${encodeURIComponent(workoutId)}/copy`,
      { method: 'POST' },
    ),
  // Quita a una amiga (el id es el del usuario amigo)
  removeFriend: (friendId: string) => request<void>(`/users/me/friends/${friendId}`, { method: 'DELETE' }),

  // Entrenamientos en grupo
  myGroups: () => request<GroupsData>('/users/me/groups'),

  createGroup: (name: string, date?: string, workout?: string) =>
    request<{ group: Group }>('/users/me/groups', { method: 'POST', body: JSON.stringify({ name, date, workout }) }),

  group: (groupId: string) => request<{ group: Group }>(`/users/me/groups/${groupId}`),

  deleteGroup: (groupId: string) => request<void>(`/users/me/groups/${groupId}`, { method: 'DELETE' }),

  inviteToGroup: (groupId: string, username: string) =>
    request<unknown>(`/users/me/groups/${groupId}/invitations`, { method: 'POST', body: JSON.stringify({ username }) }),

  acceptGroup: (groupId: string) => request<unknown>(`/users/me/groups/${groupId}/accept`, { method: 'POST' }),

  rejectGroup: (groupId: string) => request<void>(`/users/me/groups/${groupId}/invitations`, { method: 'DELETE' }),

  removeGroupMember: (groupId: string, memberId: string) =>
    request<void>(`/users/me/groups/${groupId}/members/${memberId}`, { method: 'DELETE' }),

  groupMessages: (groupId: string) => request<{ messages: GroupMessage[] }>(`/users/me/groups/${groupId}/messages`),

  sendGroupMessage: (groupId: string, text: string) =>
    request<{ message: GroupMessage }>(`/users/me/groups/${groupId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),

  groupStats: (groupId: string, days: number) =>
    request<{ stats: GroupStats }>(`/users/me/groups/${groupId}/stats?days=${days}`),
  // Un entrenamiento hecho, con sus ejercicios (y la categoría de cada uno). 404 si no existe o es de otro usuario
  mySession: (id: string) =>
    request<{ session: TrainingSession }>(`/users/me/sessions/${encodeURIComponent(id)}`),
  createMyWorkout: (name: string) =>
    request<{ workout: Workout }>('/users/me/workouts', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  // Las plantillas de rutina (full body, empuje...)
  workoutTemplates: () => request<{ templates: WorkoutTemplate[] }>('/workout-templates'),
  // Copia una plantilla a las rutinas del usuario: crea una rutina nueva suya, con "(2)" si ya tiene una con ese nombre
  copyWorkoutTemplate: (id: string) =>
    request<{ workout: Workout }>(`/workout-templates/${id}/copy`, { method: 'POST' }),
  myWorkout: (id: string) => request<{ workout: Workout }>(`/users/me/workouts/${id}`),
  pets: () => request<{ pets: PetSpecies[] }>('/pets'),
  myPet: () => request<{ pet: PetSpecies | null }>('/users/me/pet'),
  chooseMyPet: (species: string) =>
    request<{ pet: PetSpecies }>('/users/me/pet', { method: 'PUT', body: JSON.stringify({ species }) }),
  // Las veces que el usuario ha hecho esa rutina, de la más nueva a la más antigua. Si nunca la ha hecho, la lista sale vacía
  workoutHistory: (id: string) =>
    request<{ sessions: TrainingSession[] }>(`/users/me/workouts/${id}/history`),
  exercise: (id: string) => request<{ exercise: Exercise }>(`/exercises/${id}`),
  updateMyWorkout: (
    id: string,
    input: {
      name: string;
      description?: string;
      days?: string[];
      // Si no se manda, la API deja los ejercicios como estaban
      exercises?: Array<{ exercise: string; sets: number; reps: number; supersetGroup?: number }>;
    },
  ) =>
    request<{ workout: Workout }>(`/users/me/workouts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  exercises: (params: {
    page?: number;
    limit?: number;
    search?: string;
    category?: ExerciseCategory | '';
  } = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    const qs = query.toString();
    return request<{ exercises: Exercise[]; pagination: PageInfo }>(`/exercises${qs ? `?${qs}` : ''}`);
  },
  deleteMyWorkout: (id: string) => request<null>(`/users/me/workouts/${id}`, { method: 'DELETE' }),
  mySupplements: () => request<{ supplements: Supplement[] }>('/users/me/supplements'),
  createSupplement: (input: SupplementInput) =>
    request<{ supplement: Supplement }>('/users/me/supplements', { method: 'POST', body: JSON.stringify(input) }),
  updateSupplement: (id: string, input: SupplementInput) =>
    request<{ supplement: Supplement }>(`/users/me/supplements/${encodeURIComponent(id)}`, {
      method: 'PUT', body: JSON.stringify(input),
    }),
  deleteSupplement: (id: string) =>
    request<null>(`/users/me/supplements/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  readinessToday: (date?: string) =>
    request<{ readiness: Readiness }>(`/users/me/readiness/today${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  saveReadinessSignals: (input: ReadinessSignalInput) =>
    request<{ signal: ReadinessSignal }>('/users/me/readiness/signals', { method: 'POST', body: JSON.stringify(input) }),
  // Cuenta de música (Spotify) del usuario: los tokens se quedan en el servidor
  musicStatus: () => request<{ music: MusicConnection | null }>('/users/me/music'),
  connectSpotify: (code: string, redirectUri: string) =>
    request<{ music: MusicConnection }>('/users/me/music/spotify', {
      method: 'POST',
      body: JSON.stringify({ code, redirectUri }),
    }),
  musicPlaylists: () => request<{ playlists: MusicPlaylist[] }>('/users/me/music/playlists'),
  selectMusicPlaylist: (playlistId: string) =>
    request<{ music: MusicConnection }>('/users/me/music/playlist', {
      method: 'PUT',
      body: JSON.stringify({ playlistId }),
    }),
  disconnectMusic: () => request<null>('/users/me/music', { method: 'DELETE' }),
};
