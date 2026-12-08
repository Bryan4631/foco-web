import { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Button, ErrorView, LoadingView } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getDashboard, listTareas } from '../services/tareasService';
import { colors, prioridadColor } from '../theme';
import { parseApiError } from '../utils/errors';

export default function TareasScreen({ navigation }) {
  const { isAdmin } = useAuth();
  const [tareas, setTareas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [verTodas, setVerTodas] = useState(false); // solo se muestra al admin

  const [q, setQ] = useState('');
  const [busqueda, setBusqueda] = useState(''); // texto ya enviado a la API
  const [estado, setEstado] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [resumen, setResumen] = useState(null);

  const cargar = useCallback(
    async (esRefresco = false) => {
      // El indicador de pantalla completa solo sale en la primera carga (loading parte en true)
      if (esRefresco) setRefreshing(true);
      setError(null);
      try {
        const todos = isAdmin && verTodas;
        const [lista, metricas] = await Promise.all([
          listTareas({ todos, q: busqueda, estado, page }),
          getDashboard({ todos }),
        ]);
        setTareas(lista.tareas);
        setTotalPages(Math.max(lista.totalPages, 1));
        setResumen(metricas);
      } catch (e) {
        setError(parseApiError(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, verTodas, busqueda, estado, page]
  );

  // Recarga cada vez que la pantalla vuelve a estar en foco (ej. después de crear o editar)
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  // Botones del encabezado: "Usuarios" solo existe para el rol admin
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerButtons}>
          {isAdmin && (
            <Pressable onPress={() => navigation.navigate('Usuarios')} accessibilityLabel="Usuarios">
              <Text style={styles.headerLink}>Usuarios</Text>
            </Pressable>
          )}
          <Pressable onPress={() => navigation.navigate('Perfil')} accessibilityLabel="Perfil">
            <Text style={styles.headerLink}>Perfil</Text>
          </Pressable>
        </View>
      ),
    });
  }, [navigation, isAdmin]);

  if (loading) return <LoadingView text="Cargando tareas..." />;
  if (error) return <ErrorView message={error.message} onRetry={() => cargar()} />;

  return (
    <View style={styles.container}>
      {isAdmin && (
        <View style={styles.adminRow}>
          <Text style={styles.adminText}>Ver tareas de todos los usuarios</Text>
          <Switch
            value={verTodas}
            onValueChange={(valor) => {
              setVerTodas(valor);
              setPage(1);
            }}
          />
        </View>
      )}

      <View style={styles.filtros}>
        {resumen && (
          <View style={styles.stats}>
            {[
              ['Tareas', resumen.total_tareas],
              ['Completado', `${resumen.porcentaje_completado}%`],
              ['Vencidas', resumen.vencidas],
            ].map(([label, valor]) => (
              <View key={label} style={styles.stat}>
                <Text style={styles.statValue}>{valor}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>
        )}
        <TextInput
          style={styles.search}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => {
            setBusqueda(q.trim());
            setPage(1);
          }}
          returnKeyType="search"
          placeholder="Buscar tarea y presionar Enter"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Buscar tarea"
        />
        <View style={styles.chips}>
          {[['', 'Todas'], ['pendiente', 'Pendientes'], ['en_curso', 'En curso'], ['hecha', 'Hechas']].map(([valor, texto]) => (
            <Pressable
              key={texto}
              onPress={() => {
                setEstado(valor);
                setPage(1);
              }}
              style={[styles.chip, estado === valor && styles.chipActivo]}
              accessibilityRole="button"
            >
              <Text style={estado === valor ? styles.chipTextoActivo : styles.adminText}>{texto}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={tareas}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => cargar(true)} />}
        ListEmptyComponent={<Text style={styles.empty}>No hay tareas que mostrar.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate('TareaDetalle', { id: item.id })}
            accessibilityRole="button"
            accessibilityLabel={`Tarea ${item.titulo}`}
          >
            <View style={[styles.dot, { backgroundColor: prioridadColor[item.prioridad] }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.titulo, item.estado === 'hecha' && styles.hecha]}>{item.titulo}</Text>
              <Text style={styles.meta}>
                {item.estado.replace('_', ' ')}
                {item.fecha_limite ? ` · vence ${item.fecha_limite}` : ''}
              </Text>
            </View>
            <Text style={[styles.badge, { color: prioridadColor[item.prioridad], borderColor: prioridadColor[item.prioridad] }]}>
              {item.prioridad}
            </Text>
          </Pressable>
        )}
      />

      <View style={styles.footer}>
        {totalPages > 1 && (
          <View style={styles.pager}>
            <Pressable disabled={page <= 1} onPress={() => setPage(page - 1)}>
              <Text style={[styles.headerLink, page <= 1 && styles.meta]}>Anterior</Text>
            </Pressable>
            <Text style={styles.meta}>Página {page} de {totalPages}</Text>
            <Pressable disabled={page >= totalPages} onPress={() => setPage(page + 1)}>
              <Text style={[styles.headerLink, page >= totalPages && styles.meta]}>Siguiente</Text>
            </Pressable>
          </View>
        )}
        <Button title="Nueva tarea" onPress={() => navigation.navigate('TareaForm', {})} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  headerButtons: { flexDirection: 'row', gap: 16 },
  headerLink: { color: colors.primaryText, fontWeight: '600' },
  adminRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingBottom: 0 },
  adminText: { color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  dot: { width: 12, height: 12, borderRadius: 6 },
  titulo: { fontSize: 16, fontWeight: '600', color: colors.text },
  hecha: { textDecorationLine: 'line-through', color: colors.muted },
  meta: { color: colors.muted, marginTop: 2 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
  footer: { padding: 16, gap: 10 },
  filtros: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  search: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, backgroundColor: colors.input, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTextoActivo: { color: '#fff' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12 },
  statValue: { color: colors.text, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.muted, fontSize: 12 },
  badge: { fontSize: 11, fontWeight: '700', borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, textTransform: 'uppercase' },
  pager: { flexDirection: 'row', justifyContent: 'space-between' },
});
