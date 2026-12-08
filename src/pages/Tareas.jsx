import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { IconPlus } from '../components/Icons';
import { fmtFecha, hoy } from '../utils/format';

export default function Tareas() {
  const [tareas, setTareas] = useState([]);
  const [areas, setAreas] = useState([]); // Para el select de la relación
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estados del formulario
  const [titulo, setTitulo] = useState('');
  const [fecha_limite, setFecha_limite] = useState('');
  const [prioridad, setPrioridad] = useState('media');
  const [estimado_minutos, setEstimado_minutos] = useState(60);
  const [area_id, setArea_id] = useState('');
  const [editId, setEditId] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [estado, setEstado] = useState('pendiente');

  // Búsqueda, filtros y paginación (los resuelve la API)
  const [filtros, setFiltros] = useState({ q: '', estado: '', prioridad: '', area_id: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [version, setVersion] = useState(0); // fuerza recargar tras guardar o eliminar

  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Pequeña espera para no llamar a la API en cada tecla
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [filtros, page, version]);

  const fetchData = async () => {
    try {
      // Cargamos tareas y áreas al mismo tiempo
      // Solo se envían los filtros que tienen valor
      const params = Object.fromEntries(Object.entries({ ...filtros, page }).filter(([, v]) => v !== ''));
      const [resTareas, resAreas] = await Promise.all([api.get('/tareas', { params }), api.get('/areas')]);
      const paginas = Number(resTareas.headers['x-total-pages'] || 1);
      setTotal(Number(resTareas.headers['x-total-count'] || resTareas.data.length));
      setTotalPages(Math.max(paginas, 1));
      if (page > 1 && page > paginas) setPage(Math.max(paginas, 1));
      setError('');
      setTareas(resTareas.data);
      setAreas(resAreas.data);

      // Si hay áreas, seleccionamos la primera por defecto
      if (resAreas.data.length > 0 && !area_id) {
        setArea_id(resAreas.data[0].id);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/login');
      } else {
        setError('Error al cargar los datos.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});

    const payload = {
      tarea: {
        titulo,
        fecha_limite: fecha_limite || null, // Si está vacío, enviamos null
        prioridad,
        estimado_minutos,
        area_id,
        estado,
      },
    };

    try {
      if (editId) {
        await api.put(`/tareas/${editId}`, payload);
      } else {
        await api.post('/tareas', payload);
        setPage(1);
      }
      resetForm();
      setVersion((v) => v + 1);
    } catch (err) {
      // Manejo de error 422
      if (err.response?.status === 422) {
        setFormErrors(err.response.data.errors);
      } else {
        setError('Error al guardar la tarea.');
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Seguro que quieres eliminar esta tarea?')) return;
    try {
      await api.delete(`/tareas/${id}`);
      setVersion((v) => v + 1);
    } catch (err) {
      alert('Error al eliminar la tarea.');
    }
  };

  const handleEditClick = (tarea) => {
    setTitulo(tarea.titulo);
    setFecha_limite(tarea.fecha_limite || '');
    setPrioridad(tarea.prioridad || 'media');
    setEstimado_minutos(tarea.estimado_minutos || 60);
    setArea_id(tarea.area_id);
    setEditId(tarea.id);
    setEstado(tarea.estado || 'pendiente');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setTitulo('');
    setFecha_limite('');
    setPrioridad('media');
    setEstimado_minutos(60);
    setEditId(null);
    setEstado('pendiente');
    setFormErrors({});
  };

  // Al cambiar un filtro se vuelve a la primera página
  const cambiarFiltro = (campo) => (e) => {
    setFiltros({ ...filtros, [campo]: e.target.value });
    setPage(1);
  };

  const getArea = (id) => areas.find((a) => a.id === id);

  if (loading) {
    return (
      <div className="state-box">
        <div className="spinner" />
        <p>Cargando tareas...</p>
      </div>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Tareas</h1>
          <p>Todo lo que tienes por hacer, con su prioridad y fecha límite.</p>
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="panel">
        <h3 className="panel-title">{editId ? 'Editar tarea' : 'Nueva tarea'}</h3>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="titulo">Título</label>
            <input
              id="titulo"
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Estudiar para la prueba"
            />
            {formErrors.titulo && <span className="field-error">{formErrors.titulo[0]}</span>}
          </div>

          <div className="field">
            <label htmlFor="area">Área</label>
            <select id="area" value={area_id} onChange={(e) => setArea_id(e.target.value)}>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
            {formErrors.area_id && <span className="field-error">{formErrors.area_id[0]}</span>}
          </div>

          <div className="field">
            <label htmlFor="fecha">Fecha límite</label>
            <input
              id="fecha"
              type="date"
              value={fecha_limite}
              onChange={(e) => setFecha_limite(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="prioridad">Prioridad</label>
            <select id="prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="estado">Estado</label>
            <select id="estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="pendiente">Pendiente</option>
              <option value="en_curso">En curso</option>
              <option value="hecha">Hecha</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="estimado">Estimado (minutos)</label>
            <input
              id="estimado"
              type="number"
              min="0"
              value={estimado_minutos}
              onChange={(e) => setEstimado_minutos(e.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            {!editId && <IconPlus />}
            {editId ? 'Guardar cambios' : 'Crear tarea'}
          </button>
          {editId && (
            <button type="button" onClick={resetForm} className="btn btn-ghost">
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="panel" style={{ marginTop: 24 }}>
        <h3 className="panel-title">Buscar y filtrar</h3>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="q">Buscar</label>
            <input id="q" type="search" value={filtros.q} onChange={cambiarFiltro('q')} placeholder="Título o descripción" />
          </div>
          <div className="field">
            <label htmlFor="f-estado">Estado</label>
            <select id="f-estado" value={filtros.estado} onChange={cambiarFiltro('estado')}>
              <option value="">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="en_curso">En curso</option>
              <option value="hecha">Hecha</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-prioridad">Prioridad</label>
            <select id="f-prioridad" value={filtros.prioridad} onChange={cambiarFiltro('prioridad')}>
              <option value="">Todas</option>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-area">Área</label>
            <select id="f-area" value={filtros.area_id} onChange={cambiarFiltro('area_id')}>
              <option value="">Todas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de tareas */}
      <div className="table-wrap" style={{ marginTop: 24 }}>
        <table>
          <thead>
            <tr>
              <th>Tarea</th>
              <th>Área</th>
              <th>Prioridad</th>
              <th>Fecha límite</th>
              <th className="th-actions">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {tareas.length === 0 && (
              <tr>
                <td colSpan="5">
                  <div className="empty" style={{ border: 'none' }}>
                    No hay tareas que mostrar.
                  </div>
                </td>
              </tr>
            )}

            {tareas.map((tarea) => {
              const area = getArea(tarea.area_id);
              const vencida = tarea.fecha_limite && String(tarea.fecha_limite).slice(0, 10) < hoy();
              return (
                <tr key={tarea.id}>
                  <td>
                    <div className="cell-title">{tarea.titulo}</div>
                    {tarea.estimado_minutos ? (
                      <div className="cell-sub">{tarea.estimado_minutos} min estimados</div>
                    ) : null}
                  </td>
                  <td data-label="Área">
                    <span className="cell-area">
                      <span className="dot" style={{ background: area?.color || '#6b6b84' }} />
                      {area ? area.nombre : 'Sin área'}
                    </span>
                  </td>
                  <td data-label="Prioridad">
                    <span className={`badge badge-${tarea.prioridad || 'media'}`}>{tarea.prioridad}</span>
                  </td>
                  <td data-label="Fecha límite" className={vencida ? 'overdue' : ''}>
                    {fmtFecha(tarea.fecha_limite)}
                  </td>
                  <td className="td-actions">
                    <div className="row-actions">
                      <button onClick={() => handleEditClick(tarea)} className="btn btn-ghost btn-sm">
                        Editar
                      </button>
                      <button onClick={() => handleDelete(tarea.id)} className="btn btn-danger-ghost btn-sm">
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="form-actions" style={{ alignItems: 'center' }}>
        <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Anterior
        </button>
        <span>
          Página {page} de {totalPages} · {total} tareas
        </span>
        <button type="button" className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Siguiente
        </button>
      </div>
    </>
  );
}
