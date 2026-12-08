import api from './api';

// Capa de servicios hacia la API: las pantallas no conocen URLs ni axios.
// La lógica de negocio y las validaciones viven en Rails; aquí solo se envían y reciben datos.

// todos=true: solo tiene efecto si el usuario es admin (la API lo ignora para los demás)
// Búsqueda, filtro por estado y paginación los resuelve la API
export const listTareas = async ({ todos = false, q = '', estado = '', page = 1 } = {}) => {
  const params = {};
  if (todos) params.todos = true;
  if (q) params.q = q;
  if (estado) params.estado = estado;
  if (page > 1) params.page = page;
  const { data, headers } = await api.get('/tareas', { params });
  return { tareas: data, totalPages: Number(headers?.['x-total-pages'] || 1) };
};

export const getDashboard = async ({ todos = false } = {}) => {
  const { data } = await api.get('/dashboard', { params: todos ? { todos: true } : {} });
  return data;
};

export const getTarea = async (id) => {
  const { data } = await api.get(`/tareas/${id}`);
  return data;
};

// Rails espera los datos dentro de la clave "tarea" (strong params)
export const createTarea = async (tarea) => {
  const { data } = await api.post('/tareas', { tarea });
  return data;
};

export const updateTarea = async (id, tarea) => {
  const { data } = await api.patch(`/tareas/${id}`, { tarea });
  return data;
};

export const deleteTarea = (id) => api.delete(`/tareas/${id}`);

export const listAreas = async () => {
  const { data } = await api.get('/areas');
  return data;
};
