
import React, { useEffect, useMemo, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';

import animalsService, { Animal } from '../../../services/animalService';

type AnimalType = 'gato' | 'cachorro';
interface AnimalForm {
  data: string;
  tipoAnimal: AnimalType;
  quantidade: string;
}

function getTodayDateInput() {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');

  return `${day}-${month}-${today.getFullYear()}`;
}

function createInitialForm(): AnimalForm {
  return {
    data: getTodayDateInput(),
    tipoAnimal: 'gato',
    quantidade: '',
  };
}

function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

function formatLocalDate(value: string) {
  if (!value) return '';

  const [year, month, day] = value.slice(0, 10).split('-');

  return `${day}-${month}-${year}`;
}

function formatDateForInput(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-');

  return `${day}-${month}-${year}`;
}

function formatDateForDatabase(value: string) {
  const [day, month, year] = value.split('-');

  return `${year}-${month}-${day}`;
}

function getDateValue(value: string) {
  return value ? value.slice(0, 10) : '';
}

export default function DashAnimal() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Cadastro
  const [form, setForm] = useState<AnimalForm>(createInitialForm);

  // Filtros
  const [filterDay, setFilterDay] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterType, setFilterType] = useState<
    'todos' | AnimalType
  >('todos');

  // Edição
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<AnimalForm>(createInitialForm);

  // Carregar registros
  async function loadData() {
    try {
      setLoading(true);

      const dados = await animalsService.getAll();

      setAnimals(dados);
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar os registros.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Atualizar formulário
  function updateForm(
    field: keyof AnimalForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateEditForm(
    field: keyof AnimalForm,
    value: string
  ) {
    setEditForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Validar formulário
 
function validateForm(values: AnimalForm) {
  const data = values.data.trim();

  if (!/^\d{2}-\d{2}-\d{4}$/.test(data)) {
    Alert.alert('Atenção', 'Informe uma data válida (DD-MM-AAAA).');
    return false;
  }

  const [day, month, year] = data.split('-').map(Number);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    Alert.alert('Atenção', 'A data informada não existe.');
    return false;
  }

  if (!values.quantidade.trim()) {
    Alert.alert('Atenção', 'Informe a quantidade.');
    return false;
  }

  const quantidade = Number(values.quantidade);

  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    Alert.alert(
      'Atenção',
      'Informe uma quantidade inteira maior que zero.'
    );
    return false;
  }

  return true;
}

  // Cadastrar animal
  async function createAnimal() {
    if (!validateForm(form)) return;

    try {
      setSaving(true);

      await animalsService.create({
        data: formatDateForDatabase(form.data.trim()),
        tipoAnimal: form.tipoAnimal,
        quantidade: Number(form.quantidade),
      });

      setForm(createInitialForm());

      Alert.alert('Sucesso', 'Registro cadastrado com sucesso!');

      await loadData();
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível cadastrar o registro.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Iniciar edição
  function startEditing(item: Animal) {
    setEditingId(item.id);

    setEditForm({
      data: formatDateForInput(getDateValue(item.data)),
      tipoAnimal: item.tipoAnimal,
      quantidade: String(item.quantidade),
    });
  }

  // Atualizar registro
  async function updateAnimal() {
    if (editingId === null || !validateForm(editForm)) return;

    try {
      setSaving(true);

      await animalsService.update(editingId.toString(), {
        data: formatDateForDatabase(editForm.data.trim()),
        tipoAnimal: editForm.tipoAnimal,
        quantidade: Number(editForm.quantidade),
      });

      setEditingId(null);
      setEditForm(createInitialForm());

      Alert.alert('Sucesso', 'Registro atualizado com sucesso!');

      await loadData();
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar o registro.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Excluir registro
  function deleteAnimal(id: number) {
    Alert.alert(
      'Excluir registro',
      'Deseja realmente excluir este registro?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await animalsService.remove(id.toString());

              Alert.alert('Sucesso', 'Registro excluído.');

              await loadData();
            } catch (error) {
              Alert.alert(
                'Erro',
                error instanceof Error
                  ? error.message
                  : 'Não foi possível excluir o registro.'
              );
            }
          },
        },
      ]
    );
  }

  // Filtros
  const filteredAnimals = useMemo(() => {
    return animals
      .filter((item) => {
        const [year, month, day] = getDateValue(item.data).split('-');

        const byDay = !filterDay || day === filterDay.padStart(2, '0');
        const byMonth =
          !filterMonth || month === filterMonth.padStart(2, '0');
        const byYear = !filterYear || year === filterYear;

        const byType =
          filterType === 'todos' ||
          item.tipoAnimal === filterType;

        return byDay && byMonth && byYear && byType;
      })
      .sort(
        (a, b) =>
          new Date(b.data).getTime() -
          new Date(a.data).getTime()
      );
  }, [animals, filterDay, filterMonth, filterYear, filterType]);

  // Resumo
  const summary = useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    return animals.reduce(
      (total, item) => {
        const date = new Date(`${getDateValue(item.data)}T00:00:00`);

        if (Number.isNaN(date.getTime()) || date > today) {
          return total;
        }

        if (item.tipoAnimal === 'gato') {
          total.gatos += Number(item.quantidade);
        } else if (item.tipoAnimal === 'cachorro') {
          total.cachorros += Number(item.quantidade);
        }

        return total;
      },
      { gatos: 0, cachorros: 0 }
    );
  }, [animals]);

  // Campo reutilizável de formulário
  function renderForm(values: AnimalForm, editing = false) {
    const change = editing ? updateEditForm : updateForm;

    return (
      <View className="gap-4">
        <View>
          <Text className="mb-2 font-semibold text-gray-700">
            Data do registro
          </Text>

          <TextInput
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-800"
            placeholder="DD-MM-AAAA"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            value={values.data}
            onChangeText={(value) => change('data', formatDateInput(value))}
            maxLength={10}
          />
        </View>

        <View>
          <Text className="mb-2 font-semibold text-gray-700">
            Tipo de animal
          </Text>

          <View className="flex-row gap-3">
            {(['gato', 'cachorro'] as AnimalType[]).map((type) => (
              <Pressable
                key={type}
                onPress={() => change('tipoAnimal', type)}
                className={`flex-1 items-center rounded-xl border p-3 ${
                  values.tipoAnimal === type
                    ? 'border-[#8754BF] bg-[#8754BF]'
                    : 'border-gray-300 bg-white'
                }`}
              >
                <Text
                  className={`font-semibold capitalize ${
                    values.tipoAnimal === type
                      ? 'text-white'
                      : 'text-gray-700'
                  }`}
                >
                  {type}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View>
          <Text className="mb-2 font-semibold text-gray-700">
            Quantidade
          </Text>

          <TextInput
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-800"
            placeholder="Digite a quantidade"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            value={values.quantidade}
            onChangeText={(value) => change('quantidade', value)}
          />
        </View>

        <View className="flex-row gap-3">
          <Pressable
            onPress={editing ? updateAnimal : createAnimal}
            disabled={saving}
            className="flex-1 items-center rounded-xl bg-[#8754BF] py-3"
          >
            <Text className="font-bold text-white">
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar'}
            </Text>
          </Pressable>

          {editing && (
            <Pressable
              onPress={() => {
                setEditingId(null);
                setEditForm(createInitialForm());
              }}
              className="items-center rounded-xl bg-gray-200 px-5 py-3"
            >
              <Text className="font-semibold text-gray-700">
                Cancelar
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#8754BF" />
        <Text className="mt-3 text-gray-600">
          Carregando registros...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        className="flex-1 bg-gray-50"
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
      <View className="mb-6">
        <Text className="text-2xl font-bold text-gray-800">
          Registro de animais
        </Text>

        <Text className="mt-1 text-sm text-gray-500">
          Gerencie os registros de animais castrados.
        </Text>
      </View>

      {/* RESUMO */}
      <View className="mb-6">
        <Text className="mb-3 text-lg font-bold text-gray-800">
          Quantidades registradas
        </Text>

        <View className="flex-row gap-3">
          <View className="flex-1 rounded-2xl bg-white p-4 shadow-sm">
            <Text className="text-sm text-gray-500">
              Gatos
            </Text>

            <Text className="mt-2 text-3xl font-bold text-[#8754BF]">
              {summary.gatos.toLocaleString('pt-BR')}
            </Text>

            <Text className="text-xs text-gray-400">
              castrados
            </Text>
          </View>

          <View className="flex-1 rounded-2xl bg-white p-4 shadow-sm">
            <Text className="text-sm text-gray-500">
              Cachorros
            </Text>

            <Text className="mt-2 text-3xl font-bold text-[#8754BF]">
              {summary.cachorros.toLocaleString('pt-BR')}
            </Text>

            <Text className="text-xs text-gray-400">
              castrados
            </Text>
          </View>
        </View>
      </View>

      {/* CADASTRO */}
      <View className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <Text className="mb-4 text-lg font-bold text-gray-800">
          Novo registro
        </Text>

        {renderForm(form)}
      </View>

      {/* FILTROS */}
      <View className="mb-4 rounded-2xl bg-white p-5 shadow-sm">
        <Text className="mb-3 text-lg font-bold text-gray-800">
          Filtrar registros
        </Text>

        <View className="mb-4 flex-row gap-3">
          <View className="flex-1 gap-2">
            <Text className="font-semibold text-gray-700">Dia</Text>
            <TextInput
              className="rounded-xl border border-gray-300 px-4 py-3 text-gray-800"
              placeholder="DD"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={filterDay}
              onChangeText={setFilterDay}
            />
          </View>

          <View className="flex-1 gap-2">
            <Text className="font-semibold text-gray-700">Mês</Text>
            <TextInput
              className="rounded-xl border border-gray-300 px-4 py-3 text-gray-800"
              placeholder="MM"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={filterMonth}
              onChangeText={setFilterMonth}
            />
          </View>

          <View className="flex-1 gap-2">
            <Text className="font-semibold text-gray-700">Ano</Text>
            <TextInput
              className="rounded-xl border border-gray-300 px-4 py-3 text-gray-800"
              placeholder="AAAA"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={filterYear}
              onChangeText={setFilterYear}
            />
          </View>
        </View>

        <Text className="mb-2 font-semibold text-gray-700">
          Tipo de animal
        </Text>

        <View className="flex-row gap-2">
          {(['todos', 'gato', 'cachorro'] as const).map((type) => (
            <Pressable
              key={type}
              onPress={() => setFilterType(type)}
              className={`flex-1 items-center rounded-xl border p-2 ${
                filterType === type
                  ? 'border-[#8754BF] bg-[#8754BF]'
                  : 'border-gray-300 bg-white'
              }`}
            >
              <Text
                className={`text-xs font-semibold capitalize ${
                  filterType === type
                    ? 'text-white'
                    : 'text-gray-700'
                }`}
              >
                {type}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => {
            setFilterDay('');
            setFilterMonth('');
            setFilterYear('');
            setFilterType('todos');
          }}
          className="mt-4 self-start"
        >
          <Text className="font-semibold text-[#8754BF]">
            Limpar filtros
          </Text>
        </Pressable>
      </View>

      {/* LISTAGEM */}
      <View>
        <Text className="mb-3 text-lg font-bold text-gray-800">
          Registros cadastrados ({filteredAnimals.length})
        </Text>

        {filteredAnimals.length === 0 ? (
          <View className="rounded-2xl bg-white p-6">
            <Text className="text-center text-gray-500">
              Nenhum registro encontrado.
            </Text>
          </View>
        ) : (
          filteredAnimals.map((item) => (
            <View
              key={item.id}
              className="mb-4 rounded-2xl bg-white p-5 shadow-sm"
            >
              {editingId === item.id ? (
                <>
                  <Text className="mb-4 text-lg font-bold text-gray-800">
                    Editar registro
                  </Text>

                  {renderForm(editForm, true)}
                </>
              ) : (
                <>
                  <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-lg font-bold capitalize text-gray-800">
                      {item.tipoAnimal}
                    </Text>

                    <View className="rounded-full bg-[#8754BF] px-3 py-1">
                      <Text className="text-xs font-semibold text-white">
                        Registro #{item.id}
                      </Text>
                    </View>
                  </View>

                  <View className="gap-2">
                    <Text className="text-gray-600">
                      Data: {formatLocalDate(item.data)}
                    </Text>

                    <Text className="text-gray-600">
                      Quantidade: {item.quantidade}
                    </Text>
                  </View>

                  <View className="mt-5 flex-row gap-3">
                    <Pressable
                      onPress={() => startEditing(item)}
                      className="flex-1 items-center rounded-xl bg-blue-50 py-3"
                    >
                      <Text className="font-semibold text-blue-700">
                        Editar
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => deleteAnimal(item.id)}
                      className="flex-1 items-center rounded-xl bg-red-50 py-3"
                    >
                      <Text className="font-semibold text-red-700">
                        Excluir
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          ))
        )}
      </View>

      <Pressable
        onPress={loadData}
        className="mt-2 items-center rounded-xl bg-gray-200 py-3"
      >
        <Text className="font-semibold text-gray-700">
          Atualizar registros
        </Text>
      </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
