import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

import { register } from '../api/auth';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { IconSymbol } from '../components/ui/icon-symbol';
import { Fonts } from '../constants/theme';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  function validate() {
    if (!name.trim() || !email.trim() || !password.trim() || !confirm.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return false;
    }

    
    if (/[0-9]/.test(name)) {
      Alert.alert('Atenção', 'O nome não pode conter números.');
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Atenção', 'Digite um e-mail válido.');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('Atenção', 'A senha deve ter pelo menos 6 caracteres.');
      return false;
    }

    if (password !== confirm) {
      Alert.alert('Atenção', 'As senhas não conferem.');
      return false;
    }

    return true;
  }

  async function handleRegister() {
    if (!validate()) return;

    try {
      setLoading(true);
      await register(name.trim(), email.trim(), password);
      Alert.alert('Sucesso', 'Conta criada com sucesso!', [
        {
          text: 'Ir para login',
          onPress: () => router.replace('/(tabs)/'),
        },
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert(
        'Erro',
        'Não foi possível criar a conta.\nVerifique os dados e se o backend está rodando.'
      );
    } finally {
      setLoading(false);
    }
  }

  function goBackToLogin() {
    router.back(); 
  }

  return (
    <ThemedView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* topo */}
        <View style={styles.header}>
          <IconSymbol
            size={64}
            color="#22c55e"
            name="person.badge.plus"
          />
          <ThemedText
            type="title"
            style={[styles.title, { fontFamily: Fonts?.rounded ?? undefined }]}
          >
            Criar conta
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Cadastre-se para começar a organizar seus treinos, calendário e dieta.
          </ThemedText>
        </View>

        {/* card de cadastro */}
        <View style={styles.card}>
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Nome completo"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="E-mail"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="Senha"
              placeholderTextColor="#9ca3af"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TextInput
              style={styles.input}
              placeholder="Confirmar senha"
              placeholderTextColor="#9ca3af"
              secureTextEntry
              value={confirm}
              onChangeText={setConfirm}
            />

            <TouchableOpacity
              style={[styles.button, styles.buttonPrimary]}
              onPress={handleRegister}
              disabled={loading}
            >
              <ThemedText style={styles.buttonText}>
                {loading ? 'Cadastrando...' : 'Cadastrar'}
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={goBackToLogin}
            >
              <ThemedText style={styles.buttonSecondaryText}>
                Já tenho conta
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* rodapé */}
        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>
            © {new Date().getFullYear()} MOGYM • Treine com organização
          </ThemedText>
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: 24,
    gap: 8,
  },
  title: {
    fontSize: 28,
    letterSpacing: 1,
    color: '#e5e7eb',
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#9ca3af',
  },
  card: {
    marginTop: 24,
    marginHorizontal: 24,
    backgroundColor: '#0b1120',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 8,
  },
  form: {
    gap: 12,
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
    marginTop: 8,
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: '#4b5563',
    backgroundColor: '#020617',
    marginTop: 4,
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
  footer: {
    marginTop: 'auto',
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
  },
});
