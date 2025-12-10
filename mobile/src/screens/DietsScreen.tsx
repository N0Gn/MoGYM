import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import { getDiets } from "../api/api";

type Diet = {
  id: string;
  name: string;
  description: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
};

export default function DietsScreen() {
  const { token } = useAuth();
  const [diets, setDiets] = useState<Diet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!token) return;
      try {
        const data = await getDiets(token);
        setDiets(data);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  if (!token) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Faça login para ver suas dietas.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Carregando dietas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={diets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            {item.description ? (
              <Text style={styles.desc}>{item.description}</Text>
            ) : null}
            <Text style={styles.macros}>
              {item.calories.toFixed(0)} kcal •{" "}
              {item.protein.toFixed(1)}g P •{" "}
              {item.carbs.toFixed(1)}g C •{" "}
              {item.fats.toFixed(1)}g G
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.text}>
            Nenhuma dieta cadastrada ainda.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020617" },
  center: {
    flex: 1,
    backgroundColor: "#020617",
    alignItems: "center",
    justifyContent: "center",
  },
  text: { color: "#e5e7eb", textAlign: "center" },
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  name: { color: "#f9fafb", fontSize: 16, fontWeight: "600" },
  desc: { color: "#9ca3af", marginTop: 4, fontSize: 13 },
  macros: { color: "#a5b4fc", marginTop: 8, fontSize: 12 },
});
