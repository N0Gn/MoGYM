import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,        
} from 'react-native';
import axios from 'axios';
import { useRouter } from 'expo-router';

import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { IconSymbol } from '../../components/ui/icon-symbol';
import { Fonts } from '../../constants/theme';
import { listExercises, Exercise } from '../../api/exercises';
import {
  createWorkout,
  listWorkouts,
  Workout,
} from '../../api/workouts';

type WorkoutExerciseFormRow = {
  id: number;
  exerciseId: string | null;
  sets: string;
  reps: string;
  load: string;
  restSeconds: string;
};

export default function WorkoutsScreen() {
  const router = useRouter();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [exerciseRows, setExerciseRows] = useState<WorkoutExerciseFormRow[]>([
    {
      id: 1,
      exerciseId: null,
      sets: '',
      reps: '',
      load: '',
      restSeconds: '',
    },
  ]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function addExerciseRow() {
    setExerciseRows((prev) => [
      ...prev,
      {
        id: prev.length ? prev[prev.length - 1].id + 1 : 1,
        exerciseId: null,
        sets: '',
        reps: '',
        load: '',
        restSeconds: '',
      },
    ]);
  }

  function removeExerciseRow(rowId: number) {
    setExerciseRows((prev) =>
      prev.length === 1 ? prev : prev.filter((r) => r.id !== rowId)
    );
  }

  function updateRow<K extends keyof WorkoutExerciseFormRow>(
    rowId: number,
    field: K,
    value: WorkoutExerciseFormRow[K]
  ) {
    setExerciseRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  }

  async function loadAll() {
    try {
      setLoading(true);
      const [exs, wos] = await Promise.all([
        listExercises(),
        listWorkouts(),
      ]);
      setExercises(exs);
      setWorkouts(wos);
    } catch (err: any) {
      console.error(err);

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para ver seus treinos.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }

      Alert.alert('Erro', 'Não foi possível carregar treinos/exercícios.');
    } finally {
      setLoading(false);
    }
  }

  function validate() {
    if (!name.trim()) {
      Alert.alert('Atenção', 'O nome da ficha de treino é obrigatório.');
      return false;
    }

    if (!exerciseRows.length) {
      Alert.alert('Atenção', 'Adicione pelo menos um exercício.');
      return false;
    }

    for (const [index, row] of exerciseRows.entries()) {
      const linha = index + 1;

      if (!row.exerciseId) {
        Alert.alert(
          'Atenção',
          `Selecione um exercício na linha ${linha}.`
        );
        return false;
      }

      const nSets = Number(row.sets);
      const nReps = Number(row.reps);
      const nLoad = Number(row.load.replace(',', '.'));
      const nRest = Number(row.restSeconds);

      if (!row.sets || Number.isNaN(nSets) || nSets <= 0) {
        Alert.alert(
          'Atenção',
          `Informe um número válido de séries na linha ${linha}.`
        );
        return false;
      }

      if (!row.reps || Number.isNaN(nReps) || nReps <= 0) {
        Alert.alert(
          'Atenção',
          `Informe um número válido de repetições na linha ${linha}.`
        );
        return false;
      }

      if (!row.load || Number.isNaN(nLoad) || nLoad < 0) {
        Alert.alert(
          'Atenção',
          `Informe uma carga válida (kg) na linha ${linha}.`
        );
        return false;
      }

      if (!row.restSeconds || Number.isNaN(nRest) || nRest < 0) {
        Alert.alert(
          'Atenção',
          `Informe o descanso em segundos na linha ${linha}.`
        );
        return false;
      }
    }

    return true;
  }

  async function handleCreateWorkout() {
    if (!validate()) return;

    try {
      setSubmitting(true);

      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        exercises: exerciseRows.map((row, index) => ({
          exercise_id: row.exerciseId!,
          order: index + 1,
          sets: Number(row.sets),
          reps: Number(row.reps),
          load: Number(row.load.replace(',', '.')),
          rest_seconds: Number(row.restSeconds),
        })),
      };

      const created = await createWorkout(payload);
      setWorkouts((prev) => [...prev, created]);

      setName('');
      setDescription('');
      setExerciseRows([
        {
          id: 1,
          exerciseId: null,
          sets: '',
          reps: '',
          load: '',
          restSeconds: '',
        },
      ]);
    } catch (err: any) {
      console.error(err);

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para cadastrar treinos.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }

      Alert.alert('Erro', 'Não foi possível criar o treino.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function renderExerciseChoice(row: WorkoutExerciseFormRow, ex: Exercise) {
    const selected = row.exerciseId === String(ex.id);
    return (
      <TouchableOpacity
        key={ex.id}
        style={[
          styles.exerciseChip,
          selected && styles.exerciseChipSelected,
        ]}
        onPress={() => updateRow(row.id, 'exerciseId', ex.id)}
      >
        <ThemedText
          style={[
            styles.exerciseChipText,
            selected && styles.exerciseChipTextSelected,
          ]}
        >
          {ex.name}
        </ThemedText>
      </TouchableOpacity>
    );
  }

  function renderExerciseRow(row: WorkoutExerciseFormRow, index: number) {
    return (
      <View key={row.id} style={styles.exerciseRowCard}>
        <View style={styles.exerciseRowHeader}>
          <ThemedText style={styles.exerciseRowTitle}>
            Exercício {index + 1}
          </ThemedText>
          {exerciseRows.length > 1 && (
            <TouchableOpacity onPress={() => removeExerciseRow(row.id)}>
              <IconSymbol
                size={18}
                color="#f97373"
                name="trash"
              />
            </TouchableOpacity>
          )}
        </View>

        <ThemedText style={styles.sectionLabel}>Selecione o exercício</ThemedText>
        <View style={styles.exercisesRow}>
          {exercises.length === 0 ? (
            <ThemedText style={styles.emptyText}>
              Nenhum exercício cadastrado ainda.
            </ThemedText>
          ) : (
            <FlatList
              data={exercises}
              keyExtractor={(item) => String(item.id)}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item }) => renderExerciseChoice(row, item)}
            />
          )}
        </View>

        <View style={styles.row}>
          <View style={styles.rowItem}>
            <ThemedText style={styles.smallLabel}>Séries</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="3"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={row.sets}
              onChangeText={(v) => updateRow(row.id, 'sets', v)}
            />
          </View>
          <View style={styles.rowItem}>
            <ThemedText style={styles.smallLabel}>Reps</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="10"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={row.reps}
              onChangeText={(v) => updateRow(row.id, 'reps', v)}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.rowItem}>
            <ThemedText style={styles.smallLabel}>Carga (kg)</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="40"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={row.load}
              onChangeText={(v) => updateRow(row.id, 'load', v)}
            />
          </View>
          <View style={styles.rowItem}>
            <ThemedText style={styles.smallLabel}>Descanso (s)</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="60"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={row.restSeconds}
              onChangeText={(v) => updateRow(row.id, 'restSeconds', v)}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <ThemedView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* HEADER */}
          <View style={styles.header}>
            <IconSymbol
              size={40}
              color="#22c55e"
              name="list.bullet.rectangle.portrait"
            />
            <View>
              <ThemedText
                type="title"
                style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
              >
                Treinos
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                Crie fichas com vários exercícios, séries, repetições e carga.
              </ThemedText>
            </View>
          </View>

          {/* CARD FORM */}
          <View style={styles.card}>
            <ThemedText style={styles.cardTitle}>Nova ficha de treino</ThemedText>

            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Nome da ficha (ex: Peito e tríceps)"
                placeholderTextColor="#9ca3af"
                value={name}
                onChangeText={setName}
              />

              <TextInput
                style={[styles.input, styles.inputMultiline]}
                placeholder="Descrição (opcional)"
                placeholderTextColor="#9ca3af"
                value={description}
                onChangeText={setDescription}
                multiline
              />

              {exerciseRows.map((row, index) => renderExerciseRow(row, index))}

              <TouchableOpacity
                style={[styles.button, styles.buttonSecondary]}
                onPress={addExerciseRow}
              >
                <ThemedText style={styles.buttonSecondaryText}>
                  + Adicionar exercício
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary]}
                onPress={handleCreateWorkout}
                disabled={submitting}
              >
                <ThemedText style={styles.buttonText}>
                  {submitting ? 'Salvando...' : 'Salvar treino'}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* LISTA DE TREINOS */}
          <View style={styles.listContainer}>
            <ThemedText style={styles.sectionTitle}>Minhas fichas</ThemedText>

            {loading ? (
              <ActivityIndicator style={{ marginTop: 16 }} />
            ) : (
              <FlatList
                data={workouts}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.listContent}
                scrollEnabled={false} 
                ListEmptyComponent={
                  <ThemedText style={styles.emptyText}>
                    Você ainda não cadastrou nenhuma ficha de treino.
                  </ThemedText>
                }
                renderItem={({ item }) => (
                  <View style={styles.workoutItem}>
                    <ThemedText style={styles.workoutName}>
                      {item.name}
                    </ThemedText>
                    {item.description ? (
                      <ThemedText style={styles.workoutDescription}>
                        {item.description}
                      </ThemedText>
                    ) : null}

                    {item.exercises && item.exercises.length > 0 && (
                      <View style={{ marginTop: 6 }}>
                        {item.exercises.map((ex) => (
                          <ThemedText
                            key={ex.id}
                            style={styles.workoutExerciseLine}
                          >
                            • {ex.exercise_name} — {ex.sets} x {ex.reps},  {ex.load}kg, descanso {ex.rest_seconds}s
                          </ThemedText>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: '#020617',
  },
  scrollContent: {
    paddingBottom: 32, 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    color: '#e5e7eb',
  },
  subtitle: {
    fontSize: 13,
    color: '#9ca3af',
  },
  card: {
    marginHorizontal: 20,
    marginTop: 8,
    backgroundColor: '#0b1120',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  form: {
    gap: 10,
  },
  input: {
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#e5e7eb',
    fontSize: 14,
  },
  inputMultiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 4,
  },
  exercisesRow: {
    minHeight: 40,
    marginTop: 4,
  },
  exerciseChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#4b5563',
    backgroundColor: '#020617',
  },
  exerciseChipSelected: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  exerciseChipText: {
    fontSize: 13,
    color: '#e5e7eb',
  },
  exerciseChipTextSelected: {
    color: '#020617',
    fontWeight: '600',
  },
  exerciseRowCard: {
    marginTop: 8,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    backgroundColor: '#020617',
    gap: 6,
  },
  exerciseRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseRowTitle: {
    fontSize: 14,
    color: '#e5e7eb',
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  rowItem: {
    flex: 1,
  },
  smallLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 2,
  },
  button: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonPrimary: {
    backgroundColor: '#22c55e',
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: '#4b5563',
    backgroundColor: '#020617',
  },
  buttonText: {
    color: '#020617',
    fontWeight: '600',
    fontSize: 15,
  },
  buttonSecondaryText: {
    color: '#e5e7eb',
    fontWeight: '500',
    fontSize: 15,
  },
  listContainer: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 8,
    gap: 8,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 13,
    color: '#9ca3af',
  },
  workoutItem: {
    backgroundColor: '#0b1120',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  workoutName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e5e7eb',
  },
  workoutDescription: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 2,
  },
  workoutExerciseLine: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
