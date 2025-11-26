import * as SQLite from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Definindo o tipo da Transação
interface Transaction {
  id: number;
  titulo: string;
  valor: number; // Agora guardamos número, não só texto
  tipo: 'entrada' | 'saida';
}

const db = SQLite.openDatabaseSync('carteira.db');

export default function FinanceScreen() {
  const [titulo, setTitulo] = useState('');
  const [valor, setValor] = useState('');
  const [transacoes, setTransacoes] = useState<Transaction[]>([]);
  const [saldo, setSaldo] = useState(0);

  // 1. Setup do Banco
  useEffect(() => {
    async function setup() {
      try {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS financas (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            titulo TEXT, 
            valor REAL, 
            tipo TEXT
          );
        `);
        await carregarDados();
      } catch (e) {
        console.log(e);
      }
    }
    setup();
  }, []);

  // 2. Carregar Dados e Calcular Saldo
  const carregarDados = async () => {
    try {
      const dados = await db.getAllAsync('SELECT * FROM financas') as Transaction[];
      setTransacoes(dados.reverse()); // Mostra os mais recentes primeiro

      // Cálculo do Saldo Total usando JavaScript
      const total = dados.reduce((acc, item) => {
        return item.tipo === 'entrada' ? acc + item.valor : acc - item.valor;
      }, 0);
      setSaldo(total);

    } catch (e) {
      console.log(e);
    }
  };

  // 3. Adicionar (Entrada ou Saída)
  const handleAdd = async (tipo: 'entrada' | 'saida') => {
    if (!titulo.trim() || !valor.trim()) return Alert.alert('Erro', 'Preencha tudo');

    const valorNumerico = parseFloat(valor.replace(',', '.')); // Corrige vírgula para ponto
    if (isNaN(valorNumerico)) return Alert.alert('Erro', 'Valor inválido');

    try {
      await db.runAsync(
        'INSERT INTO financas (titulo, valor, tipo) VALUES (?, ?, ?)', 
        [titulo, valorNumerico, tipo]
      );
      setTitulo('');
      setValor('');
      Keyboard.dismiss();
      await carregarDados();
    } catch (e) {
      Alert.alert('Erro', 'Falha ao salvar');
    }
  };

  // 4. Deletar Item
  const handleDelete = (id: number) => {
    Alert.alert("Apagar", "Remover este registro?", [
      { text: "Cancelar" },
      { 
        text: "Sim", 
        onPress: async () => {
          await db.runAsync('DELETE FROM financas WHERE id = ?', [id]);
          await carregarDados();
        } 
      }
    ]);
  };

  return (
    <View style={styles.container}>
      
      {/* CARD DE SALDO */}
      <View style={styles.cardSaldo}>
        <Text style={styles.lblSaldo}>Seu Saldo</Text>
        <Text style={[styles.txtSaldo, { color: saldo >= 0 ? '#2ecc71' : '#e74c3c' }]}>
          R$ {saldo.toFixed(2)}
        </Text>
      </View>

      {/* ÁREA DE INPUTS */}
      <View style={styles.inputArea}>
        <TextInput 
          style={styles.input} 
          placeholder="Descrição (ex: Almoço)" 
          value={titulo}
          onChangeText={setTitulo}
        />
        <TextInput 
          style={styles.input} 
          placeholder="Valor (ex: 20.50)" 
          keyboardType="numeric" // Teclado numérico
          value={valor}
          onChangeText={setValor}
        />
        
        <View style={styles.btnRow}>
          <TouchableOpacity onPress={() => handleAdd('entrada')} style={[styles.btn, styles.btnGreen]}>
            <Text style={styles.btnText}>+ Ganhei</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleAdd('saida')} style={[styles.btn, styles.btnRed]}>
            <Text style={styles.btnText}>- Gastei</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* LISTA DE EXTRATO */}
      <Text style={styles.sectionTitle}>Histórico</Text>
      
      <FlatList
        data={transacoes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity onLongPress={() => handleDelete(item.id)} style={styles.itemCard}>
            <View>
              <Text style={styles.itemTitle}>{item.titulo}</Text>
              <Text style={styles.itemType}>{item.tipo.toUpperCase()}</Text>
            </View>
            <Text style={[
              styles.itemValue, 
              { color: item.tipo === 'entrada' ? '#27ae60' : '#c0392b' }
            ]}>
              {item.tipo === 'entrada' ? '+' : '-'} R$ {item.valor.toFixed(2)}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5', padding: 20, paddingTop: 60 },
  
  // Estilo do Saldo
  cardSaldo: { backgroundColor: '#fff', padding: 20, borderRadius: 15, alignItems: 'center', marginBottom: 20, elevation: 5 },
  lblSaldo: { fontSize: 16, color: '#7f8c8d' },
  txtSaldo: { fontSize: 32, fontWeight: 'bold', marginTop: 5 },

  // Inputs
  inputArea: { marginBottom: 20 },
  input: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#ddd' },
  btnRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  btn: { flex: 1, padding: 15, borderRadius: 8, alignItems: 'center' },
  btnGreen: { backgroundColor: '#2ecc71' },
  btnRed: { backgroundColor: '#e74c3c' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  // Lista
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#34495e', marginBottom: 10 },
  itemCard: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '600', color: '#2c3e50' },
  itemType: { fontSize: 12, color: '#95a5a6', marginTop: 2 },
  itemValue: { fontSize: 16, fontWeight: 'bold' }
});