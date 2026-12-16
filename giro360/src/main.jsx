        <div className={`stat-icon ${accent ? 'orange-bg' : ''}`}>
          <Icon size={18} />
        </div>
      </div>
      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  )
}

function SectionTitle({ title, count }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">GIRO 360</div>
        <h2>{title}</h2>
      </div>
      <span className="muted-pill">{count} registros</span>
    </div>
  )
}

function SearchBox({ query, setQuery }) {
  return (
    <div className="searchbox">
      <Search size={16} />
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Buscar..."
      />
    </div>
  )
}

function NewsItem({ item }) {
  return (
    <article className="news-item">
      <div className="category-dot orange" />
      <div className="news-copy">
        <span>{item.category || 'Sem categoria'}</span>
        <b>{item.title}</b>
        <small>
          <Clock3 size={12} />
          {item.created_at
            ? new Date(item.created_at).toLocaleString('pt-BR')
            : 'Data não disponível'}
        </small>
      </div>
    </article>
  )
}

function Status({ status }) {
  const labels = {
    pending: 'Aguardando revisão',
    review: 'Em revisão',
    selected: 'Selecionada',
    rejected: 'Rejeitada',
    used: 'Utilizada',
    draft: 'Rascunho',
    approved: 'Aprovado',
    published: 'Publicado',
    editing: 'Em edição'
  };

  const value = String(status || 'Sem status');
  const label = labels[value.toLowerCase()] || value;

  return <span className="status-tag">{label}</span>
}

function Todo({ done, title, desc }) {
  return (
    <div className="todo">
      <div className={`todo-check ${done ? 'done' : ''}`}>
        {done && <Check size={13} />}
      </div>
      <div>
        <b>{title}</b>
        <small>{desc}</small>
      </div>
    </div>
  )
}

function Empty({ text }) {
  return <div className="empty">{text}</div>
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
