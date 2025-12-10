import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const { signIn, loading, error } = useAuth();
  const [email, setEmail] = useState("teste@teste.com");
  const [password, setPassword] = useState("senhaforte123"); 

  async function handleLogin() {
    await signIn(email, password);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MoGym</Text>
      <Text style={styles.subtitle}>Entre para acessar seus treinos</Text>

      <TextInput
        style={styles.input}
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Senha"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Entrar</Text>}
      </TouchableOpacity>

      <Text style={styles.hint}>
        O cadastro de usuário é feito pela API (POST /auth/register).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#050816",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#a0a0b2",
    marginBottom: 24,
  },
  input: {
    width: "100%",
    backgroundColor: "#111827",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#fff",
    marginBottom: 12,
  },
  button: {
    width: "100%",
    backgroundColor: "#22c55e",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: {
    color: "#020617",
    fontWeight: "600",
    fontSize: 16,
  },
  error: {
    color: "#f97373",
    marginBottom: 8,
  },
  hint: {
    marginTop: 16,
    fontSize: 11,
    color: "#64748b",
    textAlign: "center",
  },
});
