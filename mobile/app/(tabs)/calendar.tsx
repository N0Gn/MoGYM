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

import { listWorkouts, Workout } from '../../api/workouts';
import {
  CalendarEntry,
  DayStatus,
  listCalendarEntries,
  upsertCalendarEntry,
  deleteCalendarEntry,
} from '../../api/calendar';

const STATUS_OPTIONS: { value: DayStatus; label: string }[] = [
  { value: 'DONE', label: 'Concluído' },
  { value: 'MISSED', label: 'Perdido' },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoToBr(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function brToIso(br: string): string | null {
  // aceita "09/12/2025" ou "09-12-2025"
  const normalized = br.trim().replace(/-/g, '/');
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(normalized);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  return `${yyyy}-${mm}-${dd}`;
}

export default function CalendarScreen() {
  const router = useRouter();

  const isoToday = todayIso();
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [entries, setEntries] = useState<CalendarEntry[]>([]);

  // form
  const [dateBr, setDateBr] = useState<string>(isoToBr(isoToday)); 
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [status, setStatus] = useState<DayStatus>('DONE');
  const [notes, setNotes] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadData(monthDate: Date) {
    try {
      setLoading(true);

      const year = monthDate.getFullYear();
      const month = monthDate.getMonth() + 1;

      const [wos, cal] = await Promise.all([
        listWorkouts(),
        listCalendarEntries(year, month),
      ]);

      setWorkouts(wos);
      setEntries(cal.slice().sort((a, b) => a.date.localeCompare(b.date)));
    } catch (err: any) {
      console.error(err);

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para ver sua agenda.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }

      Alert.alert('Erro', 'Não foi possível carregar fichas/agenda.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(currentMonth);
  }, [currentMonth]);

  function validate(): string | null {
    if (!dateBr.trim()) {
      return 'Informe a data no formato DD/MM/AAAA.';
    }

    const iso = brToIso(dateBr);
    if (!iso) {
      return 'Data inválida. Use o formato DD/MM/AAAA.';
    }

    if (notes.length > 500) {
      return 'As anotações devem ter no máximo 500 caracteres.';
    }

    return null;
  }

  async function handleSaveEntry() {
    const error = validate();
    if (error) {
      Alert.alert('Atenção', error);
      return;
    }

    const isoDate = brToIso(dateBr)!;

    try {
      setSubmitting(true);

      const payload = {
        date: isoDate,
        workout_id: selectedWorkoutId ?? null,
        status,
        notes: notes.trim() || '',
      };

      const saved = await upsertCalendarEntry(payload);

      setEntries((prev) => {
        const idx = prev.findIndex((e) => e.id === saved.id);
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = saved;
          return clone.sort((a, b) => a.date.localeCompare(b.date));
        }
        return [...prev, saved].sort((a, b) => a.date.localeCompare(b.date));
      });

      
      setStatus('DONE');
      setNotes('');
    } catch (err: any) {
      console.error(err);

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para alterar sua agenda.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }

      if (axios.isAxiosError(err) && err.response?.status === 422) {
        Alert.alert('Dados inválidos', 'Verifique a data e os campos preenchidos.');
        return;
      }

      Alert.alert('Erro', 'Não foi possível salvar o dia no calendário.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteEntry(entryId: string) {
    Alert.alert(
      'Excluir dia',
      'Tem certeza que deseja apagar este dia do calendário?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCalendarEntry(entryId);
              setEntries((prev) => prev.filter((e) => e.id !== entryId));
            } catch (err: any) {
              console.error(err);

              if (axios.isAxiosError(err) && err.response?.status === 401) {
                Alert.alert(
                  'Sessão expirada',
                  'Faça login novamente para alterar seu calendário.',
                  [{ text: 'Ir para login', onPress: () => router.replace('/') }],
                );
                return;
              }

              Alert.alert('Erro', 'Não foi possível apagar o dia.');
            }
          },
        },
      ],
    );
  }

  function renderWorkoutChip(item: Workout) {
    const selected = String(item.id) === selectedWorkoutId;
    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.exerciseChip,
          selected && styles.exerciseChipSelected,
        ]}
        onPress={() =>
          setSelectedWorkoutId(selected ? null : String(item.id))
        }
      >
        <ThemedText
          style={[
            styles.exerciseChipText,
            selected && styles.exerciseChipTextSelected,
          ]}
        >
          {item.name}
        </ThemedText>
      </TouchableOpacity>
    );
  }

  function renderStatusChip(option: { value: DayStatus; label: string }) {
    const selected = option.value === status;
    return (
      <TouchableOpacity
        key={option.value}
        style={[
          styles.statusChip,
          selected && styles.statusChipSelected,
        ]}
        onPress={() => setStatus(option.value)}
      >
        <ThemedText
          style={[
            styles.statusChipText,
            selected && styles.statusChipTextSelected,
          ]}
        >
          {option.label}
        </ThemedText>
      </TouchableOpacity>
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
              name="calendar"
            />
            <View>
              <ThemedText
                type="title"
                style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
              >
                Calendário
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                Agende seus treinos por dia e acompanhe se foi concluído ou perdido.
              </ThemedText>
            </View>
          </View>

          {/* CARD FORM */}
          <View style={styles.card}>
            <ThemedText style={styles.cardTitle}>Dia do calendário</ThemedText>

            <View style={styles.form}>
              <ThemedText style={styles.sectionLabel}>Data (DD/MM/AAAA)</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="09/12/2025"
                placeholderTextColor="#9ca3af"
                value={dateBr}
                onChangeText={setDateBr}
              />

              <ThemedText style={styles.sectionLabel}>Ficha de treino (opcional)</ThemedText>
              <View style={styles.exercisesRow}>
                {workouts.length === 0 ? (
                  <ThemedText style={styles.emptyText}>
                    Nenhuma ficha cadastrada.
                  </ThemedText>
                ) : (
                  <FlatList
                    data={workouts}
                    keyExtractor={(item) => String(item.id)}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                    renderItem={({ item }) => renderWorkoutChip(item)}
                  />
                )}
              </View>

              <ThemedText style={styles.sectionLabel}>Status do dia</ThemedText>
              <View style={styles.statusRow}>
                {STATUS_OPTIONS.map(renderStatusChip)}
              </View>

              <ThemedText style={styles.sectionLabel}>Anotações</ThemedText>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                placeholder="Observações do treino / descanso..."
                placeholderTextColor="#9ca3af"
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={500}
              />

              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary]}
                onPress={handleSaveEntry}
                disabled={submitting}
              >
                <ThemedText style={styles.buttonText}>
                  {submitting ? 'Salvando...' : 'Salvar dia'}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* LISTA DE ENTRADAS DO MÊS */}
          <View style={styles.listContainer}>
            <ThemedText style={styles.sectionTitle}>Entradas do mês</ThemedText>

            {loading ? (
              <ActivityIndicator style={{ marginTop: 16 }} />
            ) : (
              <FlatList
                data={entries}
                keyExtractor={(item) => String(item.id)}
                scrollEnabled={false}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <ThemedText style={styles.emptyText}>
                    Nenhuma entrada nesse mês.
                  </ThemedText>
                }
                renderItem={({ item }) => (
                  <View style={styles.workoutItem}>
                    <View style={styles.entryHeader}>
                      <ThemedText style={styles.workoutName}>
                        {isoToBr(item.date)} — {item.status === 'DONE' ? 'Concluído' : 'Perdido'}
                      </ThemedText>
                      <TouchableOpacity onPress={() => handleDeleteEntry(item.id)}>
                        <IconSymbol size={18} name="trash" color="#f97373" />
                      </TouchableOpacity>
                    </View>

                    <ThemedText style={styles.workoutDescription}>
                      {item.workout_name
                        ? `Ficha: ${item.workout_name}`
                        : 'Sem ficha vinculada'}
                    </ThemedText>
                    {item.notes ? (
                      <ThemedText style={styles.workoutExerciseLine}>
                        {item.notes}
                      </ThemedText>
                    ) : null}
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
  statusRow: {
    flexDirection: 'row',
    gap: 8,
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
  statusChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#4b5563',
    backgroundColor: '#020617',
  },
  statusChipSelected: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  statusChipText: {
    fontSize: 13,
    color: '#e5e7eb',
  },
  statusChipTextSelected: {
    color: '#020617',
    fontWeight: '600',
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
  buttonText: {
    color: '#020617',
    fontWeight: '600',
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
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    marginTop: 4,
  },
});
