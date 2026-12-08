import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { IconFolder, IconCheck, IconCalendar } from '../components/Icons';
import { fmtFecha, hoy } from '../utils/format';

export default function Dashboard() {
  const [areas, setAreas] = useState([]);
  const [metricas, setMetricas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Las métricas las calcula la API (GET /dashboard); no se descargan todas las tareas
  useEffect(() => {
    const load = async () => {
      try {
        const [m, a] = await Promise.all([api.get('/dashboard'), api.get('/areas')]);
        setMetricas(m.data);
        setAreas(a.data);
      } catch {
        setError('No se pudieron cargar las métricas.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getArea = (id) => areas.find((a) => a.id === id);
  const proximas = metricas?.proximas ?? [];

  const stats = [
    { to: '/areas', label: 'Áreas', value: metricas?.total_areas ?? 0, hint: 'Estudio, trabajo, personal…', icon: <IconFolder /> },
    { to: '/tareas', label: 'Tareas', value: metricas?.total_tareas ?? 0, hint: 'En todas tus áreas', icon: <IconCheck /> },
    { to: '/bloques', label: 'Bloques de horario', value: metricas?.total_bloques ?? 0, hint: 'Tu semana fija', icon: <IconCalendar /> },
  ];

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Panel principal</h1>
          <p>¿Qué vamos a organizar hoy?</p>
        </div>
      </header>

      <div className="stats-grid">
        {stats.map((s) => (
          <Link key={s.to} to={s.to} className="stat-card">
            <div className="stat-top">
              <span>{s.label}</span>
              <span className="stat-icon">{s.icon}</span>
            </div>
            <div className="stat-value">{loading ? '–' : s.value}</div>
            <div className="stat-hint">{s.hint}</div>
          </Link>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {metricas && (
        <>
          <div className="stats-grid">
            {[
              ['Completado', `${metricas.porcentaje_completado}%`, `${metricas.por_estado.hecha} tareas hechas`],
              ['Vencidas', metricas.vencidas, 'Sin terminar y fuera de plazo'],
              ['Horas pendientes', Math.round(metricas.minutos_pendientes / 60), 'Según tus estimaciones'],
            ].map(([label, value, hint]) => (
              <div key={label} className="stat-card">
                <div className="stat-top">
                  <span>{label}</span>
                </div>
                <div className="stat-value">{value}</div>
                <div className="stat-hint">{hint}</div>
              </div>
            ))}
          </div>

          <section className="panel">
            <h3 className="panel-title">Distribución de tareas</h3>
            <p>
              Pendientes: {metricas.por_estado.pendiente} · En curso: {metricas.por_estado.en_curso} · Hechas:{' '}
              {metricas.por_estado.hecha}
            </p>
            {metricas.por_area.map((a) => (
              <div key={a.id} className="upcoming-item">
                <div className="upcoming-main">
                  <span className="dot" style={{ background: a.color }} />
                  <span className="upcoming-title">{a.nombre}</span>
                </div>
                <progress value={a.total} max={metricas.total_tareas} />
                <span>{a.total}</span>
              </div>
            ))}
          </section>
        </>
      )}

      <section className="panel">
        <h3 className="panel-title">Próximas fechas límite</h3>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
          </div>
        ) : proximas.length === 0 ? (
          <div className="empty">
            Aún no hay tareas con fecha límite. Crea una en la sección Tareas.
          </div>
        ) : (
          <div className="upcoming">
            {proximas.map((t) => {
              const area = getArea(t.area_id);
              const vencida = String(t.fecha_limite).slice(0, 10) < hoy();
              return (
                <div key={t.id} className="upcoming-item">
                  <div className="upcoming-main">
                    <span className="dot" style={{ background: area?.color || '#6b6b84' }} />
                    <span className="upcoming-title">{t.titulo}</span>
                    <span className={`badge badge-${t.prioridad || 'media'}`}>{t.prioridad}</span>
                  </div>
                  <span className={`upcoming-date${vencida ? ' overdue' : ''}`}>
                    {fmtFecha(t.fecha_limite)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
