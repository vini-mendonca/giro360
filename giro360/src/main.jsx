
import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, Bell, Check, ChevronRight, CircleHelp,
  Clapperboard, Clock3, FileText, Film, Globe2,
  LayoutDashboard, Menu, Mic2, Newspaper, Plus,
  Search, Settings, ShieldCheck, Sparkles, Youtube,
  X, Save, Trash2
} from 'lucide-react'
import './style.css'

const initialNews = [
  {
    id: 1,
    category: 'Brasil',
    title: 'Exemplo de manchete para revisar antes de publicar',
    source: 'Fonte demonstrativa',
    content: '',
    time: 'Há 12 min',
    status: 'Aguardando checagem',
    color: 'orange'
  },
  {
    id: 2,
    category: 'Mundo',
    title: 'Exemplo de notícia internacional em acompanhamento',
    source: 'Fonte demonstrativa',
    content: '',
    time: 'Há 28 min',
    status: 'Em apuração',
    color: 'blue'
  },
  {
    id: 3,
    category: 'Tecnologia',
    title: 'Exemplo de novidade no setor de tecnologia',
    source: 'Fonte demonstrativa',
    content: '',
    time: 'Há 45 min',
    status: 'Selecionada',
    color: 'purple'
  }
]

const categories = [
  'Brasil',
  'Mundo',
  'Política',
  'Economia',
  'Esportes',
  'Tecnologia',
  'Entretenimento',
  'Saúde',
  'Ciência',
  'Outros'
]

const modalOverlay = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.78)',
  backdropFilter: 'blur(5px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1000
}

const modalStyle = {
  width: '100%',
  maxWidth: '600px',
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#15171d',
  border: '1px solid #30333d',
  borderRadius: '16px',
  padding: '26px',
  color: '#f5f5f5',
  boxShadow: '0 20px 80px rgba(0,0,0,0.5)'
}

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#20232c',
  border: '1px solid #383c47',
  borderRadius: '8px',
  padding: '12px',
  color: '#fff',
  fontSize: '14px',
  outline: 'none',
  marginTop: '7px'
}

