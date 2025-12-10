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
} from 'react-native';

import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { IconSymbol } from '../../components/ui/icon-symbol';
import { Fonts } from '../../constants/theme';
import { createExercise, Exercise, listExercises } from '../../api/exercises';

export default function ExercisesScreen() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [maxLoad, setMaxLoad] = useState('');

  async function load() {
    try {
      setLoading(true);
      const data = await listExercises();
      setExercises(data);
    } catch (err) {
      console.error(err);
      Alert.alert('Erro', 'Não foi possível carregar os exercícios.');
    } finally {
      setLoading(false);
    }
  }

  function validate() {
    if (!name.trim()) {
      Alert.alert('Atenção', 'O nome do exercício é obrigatório.');
      return false;
    }

    // Nome do exercício não pode ser só número
    if (/^\d+$/.test(name.trim())) {
      Alert.alert('Atenção', 'O nome do exercício não pode ser apenas números.');
      return false;
    }

    if (muscleGroup && /[0-9]/.test(muscleGroup)) {
      Alert.alert('Atenção', 'O grupo muscular não deve conter números.');
      return false;
    }

    if (maxLoad) {
      const n = Number(maxLoad.replace(',', '.'));
      if (Number.isNaN(n) || n < 0) {
        Alert.alert('Atenção', 'Informe uma carga máxima válida (número positivo).');
        return false;
      }
    }

    return true;
  }

  async function handleCreate() {
    if (!validate()) return;

    try {
      setSubmitting(true);

      const payload = {
        name: name.trim(),
        muscle_group: muscleGroup.trim() || undefined,
        max_load: maxLoad ? Number(maxLoad.replace(',', '.')) : undefined,
      };

      const created = await createExercise(payload);
      setExercises((prev) => [...prev, created]);

      setName('');
      setMuscleGroup('');
      setMaxLoad('');
    } catch (err) {
      console.error(err);
      Alert.alert('Erro', 'Não foi possível cadastrar o exercício.');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <ThemedView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <IconSymbol
            size={40}
            color="#22c55e"
            name="figure.strengthtraining.functional"
          />
          <View>
            <ThemedText
              type="title"
              style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
            >
              Exercícios
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              Cadastre os exercícios que você usa nos treinos.
            </ThemedText>
          </View>
        </View>

        {/* CARD FORM */}
        <View style={styles.card}>
          <ThemedText style={styles.cardTitle}>Novo exercício</ThemedText>
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Nome do exercício (ex: Supino reto)"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="Grupo muscular (ex: Peito)"
              placeholderTextColor="#9ca3af"
              value={muscleGroup}
              onChangeText={setMuscleGroup}
            />

            <TextInput
              style={styles.input}
              placeholder="Carga máxima (kg) opcional"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={maxLoad}
              onChangeText={setMaxLoad}
            />

            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleCreate}
              disabled={submitting}
            >
              <ThemedText style={styles.buttonText}>
                {submitting ? 'Salvando...' : 'Adicionar exercício'}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* LISTA */}
        <View style={styles.listContainer}>
          <ThemedText style={styles.sectionTitle}>Meus exercícios</ThemedText>

          {loading ? (
            <ActivityIndicator style={{ marginTop: 16 }} />
          ) : (
            <FlatList
              data={exercises}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <ThemedText style={styles.emptyText}>
                  Você ainda não cadastrou nenhum exercício.
                </ThemedText>
              }
              renderItem={({ item }) => (
                <View style={styles.exerciseItem}>
                  <View style={{ flex: 1 }}>
                    <ThemedText style={styles.exerciseName}>{item.name}</ThemedText>
                    {item.muscle_group ? (
                      <ThemedText style={styles.exerciseMeta}>
                        Grupo muscular: {item.muscle_group}
                      </ThemedText>
                    ) : null}
                    {item.max_load != null ? (
                      <ThemedText style={styles.exerciseMeta}>
                        Carga máxima: {item.max_load} kg
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              )}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: '#020617', 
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
    paddingVertical: 10,
    color: '#e5e7eb',
    fontSize: 14,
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
    flex: 1,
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
    paddingBottom: 32,
    gap: 8,
  },
  emptyText: {
    marginTop: 12,
    color: '#9ca3af',
    fontSize: 13,
  },
  exerciseItem: {
    backgroundColor: '#0b1120',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  exerciseName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e5e7eb',
  },
  exerciseMeta: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
});
