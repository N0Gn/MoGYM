import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import { getWorkouts } from "../api/api";

type WorkoutExercise = {
  id: string;
  exercise_name: string;
  sets: number;
  reps: number;
  load: number;
  rest_seconds: number;
};

type Workout = {
  id: string;
  name: string;
  description: string;
  exercises: WorkoutExercise[];
};

export default function WorkoutsScreen() {
  const { token } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!token) return;
      try {
        const data = await getWorkouts(token);
        setWorkouts(data);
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
        <Text style={styles.text}>Faça login para ver suas fichas.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Carregando fichas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={workouts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardSubtitle}>{item.description}</Text>

            {item.exercises.map((ex) => (
              <View key={ex.id} style={styles.exerciseRow}>
                <Text style={styles.exerciseName}>{ex.exercise_name}</Text>
                <Text style={styles.exerciseDetail}>
                  {ex.sets}x{ex.reps} • {ex.load} kg • descanso {ex.rest_seconds}s
                </Text>
              </View>
            ))}
          </View>
        )}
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
  text: { color: "#e5e7eb" },
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    color: "#f9fafb",
    fontSize: 18,
    fontWeight: "600",
  },
  cardSubtitle: {
    color: "#9ca3af",
    fontSize: 13,
    marginBottom: 8,
  },
  exerciseRow: {
    marginTop: 4,
  },
  exerciseName: {
    color: "#e5e7eb",
    fontWeight: "500",
  },
  exerciseDetail: {
    color: "#9ca3af",
    fontSize: 12,
  },
});