function App() {
  const [tab, setTab] = useState('Visão geral')
  const [news, setNews] = useState(initialNews)
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [form, setForm] = useState({
    title: '',
    category: 'Brasil',
    source: '',
    content: ''
  })

  const [errors, setErrors] = useState({})

  const filtered = useMemo(
    () => news.filter(n =>
      `${n.title} ${n.category} ${n.source}`
        .toLowerCase()
        .includes(query.toLowerCase())
    ),
    [news, query]
  )

  const nav = [
    { name: 'Visão geral', icon: LayoutDashboard },
    { name: 'Notícias', icon: Newspaper },
    { name: 'Roteiros', icon: FileText },
    { name: 'Narrações', icon: Mic2 },
    { name: 'Vídeos', icon: Film },
    { name: 'Aprovações', icon: ShieldCheck }
  ]

  function openModal() {
    setForm({
      title: '',
      category: 'Brasil',
      source: '',
      content: ''
    })
    setErrors({})
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setErrors({})
  }

  function handleChange(e) {
    const { name, value } = e.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))

    setErrors(previous => ({
      ...previous,
      [name]: ''
    }))
  }

  function saveNews(e) {
    e.preventDefault()

    const newErrors = {}

    if (!form.title.trim()) {
      newErrors.title = 'Informe o título da pauta.'
    }

    if (!form.source.trim()) {
      newErrors.source = 'Informe a fonte da notícia.'
    }

    if (!form.content.trim()) {
      newErrors.content = 'Informe o conteúdo da notícia.'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    const colors = {
      Brasil: 'orange',
      Mundo: 'blue',
      Política: 'purple',
      Economia: 'blue',
      Esportes: 'orange',
      Tecnologia: 'purple',
      Entretenimento: 'orange',
      Saúde: 'blue',
      Ciência: 'purple',
      Outros: 'orange'
    }

    const newItem = {
      id: Date.now(),
      title: form.title.trim(),
      category: form.category,
      source: form.source.trim(),
      content: form.content.trim(),
      time: 'Agora',
      status: 'Aguardando checagem',
      color: colors[form.category] || 'orange'
    }

    setNews(previous => [newItem, ...previous])
    setTab('Notícias')
    setQuery('')
    setModalOpen(false)

    setNotice(
      'Pauta cadastrada com sucesso! Ela está aguardando checagem.'
    )
  }

  function deleteNews(id) {
    setNews(previous => previous.filter(item => item.id !== id))
    setNotice('Pauta removida da lista.')
  }

  return (
    <div className="app-shell">

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Globe2 size={22} />
            <span>↻</span>
          </div>
          <div>
            <b>GIRO <em>360</em></b>
            <small>INFORMAÇÃO SEM ENROLAÇÃO</small>
          </div>
        </div>

        <div className="workspace-label">
          ESTÚDIO DE NOTÍCIAS
        </div>

        <nav>
          {nav.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${tab === name ? 'active' : ''}`}
              onClick={() => {
                setTab(name)
                setMobileOpen(false)
              }}
            >
              <Icon size={18} />
              <span>{name}</span>

              {name === 'Aprovações' && (
                <i className="nav-count">2</i>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <Sparkles size={17} />
            <b>Central de produção</b>
            <p>
              Seu estúdio para transformar notícias em Shorts.
            </p>
          </div>

          <button
            className="nav-item"
            onClick={() => setTab('Configurações')}
          >
            <Settings size={18} />
            Configurações
          </button>

          <div className="profile">
            <div className="avatar">G</div>
            <div>
              <b>GIRO 360</b>
              <small>Administrador</small>
            </div>
            <ChevronRight size={16} />
          </div>
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu />
          </button>

          <div className="crumb">
            Estúdio <ChevronRight size={14} />
            <b>{tab}</b>
          </div>

          <div className="top-actions">
            <span className="live-dot">
              AMBIENTE DE TESTE
            </span>

            <button className="icon-button">
              <Bell size={18} />
            </button>

            <div className="avatar small">G</div>
          </div>
        </header>

        <div className="content">

          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                CENTRAL DE OPERAÇÕES
              </div>

              <h1>
                {tab === 'Visão geral'
                  ? 'Bom dia. Vamos girar as notícias.'
                  : tab}
              </h1>

              <p>
                Acompanhe pautas, roteiros e vídeos em um só lugar.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={openModal}
            >
              <Plus size={17} />
              Nova pauta
            </button>
          </section>

          <section className="stats-grid">
            <Stat
              icon={Newspaper}
              label="Notícias coletadas"
              value={news.length}
              foot="Pautas cadastradas no painel"
            />

            <Stat
              icon={FileText}
              label="Roteiros prontos"
              value="0"
              foot="Aguardando conexão com IA"
            />

            <Stat
              icon={Clapperboard}
              label="Vídeos produzidos"
              value="0"
              foot="Renderização ainda não conectada"
            />

            <Stat
              icon={ShieldCheck}
              label="Aguardando aprovação"
              value="0"
              foot="Nenhum vídeo publicado"
              accent
            />
          </section>

          <section className="pipeline-card">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  FLUXO DE PRODUÇÃO
                </div>
                <h2>Da notícia ao YouTube</h2>
              </div>

              <span className="muted-pill">
                <Activity size={14} />
                Configuração inicial
              </span>
            </div>

            <div className="pipeline">
              {[
                { icon: Newspaper, title: 'Coleta', desc: 'RSS e fontes confiáveis' },
                { icon: Sparkles, title: 'Roteiro IA', desc: 'Resumo e checagem' },
                { icon: Mic2, title: 'Narração', desc: 'Voz artificial' },
                { icon: Film, title: 'Renderização', desc: 'Vídeo vertical' },
                { icon: ShieldCheck, title: 'Aprovação', desc: 'Sua revisão' }
              ].map((s, i) => (
                <div className="pipe-step" key={s.title}>
                  <div className={`pipe-icon ${i === 0 ? 'current' : ''}`}>
                    <s.icon size={19} />
                  </div>

                  <b>{s.title}</b>
                  <small>{s.desc}</small>

                  {i < 4 && (
                    <ChevronRight
                      className="pipe-arrow"
                      size={17}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="lower-grid">

            <div className="panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">PAUTAS</div>
                  <h2>Notícias recentes</h2>
                </div>

                <button
                  className="text-button"
                  onClick={() => setTab('Notícias')}
                >
                  Ver todas <ChevronRight size={15} />
                </button>
              </div>

              <div className="searchbox">
                <Search size={16} />

                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Buscar pauta..."
                />
              </div>

              <div className="news-list">
                {filtered.map(n => (
                  <article
                    className="news-item"
                    key={n.id}
                  >
                    <div className={`category-dot ${n.color}`} />

                    <div className="news-copy">
                      <span>
                        {n.category} · {n.source}
                      </span>

                      <b>{n.title}</b>

                      <small>
                        <Clock3 size={12} />
                        {n.time}
                      </small>
                    </div>

                    <span className="status-tag">
                      {n.status}
                    </span>

                    <button
                      type="button"
                      title="Excluir pauta"
                      onClick={() => deleteNews(n.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#9296a3',
                        cursor: 'pointer',
                        padding: '6px'
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                ))}

                {filtered.length === 0 && (
                  <div className="empty">
                    Nenhuma pauta encontrada.
                  </div>
                )}
              </div>

              <div className="demo-note">
                As pautas cadastradas nesta versão são armazenadas
                temporariamente na memória da aplicação.
              </div>
            </div>

            <div className="panel side-panel">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">
                    PRÓXIMAS ETAPAS
                  </div>
                  <h2>Configuração</h2>
                </div>

                <CircleHelp size={18} className="help-icon" />
              </div>

              <div className="todo-list">
                <Todo
                  done
                  title="Definir identidade visual"
                  desc="Marca GIRO 360 criada"
                />

                <Todo
                  done
                  title="Definir formato dos Shorts"
                  desc="Vídeos verticais de até 60 segundos"
                />

                <Todo
                  title="Conectar banco de dados"
                  desc="Salvar pautas no Supabase"
                />

                <Todo
                  title="Configurar coleta RSS"
                  desc="Buscar notícias automaticamente"
                />

                <Todo
                  title="Conectar narração e renderização"
                  desc="Gerar áudio e vídeo"
                />

                <Todo
                  title="Conectar YouTube"
                  desc="Publicar somente após aprovação"
                />
              </div>

              <button
                className="secondary-button"
                onClick={() =>
                  setNotice('Vamos configurar as integrações na próxima etapa.')
                }
              >
                Continuar configuração
                <ChevronRight size={16} />
              </button>
            </div>
          </section>

          <section className="bottom-banner">
            <div className="banner-icon">
              <Youtube size={22} />
            </div>

            <div>
              <b>Publicação sempre sob seu controle</b>
              <p>
                O sistema prepara o Short. Você confere fontes,
                texto, áudio e vídeo antes de liberar.
              </p>
            </div>

            <span className="secure-label">
              <ShieldCheck size={15} />
              Aprovação obrigatória
            </span>
          </section>

          {notice && (
            <div className="toast" role="status">
              {notice}
              <button onClick={() => setNotice('')}>
                Fechar
              </button>
            </div>
          )}

          <footer>
            GIRO 360 · PAINEL DE PRODUÇÃO
            <span>Versão 0.2.0 · Cadastro de pautas</span>
          </footer>

        </div>
      </main>

      {/* MODAL DE NOVA PAUTA */}

      {modalOpen && (
        <div
          style={modalOverlay}
          onMouseDown={e => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div
            style={modalStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '22px'
              }}
            >
              <div>
                <div className="eyebrow">
                  CENTRAL DE PAUTAS
                </div>

                <h2
                  id="modal-title"
                  style={{ margin: '8px 0 4px' }}
                >
                  Nova pauta
                </h2>

                <p style={{ color: '#9ca3af', fontSize: '13px' }}>
                  Cadastre uma notícia para iniciar a produção.
                </p>
              </div>

              <button
                onClick={closeModal}
                aria-label="Fechar formulário"
                style={{
                  background: '#252832',
                  border: 'none',
                  color: '#fff',
                  borderRadius: '8px',
                  padding: '9px',
                  cursor: 'pointer'
                }}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveNews}>

              <label style={{ display: 'block', marginBottom: '17px' }}>
                <b>Título da notícia *</b>

                <input
                  style={fieldStyle}
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Ex: Governo anuncia novas medidas..."
                  maxLength={200}
                />

                {errors.title && (
                  <small style={{ color: '#ff7777' }}>
                    {errors.title}
                  </small>
                )}
              </label>

              <label style={{ display: 'block', marginBottom: '17px' }}>
                <b>Categoria *</b>

                <select
                  style={fieldStyle}
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'block', marginBottom: '17px' }}>
                <b>Fonte da notícia *</b>

                <input
                  style={fieldStyle}
                  name="source"
                  value={form.source}
                  onChange={handleChange}
                  placeholder="Ex: Agência Brasil, G1, Reuters..."
                  maxLength={150}
                />

                {errors.source && (
                  <small style={{ color: '#ff7777' }}>
                    {errors.source}
                  </small>
                )}
              </label>

              <label style={{ display: 'block', marginBottom: '22px' }}>
                <b>Conteúdo da notícia *</b>

                <textarea
                  style={{
                    ...fieldStyle,
                    minHeight: '140px',
                    resize: 'vertical',
                    fontFamily: 'inherit'
                  }}
                  name="content"
                  value={form.content}
                  onChange={handleChange}
                  placeholder="Cole ou escreva aqui o conteúdo da notícia..."
                />

                {errors.content && (
                  <small style={{ color: '#ff7777' }}>
                    {errors.content}
                  </small>
                )}
              </label>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}
              >
                <button
                  type="button"
                  onClick={closeModal}
                  className="secondary-button"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                >
                  <Save size={16} />
                  Salvar pauta
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  )
}

function Stat({ icon: Icon, label, value, foot, accent }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon ${accent ? 'orange-bg' : ''}`}>
          <Icon size={18} />
        </div>
      </div>

      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  )
}

function Todo({ done, title, desc }) {
  return (
    <div className="todo">
      <div className={`todo-check ${done ? 'done' : ''}`}>
        {done ? <Check size={13} /> : null}
      </div>

      <div>
        <b>{title}</b>
        <small>{desc}</small>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
