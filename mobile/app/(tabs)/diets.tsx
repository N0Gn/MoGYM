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

import { listDiets, createDiet, deleteDiet, Diet } from '../../api/diets';

type DietForm = {
  name: string;
  description: string;
  calories: string;
  protein: string;
  carbs: string;
  fats: string;
};

export default function DietsScreen() {
  const router = useRouter();

  const [form, setForm] = useState<DietForm>({
    name: '',
    description: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
  });

  const [diets, setDiets] = useState<Diet[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends keyof DietForm>(field: K, value: DietForm[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function loadDiets() {
    try {
      setLoading(true);
      const data = await listDiets();
      setDiets(data);
    } catch (err: any) {
      console.error(err);
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para ver suas dietas.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }
      Alert.alert('Erro', 'Não foi possível carregar as dietas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDiets();
  }, []);

  function validate(): string | null {
    if (!form.name.trim()) {
      return 'Informe o nome da dieta/alimento.';
    }

    const fields = ['calories', 'protein', 'carbs', 'fats'] as const;
    for (const f of fields) {
      const raw = form[f].trim();
      if (!raw) continue; // opcional
      const num = Number(raw.replace(',', '.'));
      if (Number.isNaN(num) || num < 0) {
        return `Valor inválido em "${f}". Use apenas números positivos.`;
      }
    }

    return null;
  }

  async function handleCreateDiet() {
    const error = validate();
    if (error) {
      Alert.alert('Atenção', error);
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        calories: form.calories ? Number(form.calories.replace(',', '.')) : undefined,
        protein: form.protein ? Number(form.protein.replace(',', '.')) : undefined,
        carbs: form.carbs ? Number(form.carbs.replace(',', '.')) : undefined,
        fats: form.fats ? Number(form.fats.replace(',', '.')) : undefined,
      };

      const created = await createDiet(payload);

      setDiets((prev) => [created, ...prev]);

      setForm({
        name: '',
        description: '',
        calories: '',
        protein: '',
        carbs: '',
        fats: '',
      });
    } catch (err: any) {
      console.error(err);

      if (axios.isAxiosError(err) && err.response?.status === 401) {
        Alert.alert(
          'Sessão expirada',
          'Faça login novamente para cadastrar dietas.',
          [{ text: 'Ir para login', onPress: () => router.replace('/') }],
        );
        return;
      }

      if (axios.isAxiosError(err) && err.response?.status === 422) {
        Alert.alert('Dados inválidos', 'Verifique os campos preenchidos.');
        return;
      }

      Alert.alert('Erro', 'Não foi possível salvar a dieta.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteDiet(id: string) {
    Alert.alert(
      'Excluir dieta',
      'Tem certeza que deseja apagar esta dieta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDiet(id);
              setDiets((prev) => prev.filter((d) => d.id !== id));
            } catch (err: any) {
              console.error(err);

              if (axios.isAxiosError(err) && err.response?.status === 401) {
                Alert.alert(
                  'Sessão expirada',
                  'Faça login novamente para alterar suas dietas.',
                  [{ text: 'Ir para login', onPress: () => router.replace('/') }],
                );
                return;
              }

              Alert.alert('Erro', 'Não foi possível apagar a dieta.');
            }
          },
        },
      ],
    );
  }

  function renderDietItem({ item }: { item: Diet }) {
    return (
      <View style={styles.dietItem}>
        <View style={styles.dietHeader}>
          <ThemedText style={styles.dietName}>{item.name}</ThemedText>
          <TouchableOpacity onPress={() => handleDeleteDiet(item.id)}>
            <IconSymbol size={18} name="trash" color="#f97373" />
          </TouchableOpacity>
        </View>

        {item.description ? (
          <ThemedText style={styles.dietDescription}>{item.description}</ThemedText>
        ) : null}

        <View style={styles.macrosRow}>
          <ThemedText style={styles.macroText}>
            kcal: {item.calories}
          </ThemedText>
          <ThemedText style={styles.macroText}>
            P: {item.protein} g
          </ThemedText>
          <ThemedText style={styles.macroText}>
            C: {item.carbs} g
          </ThemedText>
          <ThemedText style={styles.macroText}>
            G: {item.fats} g
          </ThemedText>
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
              name="fork.knife.circle"
            />
            <View>
              <ThemedText
                type="title"
                style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
              >
                Dietas
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                Cadastre alimentos/dietas com macros opcionais.
              </ThemedText>
            </View>
          </View>

          {/* CARD FORM */}
          <View style={styles.card}>
            <ThemedText style={styles.cardTitle}>Nova dieta / alimento</ThemedText>

            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Nome (ex: Café da manhã, Arroz, Frango...)"
                placeholderTextColor="#9ca3af"
                value={form.name}
                onChangeText={(v) => updateField('name', v)}
              />

              <TextInput
                style={[styles.input, styles.inputMultiline]}
                placeholder="Descrição (opcional)"
                placeholderTextColor="#9ca3af"
                value={form.description}
                onChangeText={(v) => updateField('description', v)}
                multiline
              />

              <View style={styles.row}>
                <View style={styles.rowItem}>
                  <ThemedText style={styles.smallLabel}>Calorias (kcal)</ThemedText>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 350"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={form.calories}
                    onChangeText={(v) => updateField('calories', v)}
                  />
                </View>
                <View style={styles.rowItem}>
                  <ThemedText style={styles.smallLabel}>Proteínas (g)</ThemedText>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 25"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={form.protein}
                    onChangeText={(v) => updateField('protein', v)}
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.rowItem}>
                  <ThemedText style={styles.smallLabel}>Carboidratos (g)</ThemedText>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 40"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={form.carbs}
                    onChangeText={(v) => updateField('carbs', v)}
                  />
                </View>
                <View style={styles.rowItem}>
                  <ThemedText style={styles.smallLabel}>Gorduras (g)</ThemedText>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 10"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={form.fats}
                    onChangeText={(v) => updateField('fats', v)}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.button, styles.buttonPrimary]}
                onPress={handleCreateDiet}
                disabled={submitting}
              >
                <ThemedText style={styles.buttonText}>
                  {submitting ? 'Salvando...' : 'Salvar dieta'}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* LISTA DE DIETAS */}
          <View style={styles.listContainer}>
            <ThemedText style={styles.sectionTitle}>Minhas dietas</ThemedText>

            {loading ? (
              <ActivityIndicator style={{ marginTop: 16 }} />
            ) : (
              <FlatList
                data={diets}
                keyExtractor={(item) => String(item.id)}
                scrollEnabled={false}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <ThemedText style={styles.emptyText}>
                    Nenhuma dieta cadastrada ainda.
                  </ThemedText>
                }
                renderItem={renderDietItem}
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
  dietItem: {
    backgroundColor: '#0b1120',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  dietHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dietName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e5e7eb',
  },
  dietDescription: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 2,
  },
  macrosRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  macroText: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
