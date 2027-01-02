export type UserRole = 'ADMIN' | 'USER';

export interface User {
  _id: string;
  name: string;
  email: string;
  /** Nombre de usuario, con el que le añaden de amigo. */
  username?: string;
  role: UserRole;
  /** Peso en kg, si el usuario lo ha puesto. Sirve para calcular las calorías. */
  weightKg?: number;
  /** Objetivo de peso en kg, si el usuario se ha puesto uno. */
  weightGoalKg?: number;
  /** Objetivo de calorías al día, si el usuario lo ha puesto. */
  calorieGoal?: number;
  /** Entrenos por semana que cuenta la racha (de 1 a 7). */
  weeklyGoal?: number;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

// Los nombres visibles de cada categoría están en src/i18n (claves `category.*`)
export const EXERCISE_CATEGORIES = [
  'CHEST',
  'BACK',
  'LEGS',
  'SHOULDERS',
  'ARMS',
  'CORE',
  'CARDIO',
] as const;
export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export interface Exercise {
  _id: string;
  name: string;
  // Traducciones del nombre; null o ausentes si el ejercicio no las tiene (se usa name)
  nameEn?: string | null;
  nameCa?: string | null;
  description?: string;
  category?: ExerciseCategory;
  // Foto o GIF de cómo se hace; la web solo lo enseña, nunca lo sube
  mediaUrl?: string | null;
  mediaType?: 'IMAGE' | 'GIF' | null;
}

export interface PageInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface WorkoutExercise {
  exercise: Exercise | string;
  sets: number;
  reps: number;
  /** Los ejercicios con el mismo número forman una superserie. */
  supersetGroup?: number;
}

export interface Workout {
  _id: string;
  name: string;
  description?: string;
  days: DayOfWeek[];
  exercises: WorkoutExercise[];
}

export interface ProgressExercise {
  exercise: { _id: string; name: string; nameEn?: string | null; nameCa?: string | null };
  timesDone: number;
}

/** Resumen del progreso del usuario (GET /users/me/progress). */
export interface Progress {
  totalSessions: number;
  /** Días en los que entrenó, como AAAA-MM-DD y sin repetir. */
  trainedDays: string[];
  exercises: ProgressExercise[];
}

/** Racha, récords y volumen por semana del usuario (GET /users/me/progress/summary). */
export interface ProgressSummary {
  /** Días seguidos entrenando hasta hoy. Ya no se enseña: se mantiene por las apps antiguas. */
  streak: number;
  /** Semanas seguidas cumpliendo el objetivo de entrenos (lunes a domingo). */
  weeklyStreak: number;
  /** Entrenos de la semana en curso. */
  weekSessions: number;
  /** El objetivo de entrenos por semana del usuario (3 si no lo ha cambiado). */
  weeklyGoal: number;
  /** El mejor peso de cada ejercicio, del más alto al más bajo. */
  records: Array<{
    exercise: { _id: string; name: string; nameEn?: string | null; nameCa?: string | null };
    weight: number;
    date: string;
  }>;
  /** Lo levantado (repeticiones × peso), los minutos y las repeticiones de cada semana, de la más antigua a la más reciente. Las semanas sin entrenar vienen con ceros. `weekStart` es el lunes (AAAA-MM-DD). */
  weeks: Array<{ weekStart: string; volume: number; durationMinutes: number; repetitions: number }>;
}

/** El tipo de una serie: normal (por defecto), calentamiento, al fallo o dropset. */
export type SetType = 'NORMAL' | 'WARMUP' | 'FAILURE' | 'DROPSET';

export interface SessionSet {
  reps: number;
  weight: number;
  /** No existe en las respuestas antiguas: se lee como normal. */
  type?: SetType;
  /** Es true si con esta serie se batió un récord personal. No existe en las respuestas antiguas. */
  isRecord?: boolean;
}

export interface SessionExercise {
  /** Es null si el ejercicio ya no existe en el catálogo. */
  exercise: Exercise | null;
  sets: SessionSet[];
  /** Número de la superserie en la que se hizo, si la hizo. */
  supersetGroup?: number;
  /** Altura a la que se dejó la máquina (número de 0 a 500, opcional). En entrenamientos antiguos no existe. */
  height?: number;
  /** Calorías aproximadas de este ejercicio. Es null si el usuario no ha puesto su peso. */
  caloriesBurned?: number | null;
}

/** Una molestia muscular de un entrenamiento: el grupo y cuánto dolía, de 1 (poco) a 5 (mucho). */
export interface SessionSoreness {
  category: ExerciseCategory;
  level: number;
}

/** Una canción escuchada durante el entrenamiento. */
export interface SessionTrack {
  title: string;
  artist: string;
  playedAt: string;
}

/** Un entrenamiento compartido con un enlace (GET /shared/sessions/:token): solo el nombre de quien lo hizo, sin email. */
export interface SharedSession {
  startedAt: string;
  finishedAt: string;
  user: { name: string };
  exercises: SessionExercise[];
}

/** Un entrenamiento realizado (GET /users/me/sessions). */
export interface TrainingSession {
  _id: string;
  /** Id de la rutina que se hizo. No existe si el entrenamiento se empezó de cero. */
  workout?: string;
  startedAt: string;
  finishedAt: string;
  exercises: SessionExercise[];
  /** Calorías aproximadas del entrenamiento. Es null si el usuario no ha puesto su peso. */
  caloriesBurned?: number | null;
  /** Cómo se sintió el usuario: una nota y una valoración de 1 a 5. No existen en los entrenamientos que no las tienen. */
  note?: string;
  rating?: number;
  /** Lugar donde se entrenó (opcional, por ejemplo "Parque de calistenia"). No existe en los entrenamientos antiguos. */
  location?: string;
  /** Los grupos que dolían al terminar. Solo salen los que tienen molestia; en los entrenamientos antiguos no existe. */
  soreness?: SessionSoreness[];
  /** Las fotos del entrenamiento. En los antiguos puede no venir. */
  photos?: SessionPhoto[];
  /** Las canciones que sonaron durante el entrenamiento. En los antiguos puede no venir. */
  tracks?: SessionTrack[];
  /** Si tiene un enlace público activo. La API nunca da el código; en respuestas antiguas no viene (= no compartido). */
  shared?: boolean;
}

/** Un entrenamiento de una amiga: solo lo que ella deja ver. */
export type FriendSession = Pick<TrainingSession, '_id' | 'startedAt' | 'finishedAt' | 'exercises'> & {
  /** El nombre de su rutina. Es null si lo empezó de cero. */
  workoutName: string | null;
  /** Solo las fotos que comparte con sus amigas. */
  photos: SessionPhoto[];
};

/** La amiga cuyo perfil se está viendo. */
export interface FriendRef {
  _id: string;
  name: string;
}

// Un entrenamiento dentro de las estadísticas de un ejercicio: la fecha de inicio, cuántas series hizo,
// el peso más alto y el volumen (repeticiones × peso)
export interface ExerciseStatsPoint {
  date: string;
  sets: number;
  maxWeight: number;
  volume: number;
  estimatedOneRepMax?: number;
}

// Los logros de peso de un ejercicio (GET /users/me/achievements): el mejor peso, los hitos conseguidos con su fecha
// y el siguiente hito (null si ya están todos)
export interface ExerciseAchievements {
  exercise: { _id: string; name: string };
  bestWeight: number;
  unlocked: Array<{ weight: number; date: string }>;
  next: number | null;
}

// Récords y evolución de un ejercicio (GET /users/me/progress/exercises/:id)
export interface ExerciseStats {
  exercise: { _id: string; name: string; nameEn?: string | null; nameCa?: string | null; category?: ExerciseCategory };
  maxWeight: number;
  bestSet: { reps: number; weight: number; date: string } | null;
  // Lo que se estima que levantaría a una repetición, 0 si no se puede estimar
  estimatedOneRepMax?: number;
  totalVolume: number;
  totalSets: number;
  sessions: number;
  // Un punto por entrenamiento, del más antiguo al más reciente
  points: ExerciseStatsPoint[];
}

// Una plantilla de rutina (GET /workout-templates): una rutina ya hecha que se copia a las propias
export interface WorkoutTemplate {
  _id: string;
  name: string;
  description?: string;
  exercises: Array<{ exercise: Exercise; sets: number; reps: number }>;
}

/** Las franjas del día en las que se apunta una comida, en el orden en que se enseñan. */
export const MEAL_TIMES = ['desayuno', 'comida', 'cena', 'snack'] as const;
export type MealTime = (typeof MEAL_TIMES)[number];

/** Un alimento del catálogo (GET /foods), con sus calorías y sus macros por cada 100 g. */
export interface Food {
  _id: string;
  name: string;
  caloriesPer100g: number;
  /** Gramos de proteína, hidratos y grasa por cada 100 g. Faltan en el catálogo antiguo (solo calorías). */
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
}

/** Una comida que el usuario ha apuntado (POST y GET /users/me/meals). */
export interface Meal {
  _id: string;
  food?: Food | null;
  foodName?: string;
  grams: number;
  /** Día en el que lo comió (AAAA-MM-DD). */
  date: string;
  /** Calorías ya calculadas por la API. */
  calories: number;
  /** Gramos de proteína, hidratos y grasa ya calculados. Faltan en las comidas apuntadas antes de que existieran. */
  protein?: number;
  carbs?: number;
  fat?: number;
  /** Franja del día. Las comidas apuntadas antes de que existieran las franjas pueden no traerla: cuentan como snack. */
  mealTime?: MealTime;
  source?: string;
}

export interface MealEstimateItem {
  food: Food;
  grams: number;
  calories: number;
  estimateToken: string;
  source: { name: string; dataType: string; foodId: number; url: string };
}

export interface MealEstimate {
  items: MealEstimateItem[];
  totalCalories: number;
  source: string;
  attribution: string;
}

/** Un alimento estimado a partir de un audio (POST /users/me/meals/estimate-audio). */
export interface MealEstimateAudioItem {
  /** Franja del día que la IA le ha dado a este alimento. */
  mealTime: MealTime;
  food: Food;
  grams: number;
  calories: number;
  estimateToken: string;
  source: { name: string; dataType: string; foodId: number; url: string };
}

/** Respuesta de POST /users/me/meals/estimate-audio: la transcripción, los items y los totales. */
export interface MealEstimateAudio {
  /** Texto que la IA ha entendido en el audio. */
  transcription: string;
  items: MealEstimateAudioItem[];
  /** Items ya agrupados por franja del día. */
  byMeal: Partial<Record<MealTime, MealEstimateAudioItem[]>>;
  /** Calorías de cada franja y del día entero. */
  totals: Record<MealTime | 'day', number>;
  source: string;
  attribution: string;
}

/** Un alimento estimado a partir de una foto (POST /users/me/meals/estimate-photo). */
export interface MealEstimatePhotoItem {
  /** Franja del día que la IA le ha dado a este alimento. */
  mealTime: MealTime;
  food: Food;
  grams: number;
  calories: number;
  estimateToken: string;
  source: { name: string; dataType: string; foodId: number; url: string };
}

/** Respuesta de POST /users/me/meals/estimate-photo: lo que ha entendido la IA de la foto, los items y los totales. */
export interface MealEstimatePhoto {
  /** Lo que la IA ha entendido de la foto. */
  description: string;
  items: MealEstimatePhotoItem[];
  /** Items ya agrupados por franja del día. */
  byMeal: Partial<Record<MealTime, MealEstimatePhotoItem[]>>;
  /** Calorías de cada franja y del día entero. */
  totals: Record<MealTime | 'day', number>;
  source: string;
  attribution: string;
}

/** Una persona de la lista de amigos: su id, su nombre y su nombre de usuario (la API nunca manda el email). */
export interface Friend {
  _id: string;
  name: string;
  username?: string;
}

/** Una solicitud de amistad pendiente: su id (el que se usa para aceptarla) y la otra persona. */
export interface FriendRequest {
  _id: string;
  user: Friend;
}

/** Lo que devuelve GET /users/me/friends: mis amigos, las solicitudes recibidas y las enviadas. */
export interface FriendsData {
  friends: Friend[];
  requests: FriendRequest[];
  sent: FriendRequest[];
}

/** El volumen (repeticiones × peso) de un músculo, el mío y el de mi amiga. */
export interface MuscleVolume {
  category: ExerciseCategory;
  me: number;
  friend: number;
}

/** Lo que devuelve GET /users/me/friends/:friendId/compare: la amiga y el volumen de cada músculo. */
export interface MuscleComparison {
  friend: Friend;
  days: number;
  muscles: MuscleVolume[];
}

/** Las comidas de un día con sus totales. */
export interface DayMeals {
  date: string;
  meals: Meal[];
  totalCalories: number;
  /** Totales del día. Pueden faltar si la API es anterior a los macros: entonces se suman las comidas. */
  totalProtein?: number;
  totalCarbs?: number;
  totalFat?: number;
}

// Un grupo muscular trabajado en un periodo (GET /users/me/progress/muscles): sus series, su volumen
// (repeticiones × peso), la última vez que se entrenó y los ejercicios que lo trabajaron
export interface MuscleGroup {
  category: ExerciseCategory;
  sets: number;
  volume: number;
  lastDate: string;
  exercises: Array<{ _id: string; name: string; nameEn?: string | null; nameCa?: string | null; sets: number }>;
}

// Los músculos trabajados entre `from` (incluido) y `to` (excluido). Cada grupo sale una sola vez,
// de más a menos series. Sin entrenamientos, `groups` va vacío
export interface PeriodMuscles {
  from: string;
  to: string;
  totalSessions: number;
  groups: MuscleGroup[];
}

// Las medidas del cuerpo, en cm
export type Measure = 'chestCm' | 'waistCm' | 'hipsCm' | 'armCm' | 'thighCm';

// Unas medidas apuntadas un día (AAAA-MM-DD). No tienen por qué estar todas
// Un peso corporal apuntado: los kilos y el día (AAAA-MM-DD)
export interface BodyWeight {
  _id: string;
  date: string;
  weightKg: number;
}

export type BodyMeasurement ={ _id: string; date: string } & Partial<Record<Measure, number>>;

// Quién ve una foto de un entrenamiento
export type PhotoVisibility = 'ONLY_ME' | 'FRIENDS';

/** Una foto de progreso. La imagen no tiene dirección pública: se pide con la sesión. */
export interface ProgressPhoto {
  _id: string;
  contentType: string;
  /** El día en que se subió (AAAA-MM-DD, en UTC). */
  date: string;
  createdAt?: string;
}

export interface SessionPhoto {
  _id: string;
  visibility: PhotoVisibility;
}

// El rango de fuerza relativa de un grupo muscular (GET /users/me/progress/muscle-ranks).
// `ready`: hay rango; `missing_body_weight`: falta apuntar el peso corporal; `missing_valid_sets`: faltan series válidas.
// La fuerza relativa es el 1RM estimado entre el peso corporal; `nextRank.minimum` es la que hace falta para subir.
export interface MuscleRank {
  category: ExerciseCategory;
  status: 'ready' | 'missing_body_weight' | 'missing_valid_sets';
  bodyWeightKg: number | null;
  relativeStrength: number | null;
  rank: string | null;
  nextRank: { name: string; minimum: number } | null;
}

export interface MuscleRanks {
  bodyWeightKg: number | null;
  muscles: MuscleRank[];
}

/** Un entrenamiento en grupo. En la lista el propietario viene con su nombre; en el detalle también los miembros e invitados. */
export interface Group {
  _id: string;
  name: string;
  date?: string;
  /** La rutina del grupo (opcional). En el detalle viene con el nombre de cada ejercicio. */
  workout?: GroupWorkout | null;
  owner: Friend;
  members: Friend[];
  invited: Friend[];
}

/** respuesta de GET /users/me/groups (grupos e invitaciones) */
export interface GroupsData {
  groups: Group[];
  invitations: Group[];
}

/** mensaje del chat del grupo */
export interface GroupMessage {
  _id: string;
  group: string;
  author: Friend;
  text: string;
  createdAt: string;
}

/** Las gráficas del grupo: el volumen de cada músculo sumando a todos y el total de cada miembro. */
export interface GroupStats {
  days: number;
  muscles: { category: ExerciseCategory; volume: number }[];
  members: { _id: string; name: string; volume: number }[];
}

/** La rutina que hace el grupo: su nombre y sus ejercicios con las series y repeticiones. */
export interface GroupWorkout {
  _id: string;
  name: string;
  exercises: { exercise: { _id: string; name: string } | null; sets: number; reps: number }[];
}

/** Un suplemento guardado en el perfil. */
export interface Supplement {
  _id: string;
  name: string;
  dose?: string;
  reminderTime?: string;
  notes?: string;
}

export interface SupplementInput {
  name: string;
  dose?: string;
  reminderTime?: string;
  notes?: string;
}

export type ReadinessLevel = 'GREEN' | 'YELLOW' | 'RED';
export type ReadinessRecommendation = 'INCREASE_MODERATE' | 'MAINTAIN' | 'REDUCE';
export type ReadinessEffect = 'FAVOR' | 'CONTRA' | 'NEUTRAL';

export interface ReadinessSignalUsed {
  key: 'sleep' | 'hrv' | 'mood' | 'load' | 'meals' | 'weight';
  value: number;
  unit: string;
  effect: ReadinessEffect;
  reason: string;
}

export interface Readiness {
  date: string;
  level: ReadinessLevel | null;
  enoughData: boolean;
  recommendation: ReadinessRecommendation | null;
  summary: string;
  signals: ReadinessSignalUsed[];
  missing: string[];
  note: string;
}

export interface ReadinessSignalInput {
  sleepHours?: number;
  hrvMs?: number;
  mood?: number;
  source?: 'MANUAL';
  date?: string;
}

export interface ReadinessSignal {
  _id: string;
  date: string;
  sleepHours?: number;
  hrvMs?: number;
  mood?: number;
  source: 'MANUAL' | string;
}

export type PetStyle = 'masculino' | 'mono';

export interface PetSpecies {
  id: string;
  name: string;
  style: PetStyle;
}

/** Una playlist de Spotify del usuario (GET /users/me/music/playlists). */
export interface MusicPlaylist {
  id: string;
  name: string;
  tracks: number;
}

/** Estado público de la cuenta de música conectada (GET /users/me/music). Nunca trae tokens. */
export interface MusicConnection {
  provider: string;
  accountName: string;
  playlist: { id: string; name: string } | null;
}

/** Una medición de pulsaciones: los latidos por minuto y el día (AAAA-MM-DD). */
export interface HeartRate {
  _id: string;
  bpm: number;
  date: string;
  createdAt?: string;
}
